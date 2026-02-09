# TimeBrow 🍅

A simple, clean, and elegant pomodoro timer browser extension for Brave/Chrome.

## Features

- ⏱️ **Customizable Timer** - Set your own work and break durations
- 🔄 **Persistent Timer** - Timer continues even when popup is closed
- 🔔 **Sound Alarm** - Pleasant chime notification when timer completes
- 📊 **Badge Counter** - See remaining minutes on the extension icon
- 🌙 **Elegant Dark Theme** - Easy on the eyes

## Installation

### Quick Start

1. **Generate Icons** (required first time):
   - Open `tools/generate-icons.html` in your browser
   - Click "Download All Icons"
   - Move the downloaded files to `assets/icons/`
   - Rename them to: `icon16.png`, `icon48.png`, `icon128.png`

2. **Load the Extension**:
   - Open Brave browser
   - Navigate to `brave://extensions`
   - Enable "Developer mode" (toggle in top-right)
   - Click "Load unpacked"
   - Select this `timebrow` folder
3. **Done!** Click the TimeBrow icon in your toolbar to use the timer.

## Usage

1. Click the extension icon to open the timer
2. Click **Start** to begin a work session
3. Customize durations in **Settings** (click ⚙ Settings)
4. Timer continues in the background - check the badge for remaining time
5. You'll hear a chime and get a notification when time's up!

## File Structure

```
timebrow/
├── manifest.json           # Extension configuration
├── popup/
│   ├── popup.html          # Timer UI
│   ├── popup.css           # Styling
│   └── popup.js            # UI logic
├── background/
│   └── service-worker.js   # Timer logic & persistence
├── offscreen/
│   ├── offscreen.html      # Audio playback document
│   └── offscreen.js        # Synthesized alarm sound
├── assets/
│   └── icons/              # Extension icons (generate these!)
└── tools/
    └── generate-icons.html # Icon generator utility
```

## Development

This extension uses:

- **Manifest V3** - Latest Chrome extension format
- **chrome.alarms API** - For persistent background timing
- **chrome.storage API** - For saving timer state and settings
- **Web Audio API** - For synthesized alarm sounds (no external files needed)

## License

MIT
