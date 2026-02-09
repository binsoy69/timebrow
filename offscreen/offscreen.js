// Offscreen document for audio playback
// Uses Web Audio API to synthesize alarm sound (no external file needed)

let alarmInterval = null;
let isPlaying = false;

chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "playSound") {
    startContinuousAlarm();
  } else if (message.action === "stopSound") {
    stopAlarm();
  }
});

function startContinuousAlarm() {
  if (isPlaying) return;
  isPlaying = true;

  // Play immediately
  playChime();

  // Continue playing every 2 seconds until stopped
  alarmInterval = setInterval(() => {
    playChime();
  }, 2000);
}

function stopAlarm() {
  isPlaying = false;
  if (alarmInterval) {
    clearInterval(alarmInterval);
    alarmInterval = null;
  }
}

function playChime() {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();

  // Play a pleasant chime sequence
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  const duration = 0.15;
  const gap = 0.1;

  notes.forEach((freq, i) => {
    const startTime = audioContext.currentTime + i * (duration + gap);
    playTone(audioContext, freq, startTime, duration);
  });
}

function playTone(audioContext, frequency, startTime, duration) {
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;

  // Envelope for smooth sound
  gainNode.gain.setValueAtTime(0, startTime);
  gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

  oscillator.start(startTime);
  oscillator.stop(startTime + duration);
}
