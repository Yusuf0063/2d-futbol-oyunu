import { initUI } from "./ui.js";
import { initAudio } from "./audio.js";
import { initSettings } from "./settings.js";
import { initGame } from "./game.js";

window.addEventListener("load", () => {
  initAudio();
  initSettings();
  initUI();
  initGame();
});
