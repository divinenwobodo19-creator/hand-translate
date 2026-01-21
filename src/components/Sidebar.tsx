import { AppState } from '../types'

type Props = {
  state: AppState
}

export default function Sidebar({ state }: Props) {
  const name = state.currentGesture ?? 'No gesture detected'
  const conf = Math.round(state.gestureConfidence * 100)
  return (
    <div className="h-full w-full p-4 space-y-4">
      <div className={`p-4 rounded bg-neutral-800 ${state.currentGesture ? 'ring-2 ring-green-500' : ''}`}>
        <div className="text-2xl font-bold">{name}</div>
        <div className="text-sm text-neutral-400">Confidence {conf}%</div>
        <div className="text-sm text-neutral-400">Hands detected {state.handsDetected}</div>
      </div>
      <div>
        <h3 className="text-lg font-semibold">Translation History</h3>
        <ul className="space-y-2 max-h-[50vh] overflow-auto" aria-label="Translation history">
          {state.gestureHistory.map((h, i) => (
            <li key={i} className="p-2 rounded bg-neutral-800 flex items-center justify-between">
              <span>{h.gesture}</span>
              <span className="text-xs text-neutral-400">{new Date(h.timestamp).toLocaleTimeString()} • {Math.round(h.confidence * 100)}%</span>
            </li>
          ))}
          {state.gestureHistory.length === 0 && (
            <li className="p-2 rounded bg-neutral-800 text-neutral-400">No history</li>
          )}
        </ul>
      </div>
    </div>
  )
}

