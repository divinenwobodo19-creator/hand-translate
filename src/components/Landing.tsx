type Props = {
  onStart: () => void
  onOpenSettings: () => void
  onOpenTrainer: () => void
}

export default function Landing({ onStart, onOpenSettings, onOpenTrainer }: Props) {
  return (
    <div className="min-h-screen relative text-white">
      <div className="absolute inset-0 -z-10">
        <div className="h-full w-full animate-gradient" style={{ backgroundImage: 'linear-gradient(135deg, #0f172a, #111827, #0f766e)' }} />
        <div className="absolute -top-12 -left-12 w-40 h-40 rounded-full bg-cyan-600/20 blur-3xl float" />
        <div className="absolute bottom-12 right-12 w-52 h-52 rounded-full bg-blue-600/20 blur-3xl float" />
      </div>
      <div className="max-w-5xl mx-auto px-6 py-16">
        <div className="flex items-center gap-4 fade-in">
          <div className="relative w-14 h-14">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-green-600 via-cyan-600 to-blue-600 opacity-50 blur-lg animate-gradient" />
            <svg viewBox="0 0 64 64" className="relative w-14 h-14">
              <defs>
                <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#22c55e" />
                  <stop offset="50%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>
              </defs>
              <path d="M20 40 L20 24 C20 20 24 20 24 24 L24 40
                       M28 40 L28 20 C28 16 32 16 32 20 L32 40
                       M36 40 L36 22 C36 18 40 18 40 22 L40 40
                       M44 40 L44 26 C44 22 48 22 48 26 L48 40
                       M18 40 C18 48 26 54 32 54 C38 54 46 48 46 40"
                    fill="none" stroke="url(#lg)" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent animate-gradient" style={{ backgroundImage: 'linear-gradient(135deg, #22c55e, #06b6d4, #3b82f6)' }}>
            Hand Signal Translator
          </h1>
        </div>
        <p className="mt-4 text-neutral-300 fade-in">
          Translate hand gestures and sign language using your webcam. Train your own models for
          static and dynamic signs, and use them in real time.
        </p>
        <div className="mt-8 flex flex-wrap gap-3 fade-in-delay-1 fade-in">
          <button className="px-4 py-2 rounded bg-green-700 hover:bg-green-600 transition" onClick={onStart} aria-label="Get started">Get Started</button>
          <button className="px-4 py-2 rounded bg-neutral-800 hover:bg-neutral-700 transition" onClick={onOpenSettings} aria-label="Open settings">Settings</button>
          <button className="px-4 py-2 rounded bg-neutral-800 hover:bg-neutral-700 transition" onClick={onOpenTrainer} aria-label="Open trainer">Trainer</button>
        </div>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 fade-in-delay-2 fade-in">
          <div className="p-4 rounded bg-neutral-800/70 backdrop-blur border border-neutral-700/60 hover:border-neutral-500 transition">
            <h3 className="font-semibold">Live Detection</h3>
            <p className="text-sm text-neutral-300 mt-2">Use Mediapipe landmarks to detect gestures and signs in real time.</p>
          </div>
          <div className="p-4 rounded bg-neutral-800/70 backdrop-blur border border-neutral-700/60 hover:border-neutral-500 transition">
            <h3 className="font-semibold">Trainable Models</h3>
            <p className="text-sm text-neutral-300 mt-2">Collect samples and train frame or sequence models in your browser.</p>
          </div>
          <div className="p-4 rounded bg-neutral-800/70 backdrop-blur border border-neutral-700/60 hover:border-neutral-500 transition">
            <h3 className="font-semibold">Save & Load</h3>
            <p className="text-sm text-neutral-300 mt-2">Persist models locally with IndexedDB and reload them later.</p>
          </div>
        </div>
        <div className="mt-12 fade-in-delay-3 fade-in">
          <div className="h-1 w-48 rounded bg-gradient-to-r from-green-600 via-cyan-600 to-blue-600 animate-gradient" />
        </div>
      </div>
    </div>
  )
}
