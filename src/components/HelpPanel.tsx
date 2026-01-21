type Props = {
  open: boolean
  onClose: () => void
}

export default function HelpPanel({ open, onClose }: Props) {
  return (
    <div
      aria-hidden={!open}
      aria-label="Help"
      className={`fixed right-0 top-0 h-full w-96 bg-neutral-800 shadow-xl transition-transform z-50 ${open ? 'translate-x-0' : 'translate-x-full'}`}
    >
      <div className="p-4 space-y-4 h-full overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Help</h2>
          <button className="px-3 py-1 rounded bg-neutral-700" onClick={onClose} aria-label="Close help">Close</button>
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold">Camera Access</h3>
          <p className="text-sm text-neutral-300">Allow camera permission. On iOS/Safari enable camera in Settings. On Android ensure Chrome has camera permission.</p>
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold">Training</h3>
          <p className="text-sm text-neutral-300">Use Trainer to collect samples. For sequences, set window length and perform the sign motion. Train and Save.</p>
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold">Recognition</h3>
          <p className="text-sm text-neutral-300">Toggle “Use trained model” in Settings. For Sign Language, the sequence model runs when enough frames are buffered.</p>
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold">PWA Install</h3>
          <p className="text-sm text-neutral-300">Open the site over HTTPS and use Add to Home Screen. The app works offline for previously loaded assets.</p>
        </div>
      </div>
    </div>
  )
}
