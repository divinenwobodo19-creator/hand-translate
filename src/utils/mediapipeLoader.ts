declare global {
  interface Window {
    Hands: any
  }
}

const HANDS_VERSION = '0.4.1675469240'
const HANDS_CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/hands@${HANDS_VERSION}`
const HANDS_LOCAL = `/vendor/mediapipe`

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = src
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Failed to load ' + src))
    document.head.appendChild(s)
  })
}

export async function loadHands() {
  if (!(window as any).Hands) {
    try {
      await loadScript(`${HANDS_CDN}/hands.js`)
    } catch {
      await loadScript(`${HANDS_LOCAL}/hands.js`)
    }
  }
  const HandsCtor = (window as any).Hands
  const hands = new HandsCtor({
    locateFile: (file: string) => `${HANDS_LOCAL}/${file}`,
  })
  hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  })
  return hands
}
