export async function ensureIOSRTC() {
  try {
    const w = window as any
    const cordova = w.cordova
    const iosrtc = cordova?.plugins?.iosrtc
    if (iosrtc?.registerGlobals) {
      iosrtc.registerGlobals()
      return true
    }
  } catch {}
  return false
}
