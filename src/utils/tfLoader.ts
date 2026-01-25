declare global {
  interface Window {
    tf: any
  }
}

const TF_VERSION = '4.16.0'
const TF_CDN = `https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@${TF_VERSION}/dist/tf.min.js`
const TF_LOCAL = `/vendor/tf.min.js`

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

export async function loadTF() {
  if (!(window as any).tf) {
    try {
      await loadScript(TF_CDN)
    } catch {
      await loadScript(TF_LOCAL)
    }
  }
  return (window as any).tf
}
