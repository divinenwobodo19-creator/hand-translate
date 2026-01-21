# Hand Signal Translator

Translate hand gestures and sign language using your camera. Collect data and train frame or sequence models directly in the browser, install as a PWA, and run on mobile.

## Features
- Live hand detection with landmarks overlay
- Frame and sequence model training (LSTM) with Save/Load
- Trainer with live sample counts and progress bars
- Dataset Export/Import (JSON)
- Settings for threshold, frame skip, mirror, voice, recognition mode, sequence window, camera facing
- Animated landing page with logo
- Mobile-ready: camera facing toggle, safe-area, PWA install
- GitHub Pages workflow for easy deploy

## Quick Start
1. npm install
2. npm run dev
3. Open http://localhost:5173/ (or the port shown) and allow camera access
4. Click Get Started on the landing page

## Training
- Open Trainer, select a label
- Start Collect for frames or Start Seq Collect for sequences
- Train or Train Sequence when you have enough samples
- Save model; Load later
- Export Dataset to JSON; Import later to continue training

## Recognition
- Toggle “Use trained model” in Settings
- Gestures use frame model; Sign Language uses sequence model when buffer reaches the window size
- History shows last detections with timestamps and confidence

## Mobile/PWA
- Manifest and service worker included
- For mobile install, host over HTTPS (GitHub Pages works)
- Android Chrome: Add to Home Screen
- iOS Safari: Share → Add to Home Screen
- Use Settings or footer swap button to change camera facing

## Deployment (GitHub Pages)
- Push to main branch; CI builds and deploys automatically
- Vite base path is set via VITE_BASE env in CI

## Keyboard Shortcuts
- c: toggle camera
- m: toggle mirror
- s: open settings
- t: open trainer
- h: open help
- v: toggle voice

## Notes
- If camera fails, the app retries with the opposite facing mode
- For best results, ensure good lighting and contrasting background
