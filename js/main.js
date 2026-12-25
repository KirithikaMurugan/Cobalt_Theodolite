import { InputHandler } from "./input.js";
import { Game } from "./game.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const mainMenu = document.getElementById("main-menu");
const instructionsModal = document.getElementById("instructions-modal");
const levelsModal = document.getElementById("levels-modal");
const completeModal = document.getElementById("complete-modal");
const failModal = document.getElementById("fail-modal");
const failReasonText = document.getElementById("fail-reason");
const btnRetryLevel = document.getElementById("btn-retry-level");
const btnFailMenu = document.getElementById("btn-fail-menu");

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
const btnSector4 = document.getElementById("btn-sector-4");
const btnSector5 = document.getElementById("btn-sector-5");

const completeTitle = document.getElementById("complete-title");
const completeSubtitle = document.getElementById("complete-subtitle");
const btnNextLevel = document.getElementById("btn-next-level");
const btnReplayLevel = document.getElementById("btn-replay-level");
const btnCompleteMenu = document.getElementById("btn-complete-menu");

const input = new InputHandler(canvas);
const game = new Game(canvas, ctx, input);

const STORAGE_KEY = "cobalt_theodolite_progress";
const SECTOR_NAMES = [
  "Sector 01: Upper Vein",
  "Sector 02: Deep Cavern",
  "Sector 03: Magnetic Core",
  "Sector 04: Twin Chutes",
  "Sector 05: Cobalt Nexus",
];

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        highestUnlocked: Math.max(0, Math.min(4, Number(parsed.highestUnlocked) || 0)),
        completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return { highestUnlocked: 0, completed: [] };
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

const progress = loadProgress();
const sectorButtons = [btnSector1, btnSector2, btnSector3, btnSector4, btnSector5];

function updateLevelButtons() {
  sectorButtons.forEach((btn, idx) => {
    const isUnlocked = idx <= progress.highestUnlocked;
    const isCompleted = progress.completed.includes(idx);
    btn.disabled = !isUnlocked;
    btn.classList.toggle("locked", !isUnlocked);
    btn.classList.toggle("primary", isUnlocked);

    if (!isUnlocked) {
      btn.textContent = `${SECTOR_NAMES[idx]} (Locked)`;
    } else if (isCompleted) {
      btn.textContent = `✓ ${SECTOR_NAMES[idx]}`;
    } else {
      btn.textContent = SECTOR_NAMES[idx];
    }
  });
}

updateLevelButtons();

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
  completeModal.classList.add("hidden");
  failModal.classList.add("hidden");

  if (screen === "menu") mainMenu.classList.remove("hidden");
  if (screen === "instructions") instructionsModal.classList.remove("hidden");
  if (screen === "levels") {
    updateLevelButtons();
    levelsModal.classList.remove("hidden");
  }
  if (screen === "complete") completeModal.classList.remove("hidden");
  if (screen === "fail") failModal.classList.remove("hidden");
}

function startGame(levelIndex = 0) {
  if (levelIndex > progress.highestUnlocked) return;
  playClickSound();
  showScreen("none");
  game.setLevel(levelIndex);
  game.setMode("playing");
}

game.onLevelComplete = (levelIndex) => {
  if (!progress.completed.includes(levelIndex)) {
    progress.completed.push(levelIndex);
  }
  if (levelIndex + 1 < SECTOR_NAMES.length && progress.highestUnlocked < levelIndex + 1) {
    progress.highestUnlocked = levelIndex + 1;
  }
  saveProgress();
  updateLevelButtons();

  completeTitle.textContent = `${SECTOR_NAMES[levelIndex]} Complete`;
  const hasNext = levelIndex + 1 < SECTOR_NAMES.length;
  btnNextLevel.style.display = hasNext ? "block" : "none";
  completeSubtitle.textContent = hasNext
    ? `${SECTOR_NAMES[levelIndex + 1]} is now unlocked.`
    : "All underground sectors surveyed!";

  showScreen("complete");
};

game.onLevelFail = (reason) => {
  failReasonText.textContent = reason || "The survey operation was disrupted.";
  showScreen("fail");
};

btnPlay.addEventListener("click", () => startGame(progress.highestUnlocked));
btnSector1.addEventListener("click", () => startGame(0));
btnSector2.addEventListener("click", () => startGame(1));
btnSector3.addEventListener("click", () => startGame(2));
btnSector4.addEventListener("click", () => startGame(3));
btnSector5.addEventListener("click", () => startGame(4));

btnNextLevel.addEventListener("click", () => {
  const nextIdx = game.currentLevelIndex + 1;
  if (nextIdx < SECTOR_NAMES.length) {
    startGame(nextIdx);
  }
});

btnReplayLevel.addEventListener("click", () => {
  startGame(game.currentLevelIndex);
});

btnCompleteMenu.addEventListener("click", () => {
  playClickSound();
  game.setMode("menu");
  showScreen("menu");
});

btnRetryLevel.addEventListener("click", () => {
  startGame(game.currentLevelIndex);
});

btnFailMenu.addEventListener("click", () => {
  playClickSound();
  game.setMode("menu");
  showScreen("menu");
});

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
