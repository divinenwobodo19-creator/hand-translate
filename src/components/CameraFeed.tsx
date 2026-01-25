import { useEffect, useMemo, useRef } from 'react'
import { AppState, GestureHistoryItem, HandResult, Landmark } from '../types'
import { loadHands } from '../utils/mediapipeLoader'
import { drawLandmarks, drawSkeleton, clearCanvas, drawLandmarksSquares, drawHalo } from '../utils/draw'
import { classifyGesture } from '../utils/gesture'
import { StableGesture } from '../utils/stableGesture'
import { collectFromHand, isModelReady, predict, collectSequenceFrame, isSequenceModelReady, predictSequence, extractFeatures, generateDemoFeature } from '../utils/ml'

type Props = {
  state: AppState
  setState: (updater: (s: AppState) => AppState) => void
}

export default function CameraFeed({ state, setState }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const handsRef = useRef<any | null>(null)
  const frameIndexRef = useRef<number>(0)
  const stable = useMemo(() => new StableGesture(500), [])
  const noHandsSinceRef = useRef<number | null>(null)
  const seqBufferRef = useRef<number[][]>([])
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const fpsCountRef = useRef<number>(0)
  const lastFpsTsRef = useRef<number>(performance.now())
  const demoIdxRef = useRef<number>(0)
  const demoLabels = useMemo(() => ['HELLO', 'PLEASE', 'THANK YOU', 'YES', 'NO'], [])

  useEffect(() => {
    if (!state.cameraActive) {
      stop()
      return
    }
    start()
    return () => stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.cameraActive])

  useEffect(() => {
    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video) return
    const w = video.videoWidth || 640
    const h = video.videoHeight || 480
    canvas.width = w
    canvas.height = h
  }, [videoRef.current?.videoWidth, videoRef.current?.videoHeight])

  async function tryNativeGetUserMedia(camera: 'front' | 'back') {
    try {
      const w = window as any
      if (!w.navigator?.mediaDevices?.getUserMedia && w.cordova?.plugins?.iosrtc?.registerGlobals) {
        w.cordova.plugins.iosrtc.registerGlobals()
      }
      const has = !!(navigator as any)?.mediaDevices?.getUserMedia
      if (!has) return null
      const stream = await (navigator as any).mediaDevices.getUserMedia({
        video: {
          facingMode: camera === 'front' ? 'user' : 'environment',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      })
      return stream
    } catch {
      return null
    }
  }

  async function start() {
    setState(s => ({ ...s, loadingCamera: true, error: null }))
    const isSecure = (window as any).isSecureContext
    const hasMedia = !!(navigator as any)?.mediaDevices?.getUserMedia
    if (!hasMedia) {
      const streamNative = await tryNativeGetUserMedia(state.settings.cameraFacing === 'user' ? 'front' : 'back')
      if (streamNative) {
        const video = videoRef.current!
          ; (video as any).srcObject = streamNative
        await video.play()
        handsRef.current = await loadHands()
        handsRef.current.onResults(onResults)
        setState(s => ({ ...s, loadingCamera: false, error: null }))
        loop()
        return
      } else {
        const msg = !isSecure && location.hostname !== 'localhost'
          ? 'Camera API unavailable in non-secure context. Open via HTTPS or localhost.'
          : 'Camera API unavailable on this device/browser.'
        setState(s => ({
          ...s,
          loadingCamera: false,
          error: msg,
          cameraActive: false,
          settings: { ...s.settings, demoMode: true },
          trainingStatus: 'Demo mode enabled (no camera)',
        }))
        return
      }
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: state.settings.cameraFacing,
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      })
      const video = videoRef.current!
      video.srcObject = stream
      await video.play()
      lightCanvasRef.current = document.createElement('canvas')
      lightCanvasRef.current.width = 32
      lightCanvasRef.current.height = 24
      handsRef.current = await loadHands()
      handsRef.current.onResults(onResults)
      setState(s => ({ ...s, loadingCamera: false }))
      loop()
    } catch (e: any) {
      // Fallback: try opposite facing mode
      try {
        const alt = state.settings.cameraFacing === 'user' ? 'environment' : 'user'
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: alt,
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        })
        const video = videoRef.current!
        video.srcObject = stream
        await video.play()
        handsRef.current = await loadHands()
        handsRef.current.onResults(onResults)
        setState(s => ({ ...s, loadingCamera: false, error: null, settings: { ...s.settings, cameraFacing: alt } }))
        loop()
      } catch (e2: any) {
        const streamNative = await tryNativeGetUserMedia(state.settings.cameraFacing === 'user' ? 'front' : 'back')
        if (streamNative) {
          const video = videoRef.current!
            ; (video as any).srcObject = streamNative
          await video.play()
          handsRef.current = await loadHands()
          handsRef.current.onResults(onResults)
          setState(s => ({ ...s, loadingCamera: false, error: null }))
          loop()
        } else {
          setState(s => ({ ...s, loadingCamera: false, error: e2?.message || e?.message || 'Camera access failed' }))
        }
      }
    }
  }

  function stop() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    const video = videoRef.current
    const stream = video?.srcObject as MediaStream | null
    if (stream) {
      stream.getTracks().forEach(t => t.stop())
      if (video) video.srcObject = null
    }
    handsRef.current = null
    lightCanvasRef.current = null
    setState(s => ({ ...s, isProcessing: false, handsDetected: 0 }))
  }

  async function loop() {
    const video = videoRef.current
    if (!video || !handsRef.current) return
    const process = async () => {
      const now = performance.now()
      frameIndexRef.current = (frameIndexRef.current + 1) % 1_000_000
      const skip = state.settings.frameSkip
      if (frameIndexRef.current % skip === 0) {
        setState(s => ({ ...s, isProcessing: true }))
        await handsRef.current.send({ image: video })
        fpsCountRef.current += 1
      }
      if (now - lastFpsTsRef.current >= 1000) {
        setState(s => ({ ...s, fps: fpsCountRef.current }))
        fpsCountRef.current = 0
        lastFpsTsRef.current = now
      }
      rafRef.current = requestAnimationFrame(process)
    }
    rafRef.current = requestAnimationFrame(process)
  }

  function normalize(lm: Landmark[], w: number, h: number, mirror: boolean) {
    const wrist = lm[0]
    return lm.map(p => {
      const x = p.x * w
      const y = p.y * h
      const nx = mirror ? w - x : x
      return { x: nx, y, z: p.z - wrist.z }
    })
  }

  async function onResults(results: any) {
    const video = videoRef.current!
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const w = video.videoWidth
    const h = video.videoHeight
    clearCanvas(ctx, w, h)
    if (lightCanvasRef.current) {
      const lc = lightCanvasRef.current
      const lctx = lc.getContext('2d')!
      lctx.drawImage(video, 0, 0, lc.width, lc.height)
      const img = lctx.getImageData(0, 0, lc.width, lc.height)
      let sum = 0
      for (let i = 0; i < img.data.length; i += 4) {
        const r = img.data[i]
        const g = img.data[i + 1]
        const b = img.data[i + 2]
        sum += 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const mean = sum / (img.data.length / 4)
      setState(s => ({ ...s, ambientLight: mean }))
    }

    const hands: HandResult[] = []
    if (results.multiHandLandmarks) {
      for (let i = 0; i < results.multiHandLandmarks.length; i++) {
        const entry = results.multiHandedness?.[i]
        const first = Array.isArray(entry) ? entry[0] : entry
        const label = first?.label as 'Left' | 'Right' | undefined
        const score = first?.score ?? 0
        const lmNorm = normalize(results.multiHandLandmarks[i], w, h, state.settings.mirror)
        const lmUnmirrored = normalize(results.multiHandLandmarks[i], w, h, false)
        const inferred = lmUnmirrored[5].x < lmUnmirrored[17].x ? ('Right' as const) : ('Left' as const)
        const handedness = label ?? inferred
        const handednessScore = label ? score : 0.5
        hands.push({ landmarks: lmNorm, handedness, handednessScore })
      }
    }
    setState(s => ({ ...s, handsDetected: hands.length }))

    for (const hand of hands) {
      collectFromHand(hand)
      collectSequenceFrame(hand)
      const displayHandedness = state.settings.mirror ? (hand.handedness === 'Left' ? 'Right' : 'Left') : hand.handedness
      const color = displayHandedness === 'Left' ? '#22c55e' : '#3b82f6'
      if (state.settings.showSkeleton) drawSkeleton(ctx, hand.landmarks, color)
      if (state.settings.showLandmarks) {
        if (displayHandedness === 'Left') drawLandmarks(ctx, hand.landmarks, color)
        else drawLandmarksSquares(ctx, hand.landmarks, color)
      }
      const wrist = hand.landmarks[0]
      drawHalo(ctx, wrist.x, wrist.y, color)
      ctx.fillStyle = color
      ctx.font = '14px system-ui'
      ctx.fillText(`${displayHandedness} ${(hand.handednessScore * 100).toFixed(0)}%`, wrist.x + 18, wrist.y + 4)
    }

    if (hands.length === 0) {
      if (noHandsSinceRef.current == null) noHandsSinceRef.current = performance.now()
      const elapsed = performance.now() - noHandsSinceRef.current
      if (elapsed > 2500) {
        ctx.fillStyle = 'rgba(255,255,255,0.8)'
        ctx.font = '16px system-ui'
        ctx.fillText('Low visibility. Improve lighting or background contrast.', 12, h - 20)
      }
      if (state.settings.demoMode && isSequenceModelReady()) {
        const idx = demoIdxRef.current % demoLabels.length
        const f = generateDemoFeature(demoLabels[idx])
        demoIdxRef.current++
        const buf = seqBufferRef.current
        buf.push(f)
        const w2 = state.settings.seqWindow || 16
        while (buf.length > w2) buf.shift()
        if (buf.length === w2) {
          const r = await predictSequence(buf)
          if (r.gesture && r.confidence > (state.settings.threshold / 100)) {
            setState(s => {
              const historyItem: GestureHistoryItem = {
                gesture: r.gesture!,
                timestamp: Date.now(),
                confidence: Math.round(r.confidence * 100) / 100,
              }
              const newHistory = [historyItem, ...s.gestureHistory].slice(0, 10)
              return { ...s, currentGesture: r.gesture!, gestureConfidence: r.confidence, gestureHistory: newHistory }
            })
          }
        }
      }
    } else {
      noHandsSinceRef.current = null
    }

    let best: { gesture: string | null; confidence: number } = { gesture: null, confidence: 0 }
    if (state.settings.useTrainedModel) {
      if (state.settings.recognitionMode === 'signs' && isSequenceModelReady()) {
        const chosen = hands[0]
        if (chosen) {
          const f = extractFeatures(chosen)
          const buf = seqBufferRef.current
          buf.push(f)
          const w = state.settings.seqWindow || 16
          while (buf.length > w) buf.shift()
          if (buf.length === w) {
            const r = await predictSequence(buf)
            best = r
          }
        }
      } else if (isModelReady()) {
        for (const hand of hands) {
          const r = await predict(hand)
          if (r.confidence > best.confidence) best = r
        }
      }
    }
    if (!best.gesture) {
      for (const hand of hands) {
        const r = classifyGesture(hand)
        if (r.confidence > best.confidence) best = r
      }
    }

    const threshold = state.settings.threshold / 100
    if (!best.gesture || best.confidence < threshold) {
      setState(s => ({ ...s, currentGesture: null, gestureConfidence: 0 }))
      return
    }

    const now = performance.now()
    const stableRes = stable.next(best.gesture, best.confidence, now)
    if (stableRes) {
      setState(s => {
        const historyItem: GestureHistoryItem = {
          gesture: stableRes.g!,
          timestamp: Date.now(),
          confidence: Math.round(stableRes.c * 100) / 100,
        }
        const newHistory = [historyItem, ...s.gestureHistory].slice(0, 10)
        return { ...s, currentGesture: stableRes.g!, gestureConfidence: stableRes.c, gestureHistory: newHistory }
      })
    } else {
      setState(s => ({ ...s, currentGesture: best.gesture, gestureConfidence: best.confidence }))
    }
  }

  return (
    <div className="relative w-full h-full">
      <div className="relative mx-auto" style={{ maxWidth: 960 }}>
        <div className="relative">
          <video
            ref={videoRef}
            className={`w-full h-auto ${state.settings.mirror ? 'scale-x-[-1]' : ''}`}
            aria-label="Webcam"
          />
          <canvas ref={canvasRef} className="absolute left-0 top-0 w-full h-auto" width={640} height={480} aria-hidden="true" />
        </div>
        {state.loadingCamera && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">Loading camera…</div>
        )}
        {state.error && (
          <div className="mt-2 text-red-400" role="alert">{state.error}</div>
        )}
      </div>
    </div>
  )
}
