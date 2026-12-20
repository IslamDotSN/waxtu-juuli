import { createIconSet } from '@expo/vector-icons';

import fontelloConfig from './config.json';

// Police d'icônes islamiques Fontello d'origine, chargée par expo-font sous le nom « fontello ».
const glyphMap: Record<string, number> = Object.fromEntries(
  fontelloConfig.glyphs.map((g) => [g.css, g.code]),
);

const IslamIcon = createIconSet(glyphMap, 'fontello', require('../../assets/fonts/fontello.ttf'));

export default IslamIcon;
