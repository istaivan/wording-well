// Swappable jobs. The page starts on the twins. polyglot.js replaces a
// function only after the wasm export matches the twin on a probe set.
import { letterValue, wwScore, wwHighBonus, wwPeel, wwScale } from "./score.js";
import { floorCell } from "./geom.js";
import { drawLetter } from "./pieces.js";

export const RULES = {
  letter: letterValue,
  score: wwScore,
  scale: wwScale,
  high: wwHighBonus,
  peel: wwPeel,
  floorOf(wall, col, inward) {
    return floorCell(wall, col, inward);
  },
  draw(seed, level, n) {
    return drawLetter(seed, level, n).letter.charCodeAt(0);
  },
  who: { letter: "JS", score: "JS", high: "JS", peel: "JS", floor: "JS", draw: "JS" },
};
