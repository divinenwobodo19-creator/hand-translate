import { useEffect, useMemo, useState } from 'react'
import CameraFeed from './components/CameraFeed'
import Sidebar from './components/Sidebar'
import SettingsPanel from './components/SettingsPanel'
import TrainerPanel from './components/TrainerPanel'
import { AppState, Settings } from './types'
import Landing from './components/Landing'
import HelpPanel from './components/HelpPanel'
import Onboarding from './components/Onboarding'
import { Camera, CameraOff, Settings as SettingsIcon, FlipHorizontal, Trash2, Volume2, RefreshCw } from 'lucide-react'

function speak(text: string) {
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
}

export default function App() {
  const [state, setState] = useState<AppState>({
    cameraActive: false,
    currentGesture: null,
    gestureConfidence: 0,
    gestureHistory: [],
    handsDetected: 0,
    isProcessing: false,
    settings: {
      threshold: 70,
      frameSkip: 3,
      showLandmarks: true,
      showSkeleton: true,
      mirror: true,
      language: 'en',
      voiceOn: false,
      useTrainedModel: false,
      recognitionMode: 'gestures',
      seqWindow: 16,
      cameraFacing: 'user',
    },
    error: null,
    loadingCamera: false,
    modelReady: false,
    trainingStatus: null,
    datasetStats: {},
    showLanding: true,
    showOnboarding: false,
    ambientLight: 0,
  })

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [trainerOpen, setTrainerOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)

  useEffect(() => {
    if (state.settings.voiceOn && state.currentGesture) speak(state.currentGesture)
  }, [state.settings.voiceOn, state.currentGesture])

  const updateState = (updater: (s: AppState) => AppState) => setState(prev => updater(prev))
  const setSettings = (partial: Partial<Settings>) => setState(s => ({ ...s, settings: { ...s.settings, ...partial } }))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'c') setState(s => ({ ...s, cameraActive: !s.cameraActive }))
      else if (e.key === 'm') setSettings({ mirror: !state.settings.mirror })
      else if (e.key === 's') setSettingsOpen(true)
      else if (e.key === 't') setTrainerOpen(true)
      else if (e.key === 'h') setHelpOpen(true)
      else if (e.key === 'v') setSettings({ voiceOn: !state.settings.voiceOn })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.settings.mirror, state.settings.voiceOn])
  return (
    <div className="min-h-screen flex flex-col">
      {state.showLanding && (
        <div className="fixed inset-0 z-40">
          <Landing
            onStart={() => setState(s => ({ ...s, showLanding: false, cameraActive: true, showOnboarding: true, settings: { ...s.settings, useTrainedModel: false, recognitionMode: 'gestures' } }))}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenTrainer={() => setTrainerOpen(true)}
          />
        </div>
      )}
      <header className="flex items-center justify-between p-4 border-b border-neutral-800">
        <h1 className="text-xl font-semibold">Hand Signal Translator</h1>
        <div className="flex items-center gap-2">
          <button
            className="px-3 py-2 rounded bg-neutral-800"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open settings"
          >
            <SettingsIcon size={18} />
          </button>
          <button
            className="px-3 py-2 rounded bg-neutral-800"
            onClick={() => setTrainerOpen(true)}
            aria-label="Open trainer"
          >
            Train
          </button>
          <button
            className="px-3 py-2 rounded bg-neutral-800"
            onClick={() => setHelpOpen(true)}
            aria-label="Open help"
          >
            Help
          </button>
        </div>
      </header>
      <main className="flex-1 grid grid-cols-1 md:grid-cols-3">
        <div className="md:col-span-2 flex items-center justify-center p-4">
          <div className="absolute left-4 top-4 bg-neutral-800/70 backdrop-blur rounded px-3 py-2 text-xs">
            <div>Mode: {state.settings.recognitionMode === 'signs' ? 'Sign Language' : 'Gestures'}</div>
            <div>Model: {state.modelReady ? 'Ready' : 'Not trained'}</div>
            <div>Hands: {state.handsDetected}</div>
            {state.settings.recognitionMode === 'signs' && <div>Seq window: {state.settings.seqWindow}</div>}
          </div>
          <CameraFeed state={state} setState={updateState} />
        </div>
        <aside className="md:col-span-1 border-l border-neutral-800">
          <Sidebar state={state} />
        </aside>
      </main>
      {state.error && (
        <div className="fixed inset-x-0 bottom-0 p-3 safe-pb">
          <div className="mx-auto max-w-xl rounded bg-red-900/60 border border-red-800 p-3">
            <div className="text-sm">{state.error}</div>
            <div className="text-xs text-neutral-300 mt-1">Allow camera permission. Close other apps using the camera. On iOS, use Safari with camera allowed. On Android, ensure Chrome has camera permission.</div>
            <div className="mt-2 flex gap-2">
              <button className="px-3 py-1 rounded bg-neutral-800" onClick={() => setState(s => ({ ...s, error: null }))} aria-label="Dismiss error">Dismiss</button>
              <button className="px-3 py-1 rounded bg-green-700" onClick={() => setState(s => ({ ...s, cameraActive: true, error: null }))} aria-label="Retry camera">Retry</button>
            </div>
          </div>
        </div>
      )}
      <footer className="p-4 border-t border-neutral-800">
        <div className="flex flex-wrap items-center gap-2 safe-pb">
          <button
            className="px-3 py-2 rounded bg-neutral-800 flex items-center gap-2"
            onClick={() => setState(s => ({ ...s, cameraActive: !s.cameraActive }))}
            aria-pressed={state.cameraActive}
            aria-label={state.cameraActive ? 'Turn camera off' : 'Turn camera on'}
          >
            {state.cameraActive ? <CameraOff size={18} /> : <Camera size={18} />}
            {state.cameraActive ? 'Camera Off' : 'Camera On'}
          </button>

          <button
            className="px-3 py-2 rounded bg-neutral-800 flex items-center gap-2"
            onClick={() => setSettings({ mirror: !state.settings.mirror })}
            aria-pressed={state.settings.mirror}
            aria-label="Toggle mirror mode"
          >
            <FlipHorizontal size={18} />
            Mirror Mode
          </button>

          <button
            className="px-3 py-2 rounded bg-neutral-800 flex items-center gap-2"
            onClick={() => setSettings({ cameraFacing: state.settings.cameraFacing === 'user' ? 'environment' : 'user' })}
            aria-label="Swap camera"
          >
            <RefreshCw size={18} />
            {state.settings.cameraFacing === 'user' ? 'Front' : 'Back'}
          </button>

          <button
            className="px-3 py-2 rounded bg-neutral-800 flex items-center gap-2"
            onClick={() => setState(s => ({ ...s, gestureHistory: [] }))}
            aria-label="Clear history"
          >
            <Trash2 size={18} />
            Clear History
          </button>

          <button
            className={`px-3 py-2 rounded ${state.settings.voiceOn ? 'bg-green-700' : 'bg-neutral-800'} flex items-center gap-2`}
            onClick={() => setSettings({ voiceOn: !state.settings.voiceOn })}
            aria-pressed={state.settings.voiceOn}
            aria-label="Toggle voice announcements"
          >
            <Volume2 size={18} />
            Voice
          </button>
        </div>
      </footer>

      <SettingsPanel open={settingsOpen} settings={state.settings} onClose={() => setSettingsOpen(false)} onChange={setSettings} />
      <TrainerPanel open={trainerOpen} state={state} setState={updateState} onClose={() => setTrainerOpen(false)} />
      <HelpPanel open={helpOpen} onClose={() => setHelpOpen(false)} />
      {state.showOnboarding && (
        <div className="fixed inset-0 z-50">
          <Onboarding
            state={state}
            setState={updateState}
            setSettings={setSettings}
            onClose={() => setState(s => ({ ...s, showOnboarding: false }))}
          />
        </div>
      )}
    </div>
  )
}
