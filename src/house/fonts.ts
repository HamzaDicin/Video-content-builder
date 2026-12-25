import '@fontsource/anton/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-700.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import { cancelRender, continueRender, delayRender } from 'remotion';
import { FONT } from './theme';

const handle = delayRender('Loading fonts');
Promise.all(
  [`400 80px ${FONT.display}`, `italic 400 80px "${FONT.serif}"`, `500 80px "${FONT.mono}"`, `700 80px "${FONT.mono}"`].map(async (f) => {
    if (!(await document.fonts.load(f, 'Aa$1')).length) throw new Error(`Font did not load: ${f}`);
  }),
).then(() => continueRender(handle), cancelRender);
