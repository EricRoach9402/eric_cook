import { ImageSourcePropType } from 'react-native';
import { API_BASE } from './api';
import { Photo } from './model';

export * from './model';

export const ASSETS = {
  pasta: require('../assets/dishes/pasta.png'),
  pastaTall: require('../assets/dishes/pasta-tall.png'),
  chicken: require('../assets/dishes/chicken.png'),
  salad: require('../assets/dishes/salad.png'),
  tiramisu: require('../assets/dishes/tiramisu.png'),
};

/** Resolves a recipe photo; `tall` prefers the taller crop when one exists. */
export function photoSource(photo: Photo, tall = false): ImageSourcePropType | null {
  if (!photo) return null;
  if ('uri' in photo) return { uri: photo.uri };
  if ('remote' in photo) return { uri: `${API_BASE}/api/photos/${photo.remote}` };
  if (tall && photo.asset === 'pasta') return ASSETS.pastaTall;
  return ASSETS[photo.asset];
}
