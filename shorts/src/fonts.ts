import "@fontsource/baloo-2/devanagari-800.css";
import "@fontsource/baloo-2/latin-800.css";
import "@fontsource/mukta/devanagari-700.css";
import "@fontsource/mukta/latin-700.css";

/** Labels on the 3D props are drawn to a canvas, so the fonts must be ready before a scene is built. */
export const fontsReady = Promise.all([
  document.fonts.load('800 40px "Baloo 2"', "रुकिए"),
  document.fonts.load('800 40px "Baloo 2"', "Aa"),
  document.fonts.load('700 40px "Mukta"', "रुकिए"),
  document.fonts.load('700 40px "Mukta"', "Aa"),
]);
