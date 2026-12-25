import { InputHandler } from "./input.js";
import { Game } from "./game.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const mainMenu = document.getElementById("main-menu");
const instructionsModal = document.getElementById("instructions-modal");
const levelsModal = document.getElementById("levels-modal");

const btnPlay = document.getElementById("btn-play");
const btnLevels = document.getElementById("btn-levels");
const btnInstructions = document.getElementById("btn-instructions");
const btnSound = document.getElementById("btn-sound");
const soundStateLabel = document.getElementById("sound-state");

const btnCloseInstructions = document.getElementById("btn-close-instructions");
const btnCloseLevels = document.getElementById("btn-close-levels");
const btnSector1 = document.getElementById("btn-sector-1");
const btnSector2 = document.getElementById("btn-sector-2");
const btnSector3 = document.getElementById("btn-sector-3");

const input = new InputHandler(canvas);
const game = new Game(canvas, ctx, input);

let soundEnabled = true;
let audioCtx = null;

function playClickSound() {
  if (!soundEnabled) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(520, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(780, audioCtx.currentTime + 0.06);

  gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.08);
}

function showScreen(screen) {
  mainMenu.classList.add("hidden");
  instructionsModal.classList.add("hidden");
  levelsModal.classList.add("hidden");

  if (screen === "menu") mainMenu.classList.remove("hidden");
  if (screen === "instructions") instructionsModal.classList.remove("hidden");
  if (screen === "levels") levelsModal.classList.remove("hidden");
}

function startGame(levelIndex = 0) {
  playClickSound();
  showScreen("none");
  game.setLevel(levelIndex);
  game.setMode("playing");
}

btnPlay.addEventListener("click", () => startGame(0));
btnSector1.addEventListener("click", () => startGame(0));
btnSector2.addEventListener("click", () => startGame(1));
btnSector3.addEventListener("click", () => startGame(2));

btnLevels.addEventListener("click", () => {
  playClickSound();
  showScreen("levels");
});

btnInstructions.addEventListener("click", () => {
  playClickSound();
  showScreen("instructions");
});

btnCloseLevels.addEventListener("click", () => {
  playClickSound();
  showScreen("menu");
});

btnCloseInstructions.addEventListener("click", () => {
  playClickSound();
  showScreen("menu");
});

btnSound.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  btnSound.setAttribute("aria-pressed", String(soundEnabled));
  soundStateLabel.textContent = soundEnabled ? "ON" : "OFF";
  if (soundEnabled) playClickSound();
});

window.addEventListener("keydown", (e) => {
  if (e.code === "Escape" && game.mode === "playing") {
    game.setMode("menu");
    showScreen("menu");
  }
});

function handleResize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  game.resize(width, height);
}

window.addEventListener("resize", handleResize);
handleResize();

let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  game.update(dt);
  game.render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
