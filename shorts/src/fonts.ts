import "@fontsource/baloo-2/devanagari-800.css";
import "@fontsource/baloo-2/latin-800.css";
import "@fontsource/barlow-condensed/latin-800.css";

/** Labels on the 3D props are drawn to a canvas, so the fonts must be ready before a scene is built. */
export const fontsReady = Promise.all([
  document.fonts.load('800 40px "Baloo 2"', "रुकिए"),
  document.fonts.load('800 40px "Baloo 2"', "Aa"),
  document.fonts.load('800 40px "Barlow Condensed"', "Aa"),
]);
