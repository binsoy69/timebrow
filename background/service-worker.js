// TimeBrow Background Service Worker
// Handles timer logic, alarms, and notifications

const ALARM_NAME = "timebrow-tick";
const COMPLETION_ALARM = "timebrow-complete";

// Default settings
const DEFAULT_SETTINGS = {
  workDuration: 25,
  breakDuration: 5,
};

// Track if alarm is currently playing
let isAlarmPlaying = false;

// Initialize on install
chrome.runtime.onInstalled.addListener(async () => {
  await initializeState();
});

// Initialize state
async function initializeState() {
  const { settings } = await getStorage(["settings"]);
  const currentSettings = settings || DEFAULT_SETTINGS;

  const initialState = {
    isRunning: false,
    mode: "work",
    remainingSeconds: currentSettings.workDuration * 60,
    totalSeconds: currentSettings.workDuration * 60,
    sessionNumber: 1,
    lastTick: null,
  };

  await setStorage({
    timerState: initialState,
    settings: currentSettings,
  });

  updateBadge(initialState.remainingSeconds);
}

// Handle messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message);
  return true;
});

async function handleMessage(message) {
  switch (message.action) {
    case "start":
      await startTimer();
      break;
    case "pause":
      await pauseTimer();
      break;
    case "reset":
      await resetTimer();
      break;
    case "stopAlarm":
      await stopAlarm();
      break;
  }
}

// Start timer
async function startTimer() {
  const { timerState } = await getStorage(["timerState"]);

  if (!timerState || timerState.isRunning) return;

  timerState.isRunning = true;
  timerState.lastTick = Date.now();

  await setStorage({ timerState });

  // Create alarm that fires every second
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 / 60 });
}

// Pause timer
async function pauseTimer() {
  const { timerState } = await getStorage(["timerState"]);

  if (!timerState || !timerState.isRunning) return;

  timerState.isRunning = false;
  timerState.lastTick = null;

  await setStorage({ timerState });

  // Clear alarm
  chrome.alarms.clear(ALARM_NAME);
}

// Reset timer
async function resetTimer() {
  const { settings, timerState } = await getStorage(["settings", "timerState"]);
  const currentSettings = settings || DEFAULT_SETTINGS;

  // Clear any existing alarms
  chrome.alarms.clear(ALARM_NAME);

  const newState = {
    isRunning: false,
    mode: "work",
    remainingSeconds: currentSettings.workDuration * 60,
    totalSeconds: currentSettings.workDuration * 60,
    sessionNumber: timerState?.sessionNumber || 1,
    lastTick: null,
  };

  await setStorage({ timerState: newState });
  updateBadge(newState.remainingSeconds);
}

// Handle alarm tick
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME) {
    await tick();
  }
});

// Timer tick
async function tick() {
  const { timerState, settings } = await getStorage(["timerState", "settings"]);

  if (!timerState || !timerState.isRunning) return;

  const currentSettings = settings || DEFAULT_SETTINGS;
  const now = Date.now();
  const elapsed = timerState.lastTick
    ? Math.floor((now - timerState.lastTick) / 1000)
    : 1;

  timerState.remainingSeconds = Math.max(
    0,
    timerState.remainingSeconds - elapsed,
  );
  timerState.lastTick = now;

  // Timer completed
  if (timerState.remainingSeconds <= 0) {
    await handleTimerComplete(timerState, currentSettings);
    return;
  }

  await setStorage({ timerState });
  updateBadge(timerState.remainingSeconds);
}

// Handle timer completion
async function handleTimerComplete(timerState, settings) {
  // Clear the tick alarm
  chrome.alarms.clear(ALARM_NAME);

  // Play sound and show notification
  await playAlarm();
  showNotification(timerState.mode);

  // Switch mode
  if (timerState.mode === "work") {
    timerState.mode = "break";
    timerState.remainingSeconds = settings.breakDuration * 60;
    timerState.totalSeconds = settings.breakDuration * 60;
  } else {
    timerState.mode = "work";
    timerState.remainingSeconds = settings.workDuration * 60;
    timerState.totalSeconds = settings.workDuration * 60;
    timerState.sessionNumber++;
  }

  timerState.isRunning = false;
  timerState.lastTick = null;

  await setStorage({ timerState });
  updateBadge(timerState.remainingSeconds);
}

// Play alarm sound
async function playAlarm() {
  try {
    isAlarmPlaying = true;

    // Create an offscreen document to play audio
    const existingContexts = await chrome.runtime.getContexts({
      contextTypes: ["OFFSCREEN_DOCUMENT"],
    });

    if (existingContexts.length === 0) {
      await chrome.offscreen.createDocument({
        url: "offscreen/offscreen.html",
        reasons: ["AUDIO_PLAYBACK"],
        justification: "Play timer completion alarm sound",
      });
    }

    // Send message to offscreen document to play sound
    chrome.runtime.sendMessage({ action: "playSound" });
  } catch (error) {
    console.log("Could not play alarm sound:", error);
  }
}

// Stop alarm sound
async function stopAlarm() {
  if (!isAlarmPlaying) return;

  isAlarmPlaying = false;

  try {
    // Send message to offscreen document to stop sound
    chrome.runtime.sendMessage({ action: "stopSound" });
  } catch (error) {
    console.log("Could not stop alarm sound:", error);
  }
}

// Show notification
function showNotification(completedMode) {
  const title =
    completedMode === "work" ? "Work Session Complete!" : "Break Time Over!";
  const message =
    completedMode === "work"
      ? "Great job! Take a break. Click to stop alarm."
      : "Ready to focus again? Click to stop alarm.";

  chrome.notifications.create("timebrow-complete", {
    type: "basic",
    iconUrl: "assets/icons/icon128.png",
    title: title,
    message: message,
    priority: 2,
    requireInteraction: true,
  });
}

// Handle notification click - stop alarm
chrome.notifications.onClicked.addListener((notificationId) => {
  if (notificationId === "timebrow-complete") {
    stopAlarm();
    chrome.notifications.clear(notificationId);
  }
});

// Handle notification close - stop alarm
chrome.notifications.onClosed.addListener((notificationId) => {
  if (notificationId === "timebrow-complete") {
    stopAlarm();
  }
});

// Update badge
function updateBadge(remainingSeconds) {
  const minutes = Math.ceil(remainingSeconds / 60);
  chrome.action.setBadgeText({ text: minutes > 0 ? String(minutes) : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#667eea" });
}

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

// Handle storage changes to sync badge
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.timerState) {
    updateBadge(changes.timerState.newValue.remainingSeconds);
  }
});
