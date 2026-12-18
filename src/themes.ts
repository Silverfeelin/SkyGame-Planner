export type ThemeEffect = 'snow';

export interface ITheme {
  name: string;
  value: string;
  effect?: ThemeEffect;
}

export const themes: Array<ITheme> = [
  { name: 'Default', value: '' },
  { name: 'Aviary Village', value: 'cozy' },
  { name: 'Prairie Peaks', value: 'peaks' },
  { name: 'Treasure Reef', value: 'reef' },
  { name: 'Village of Dreams', value: 'cold', effect: 'snow' },
  { name: 'Pearl Village', value: 'pearl' },
  { name: 'Crescent Oasis', value: 'sandy' },
  { name: 'Days of Love', value: 'love' },
  { name: 'Moomin', value: 'moomin' },
  { name: 'Wonderland', value: 'wonderland' },
  { name: 'Feast 2026', value: 'feast', effect: 'snow' },
  { name: 'Van Gogh', value: 'gogh' },
  { name: 'Void', value: 'dark' },
  { name: 'Surprise', value: 'surprise' },
]

/** Effect of the theme currently applied (resolves "Surprise"), ignoring the user's toggle. */
export const getThemeEffect = (): ThemeEffect | undefined => {
  const value = document.documentElement.getAttribute('data-theme');
  return themes.find(t => t.value === value)?.effect;
}

/** Effect to render: the theme's effect unless the user switched effects off. */
export const getActiveEffect = (): ThemeEffect | undefined => {
  return document.documentElement.getAttribute('data-effects') === 'off' ? undefined : getThemeEffect();
}

export const getCurrentTheme = (): ITheme => {
  const theme = localStorage.getItem('theme') || '';
  return themes.find(t => t.value === theme) || themes[0];
}

export const loadTheme = (): void => {
  const theme = getCurrentTheme();
  applyTheme(theme);
}

export const setTheme = (theme: ITheme): void => {
  localStorage.setItem('theme', theme.value);
  applyTheme(theme);
}

/** Applies a theme without storing it; `loadTheme` restores the stored one. */
export const previewTheme = (theme: ITheme): void => {
  applyTheme(theme);
}

const getRandomTheme = (): ITheme => {
  return themes[Math.floor(Math.random() * (themes.length - 1))];
}

const applyTheme = (theme: ITheme): void => {
  const value = theme.value === 'surprise' ? getRandomTheme().value : theme.value;
  document.documentElement.setAttribute('data-theme', value);
}
