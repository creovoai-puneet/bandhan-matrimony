import { ImageSourcePropType } from 'react-native';

/**
 * Local bundled profile portraits so the app runs 100% offline
 * without external CDN dependencies.
 */
export const PHOTO_REGISTRY: Record<string, ImageSourcePropType> = {
  ananya: require('../../assets/profiles/ananya.jpg'),
  arjun: require('../../assets/profiles/arjun.jpg'),
  meera: require('../../assets/profiles/meera.jpg'),
  rohan: require('../../assets/profiles/rohan.jpg'),
  kavya: require('../../assets/profiles/kavya.jpg'),
  kabir: require('../../assets/profiles/kabir.jpg'),
  neha: require('../../assets/profiles/neha.jpg'),
  vikram: require('../../assets/profiles/vikram.jpg'),
};
