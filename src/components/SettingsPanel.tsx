import { Settings } from '../types'

type Props = {
  open: boolean
  settings: Settings
  onClose: () => void
  onChange: (s: Partial<Settings>) => void
}

export default function SettingsPanel({ open, settings, onClose, onChange }: Props) {
  return (
    <div
      aria-hidden={!open}
      aria-label="Settings"
      className={`fixed right-0 top-0 h-full w-96 bg-neutral-800 shadow-xl transition-transform z-50 ${open ? 'translate-x-0' : 'translate-x-full'}`}
    >
      <div className="p-4 space-y-4 h-full overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Settings</h2>
          <button className="px-3 py-1 rounded bg-neutral-700" onClick={onClose} aria-label="Close settings">Close</button>
        </div>
        <label className="block">Detection threshold
          <input
            type="range"
            min={50}
            max={95}
            value={settings.threshold}
            onChange={e => onChange({ threshold: Number(e.target.value) })}
            className="w-full"
            aria-valuemin={50}
            aria-valuemax={95}
            aria-valuenow={settings.threshold}
          />
          <div className="text-sm">{settings.threshold}%</div>
        </label>
        <label className="block">Frame skip
          <input
            type="range"
            min={1}
            max={5}
            value={settings.frameSkip}
            onChange={e => onChange({ frameSkip: Number(e.target.value) })}
            className="w-full"
            aria-valuemin={1}
            aria-valuemax={5}
            aria-valuenow={settings.frameSkip}
          />
          <div className="text-sm">Process every {settings.frameSkip} frame(s)</div>
        </label>
        <div className="space-y-2">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.showLandmarks} onChange={e => onChange({ showLandmarks: e.target.checked })} />
            Show landmarks
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.showSkeleton} onChange={e => onChange({ showSkeleton: e.target.checked })} />
            Show skeleton
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.mirror} onChange={e => onChange({ mirror: e.target.checked })} />
            Mirror mode
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.voiceOn} onChange={e => onChange({ voiceOn: e.target.checked })} />
            Voice announcements
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.useTrainedModel} onChange={e => onChange({ useTrainedModel: e.target.checked })} />
            Use trained model
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={settings.demoMode || false} onChange={e => onChange({ demoMode: e.target.checked })} />
            Demo mode
          </label>
        </div>
        <label className="block">Language
          <select value={settings.language} onChange={e => onChange({ language: e.target.value as any })} className="w-full bg-neutral-700 p-2 rounded">
            <option value="en">English</option>
          </select>
        </label>
        <label className="block">Recognition mode
          <select value={settings.recognitionMode} onChange={e => onChange({ recognitionMode: e.target.value as any })} className="w-full bg-neutral-700 p-2 rounded">
            <option value="gestures">Gestures</option>
            <option value="signs">Sign Language</option>
          </select>
        </label>
        <label className="block">Sequence window
          <input
            type="number"
            min={8}
            max={64}
            value={settings.seqWindow}
            onChange={e => onChange({ seqWindow: Number(e.target.value) })}
            className="w-full bg-neutral-700 p-2 rounded"
          />
        </label>
        <label className="block">Camera facing
          <select value={settings.cameraFacing} onChange={e => onChange({ cameraFacing: e.target.value as any })} className="w-full bg-neutral-700 p-2 rounded">
            <option value="user">Front</option>
            <option value="environment">Back</option>
          </select>
        </label>
      </div>
    </div>
  )
}
