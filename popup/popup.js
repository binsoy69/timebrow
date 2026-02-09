// DOM Elements
const timerDisplay = document.getElementById("timerDisplay");
const progressRing = document.getElementById("progressRing");
const startPauseBtn = document.getElementById("startPauseBtn");
const btnIcon = document.getElementById("btnIcon");
const btnText = document.getElementById("btnText");
const resetBtn = document.getElementById("resetBtn");
const modeBadge = document.getElementById("modeBadge");
const settingsToggle = document.getElementById("settingsToggle");
const settingsPanel = document.getElementById("settingsPanel");
const chevron = document.getElementById("chevron");
const workDurationInput = document.getElementById("workDuration");
const breakDurationInput = document.getElementById("breakDuration");
const saveSettingsBtn = document.getElementById("saveSettings");
const sessionCount = document.getElementById("sessionCount");

// Constants
const CIRCUMFERENCE = 2 * Math.PI * 90; // 565.48

// State
let updateInterval = null;

// Initialize
document.addEventListener("DOMContentLoaded", async () => {
  // Stop any playing alarm when popup opens
  chrome.runtime.sendMessage({ action: "stopAlarm" });

  await loadState();
  startUIUpdates();
});

// Load state from storage and update UI
async function loadState() {
  const state = await getStorage(["timerState", "settings"]);

  // Load settings
  const settings = state.settings || { workDuration: 25, breakDuration: 5 };
  workDurationInput.value = settings.workDuration;
  breakDurationInput.value = settings.breakDuration;

  // Load timer state
  const timerState = state.timerState || {
    isRunning: false,
    mode: "work",
    remainingSeconds: settings.workDuration * 60,
    totalSeconds: settings.workDuration * 60,
    sessionNumber: 1,
  };

  updateUI(timerState);
}

// Start periodic UI updates
function startUIUpdates() {
  // Update UI every 500ms to stay in sync with background
  updateInterval = setInterval(async () => {
    const state = await getStorage(["timerState"]);
    if (state.timerState) {
      updateUI(state.timerState);
    }
  }, 500);
}

// Update UI based on state
function updateUI(state) {
  // Update timer display
  const minutes = Math.floor(state.remainingSeconds / 60);
  const seconds = state.remainingSeconds % 60;
  timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  // Update progress ring
  const progress = state.remainingSeconds / state.totalSeconds;
  const offset = CIRCUMFERENCE * (1 - progress);
  progressRing.style.strokeDasharray = CIRCUMFERENCE;
  progressRing.style.strokeDashoffset = offset;

  // Update button state
  if (state.isRunning) {
    btnIcon.textContent = "❚❚";
    btnText.textContent = "Pause";
  } else {
    btnIcon.textContent = "▶";
    btnText.textContent = "Start";
  }

  // Update mode badge
  modeBadge.textContent = state.mode.toUpperCase();
  modeBadge.classList.toggle("break", state.mode === "break");

  // Update session count
  sessionCount.textContent = `Session ${state.sessionNumber}`;

  // Update progress ring color based on mode
  if (state.mode === "break") {
    progressRing.style.stroke = "#38ef7d";
  } else {
    progressRing.style.stroke = "#667eea";
  }
}

// Event Listeners
startPauseBtn.addEventListener("click", async () => {
  const state = await getStorage(["timerState"]);
  if (state.timerState?.isRunning) {
    chrome.runtime.sendMessage({ action: "pause" });
  } else {
    chrome.runtime.sendMessage({ action: "start" });
  }
});

resetBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ action: "reset" });
});

settingsToggle.addEventListener("click", () => {
  settingsPanel.classList.toggle("open");
  chevron.classList.toggle("open");
});

saveSettingsBtn.addEventListener("click", async () => {
  const workDuration = parseInt(workDurationInput.value) || 25;
  const breakDuration = parseInt(breakDurationInput.value) || 5;

  // Clamp values
  const settings = {
    workDuration: Math.min(Math.max(workDuration, 1), 120),
    breakDuration: Math.min(Math.max(breakDuration, 1), 60),
  };

  await setStorage({ settings });

  // Update input values with clamped values
  workDurationInput.value = settings.workDuration;
  breakDurationInput.value = settings.breakDuration;

  // Reset timer with new settings
  chrome.runtime.sendMessage({ action: "reset" });

  // Close settings panel
  settingsPanel.classList.remove("open");
  chevron.classList.remove("open");
});

// Clean up on popup close
window.addEventListener("unload", () => {
  if (updateInterval) {
    clearInterval(updateInterval);
  }
});

// Storage helpers
function getStorage(keys) {
  return new Promise((resolve) => {
    chrome.storage.local.get(keys, resolve);
  });
}

function setStorage(data) {
  return new Promise((resolve) => {
    chrome.storage.local.set(data, resolve);
  });
}
