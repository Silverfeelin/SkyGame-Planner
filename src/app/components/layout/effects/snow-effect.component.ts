import { ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, OnInit, inject, viewChild } from '@angular/core';

interface Flake {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
}

const AREA_PER_FLAKE = 16000;
const MAX_FLAKES = 120;
const SPRITE_SIZE = 64;

@Component({
  selector: 'app-snow-effect',
  template: '<canvas #canvas aria-hidden="true"></canvas>',
  styleUrl: './snow-effect.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SnowEffectComponent implements OnInit, OnDestroy {
  private readonly _zone = inject(NgZone);
  private readonly _canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  private _ctx!: CanvasRenderingContext2D;
  private _sprite!: HTMLCanvasElement;
  private _flakes: Flake[] = [];
  private _width = 0;
  private _height = 0;
  private _raf = 0;
  private _last = 0;
  private _time = 0;
  private _resizeObserver?: ResizeObserver;
  private readonly _motionQuery = matchMedia('(prefers-reduced-motion: reduce)');

  private readonly _onVisibility = () => document.hidden ? this.stop() : this.start();
  private readonly _onMotion = () => this._motionQuery.matches ? this.stop(true) : this.start();

  ngOnInit(): void {
    const canvas = this._canvas().nativeElement;
    this._ctx = canvas.getContext('2d')!;
    this._sprite = this.createSprite();

    this._zone.runOutsideAngular(() => {
      this._resizeObserver = new ResizeObserver(() => this.resize());
      this._resizeObserver.observe(canvas);
      document.addEventListener('visibilitychange', this._onVisibility);
      this._motionQuery.addEventListener('change', this._onMotion);
      this.resize();
      if (!this._motionQuery.matches) { this.start(); }
    });
  }

  ngOnDestroy(): void {
    this.stop();
    this._resizeObserver?.disconnect();
    document.removeEventListener('visibilitychange', this._onVisibility);
    this._motionQuery.removeEventListener('change', this._onMotion);
  }

  private start(): void {
    if (this._raf || this._motionQuery.matches) { return; }
    this._last = 0;
    this._raf = requestAnimationFrame(t => this.frame(t));
  }

  private stop(clear = false): void {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (clear) { this._ctx.clearRect(0, 0, this._width, this._height); }
  }

  private resize(): void {
    const canvas = this._canvas().nativeElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this._width = canvas.clientWidth;
    this._height = canvas.clientHeight;
    canvas.width = Math.round(this._width * dpr);
    canvas.height = Math.round(this._height * dpr);
    this._ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const target = Math.min(MAX_FLAKES, Math.round(this._width * this._height / AREA_PER_FLAKE));
    while (this._flakes.length < target) { this._flakes.push(this.createFlake(true)); }
    this._flakes.length = Math.min(this._flakes.length, target);
  }

  private createFlake(randomY: boolean): Flake {
    // Depth drives size, speed and opacity so far flakes read as small, slow and faint.
    const depth = Math.random();
    return {
      x: Math.random() * this._width,
      y: randomY ? Math.random() * this._height : -SPRITE_SIZE,
      size: 3 + depth * 7,
      speed: 14 + depth * 30,
      alpha: 0.25 + depth * 0.4,
      swayAmp: 6 + Math.random() * 14,
      swayFreq: 0.3 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2
    };
  }

  private createSprite(): HTMLCanvasElement {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = SPRITE_SIZE;
    const ctx = sprite.getContext('2d')!;
    const half = SPRITE_SIZE / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    return sprite;
  }

  private frame(now: number): void {
    // Clamp so returning from a throttled tab doesn't teleport flakes.
    const dt = this._last ? Math.min((now - this._last) / 1000, 0.05) : 0;
    this._last = now;
    this._time += dt;

    const ctx = this._ctx;
    ctx.clearRect(0, 0, this._width, this._height);

    for (const f of this._flakes) {
      f.y += f.speed * dt;
      if (f.y - f.size > this._height) {
        Object.assign(f, this.createFlake(false));
      }
      const x = f.x + Math.sin(this._time * f.swayFreq + f.phase) * f.swayAmp;
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(this._sprite, x - f.size, f.y - f.size, f.size * 2, f.size * 2);
    }

    this._raf = requestAnimationFrame(t => this.frame(t));
  }
}
