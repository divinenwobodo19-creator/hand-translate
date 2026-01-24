import { useEffect, useMemo, useState } from 'react'
import { AppState, Settings } from '../types'
import { seedDemoDataset, trainDemo, isModelReady, seedDemoSequenceDataset, trainDemoSequence, isSequenceModelReady, setLabels } from '../utils/ml'

type Props = {
  state: AppState
  setState: (updater: (s: AppState) => AppState) => void
  setSettings: (partial: Partial<Settings>) => void
  onClose: () => void
}

export default function Onboarding({ state, setState, setSettings, onClose }: Props) {
  const [step, setStep] = useState<number>(1)
  const [palm, setPalm] = useState(false)
  const [fist, setFist] = useState(false)
  const [peace, setPeace] = useState(false)
  const threshold = useMemo(() => Math.max(0.5, state.settings.threshold / 100), [state.settings.threshold])

  useEffect(() => {
    const g = state.currentGesture
    const c = state.gestureConfidence
    if (!g || c < threshold) return
    if (g === 'Open Palm') setPalm(true)
    if (g === 'Fist') setFist(true)
    if (g === 'Peace') setPeace(true)
  }, [state.currentGesture, state.gestureConfidence, threshold])

  const lightingOk = (state.ambientLight || 0) >= 35
  const allOk = palm && fist && peace

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur z-50">
      <div className="absolute inset-x-0 top-0 mx-auto max-w-xl w-full bg-neutral-800 border border-neutral-700 rounded-b p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Quick Onboarding</h2>
          <button className="px-3 py-1 rounded bg-neutral-700" onClick={onClose} aria-label="Close">Close</button>
        </div>
        {step === 1 && (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-neutral-300">Enable camera and try the demo. This mode uses built-in gesture rules for immediate results.</p>
            <div className="flex gap-2">
              <button
                className="px-3 py-2 rounded bg-green-700"
                onClick={() => {
                  setSettings({ useTrainedModel: false, recognitionMode: 'gestures' })
                  setState(s => ({ ...s, cameraActive: true }))
                  setStep(2)
                }}
                aria-label="Start demo"
              >
                Start Demo
              </button>
              <button
                className="px-3 py-2 rounded bg-neutral-800"
                onClick={() => setSettings({ cameraFacing: state.settings.cameraFacing === 'user' ? 'environment' : 'user' })}
                aria-label="Swap camera"
              >
                {state.settings.cameraFacing === 'user' ? 'Use Back Camera' : 'Use Front Camera'}
              </button>
              <button
                className="px-3 py-2 rounded bg-neutral-800"
                onClick={() => setSettings({ mirror: !state.settings.mirror })}
                aria-label="Toggle mirror"
              >
                {state.settings.mirror ? 'Unmirror' : 'Mirror'}
              </button>
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-neutral-300">Lighting check helps accuracy. Increase ambient light or face a uniform background.</p>
            <div className={`rounded p-3 ${lightingOk ? 'bg-green-900/50 border border-green-800' : 'bg-yellow-900/40 border border-yellow-800'}`}>
              <div className="text-sm">Ambient light: {Math.round(state.ambientLight || 0)}</div>
              <div className="text-xs text-neutral-300 mt-1">{lightingOk ? 'Good lighting detected' : 'Low lighting. Try brighter area or adjust background.'}</div>
            </div>
            <div className="flex gap-2">
              <button className="px-3 py-2 rounded bg-green-700" onClick={() => setStep(3)} aria-label="Continue">Continue</button>
              <button className="px-3 py-2 rounded bg-neutral-800" onClick={() => setStep(1)} aria-label="Back">Back</button>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-neutral-300">Perform each gesture until it turns green.</p>
            <ul className="space-y-2">
              <li className={`px-3 py-2 rounded ${palm ? 'bg-green-900/50 border border-green-800' : 'bg-neutral-700/50 border border-neutral-600'}`}>Open Palm</li>
              <li className={`px-3 py-2 rounded ${fist ? 'bg-green-900/50 border border-green-800' : 'bg-neutral-700/50 border border-neutral-600'}`}>Fist</li>
              <li className={`px-3 py-2 rounded ${peace ? 'bg-green-900/50 border border-green-800' : 'bg-neutral-700/50 border border-neutral-600'}`}>Peace</li>
            </ul>
            <div className="flex gap-2">
              <button
                className={`px-3 py-2 rounded ${allOk ? 'bg-green-700' : 'bg-neutral-800'}`}
                onClick={async () => {
                  if (!allOk) return
                  setState(s => ({ ...s, trainingStatus: 'Training demo…' }))
                  seedDemoDataset(36)
                  const res = await trainDemo()
                  setState(s => ({ ...s, trainingStatus: res.message || null, modelReady: isModelReady() }))
                  setSettings({ useTrainedModel: true, recognitionMode: 'gestures' })
                  onClose()
                }}
                aria-label="Finish"
              >
                Finish
              </button>
              <button className="px-3 py-2 rounded bg-neutral-800" onClick={() => setStep(2)} aria-label="Back">Back</button>
            </div>
            <div className="mt-3">
              <div className="text-sm text-neutral-300 mb-2">Or train a sequence demo (sign mode) for motion patterns.</div>
              <div className="flex gap-2">
                <button
                  className="px-3 py-2 rounded bg-cyan-700"
                  onClick={async () => {
                    setState(s => ({ ...s, trainingStatus: 'Training sequence demo…' }))
                    seedDemoSequenceDataset(12, state.settings.seqWindow || 16)
                    const res = await trainDemoSequence()
                    setState(s => ({ ...s, trainingStatus: res.message || null, modelReady: isSequenceModelReady() || s.modelReady }))
                    setSettings({ useTrainedModel: true, recognitionMode: 'signs' })
                    onClose()
                  }}
                  aria-label="Train sequence demo"
                >
                  Train Sequence Demo
                </button>
                <button
                  className="px-3 py-2 rounded bg-blue-700"
                  onClick={async () => {
                    setState(s => ({ ...s, trainingStatus: 'Loading starter words pack…' }))
                    setLabels(['HELLO', 'PLEASE', 'THANK YOU', 'YES', 'NO'])
                    seedDemoSequenceDataset(16, state.settings.seqWindow || 16)
                    const res = await trainDemoSequence()
                    setState(s => ({ ...s, trainingStatus: res.message || null, modelReady: isSequenceModelReady() || s.modelReady }))
                    setSettings({ useTrainedModel: true, recognitionMode: 'signs' })
                    onClose()
                  }}
                  aria-label="Load starter words pack"
                >
                  Load Starter Words Pack
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
