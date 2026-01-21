import { HandResult, Landmark, GestureName } from '../types'

function v(a: Landmark, b: Landmark) {
  return { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }
}

function dot(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

function mag(a: { x: number; y: number; z: number }) {
  return Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z)
}

function angleAt(a: Landmark, b: Landmark, c: Landmark) {
  const ab = v(b, a)
  const cb = v(b, c)
  const d = dot(ab, cb)
  const m = mag(ab) * mag(cb)
  if (m === 0) return 0
  const cos = Math.min(1, Math.max(-1, d / m))
  return Math.acos(cos) * (180 / Math.PI)
}

function dist(a: Landmark, b: Landmark) {
  const dx = a.x - b.x
  const dy = a.y - b.y
  const dz = a.z - b.z
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

function palmSize(lm: Landmark[]) {
  return dist(lm[0], lm[9]) + dist(lm[0], lm[13]) + dist(lm[0], lm[17])
}

function isFingerExtended(lm: Landmark[], finger: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky') {
  if (finger === 'thumb') {
    const a = lm[1]
    const b = lm[2]
    const c = lm[4]
    const ang = angleAt(a, b, c)
    return ang > 160
  }
  const idx = finger === 'index' ? 5 : finger === 'middle' ? 9 : finger === 'ring' ? 13 : 17
  const mcp = lm[idx]
  const pip = lm[idx + 1]
  const tip = lm[idx + 3]
  const ang = angleAt(mcp, pip, tip)
  return ang > 160 && dist(tip, lm[0]) > dist(mcp, lm[0])
}

function thumbDirectionUpDown(lm: Landmark[]) {
  const tip = lm[4]
  const mcp = lm[2]
  return tip.y < mcp.y ? 'up' : 'down'
}

function twoFingerSeparation(lm: Landmark[], aIdx: number, bIdx: number) {
  return dist(lm[aIdx], lm[bIdx])
}

export function classifyGesture(hand: HandResult) {
  const lm = hand.landmarks
  const palm = palmSize(lm)
  const ext = {
    thumb: isFingerExtended(lm, 'thumb'),
    index: isFingerExtended(lm, 'index'),
    middle: isFingerExtended(lm, 'middle'),
    ring: isFingerExtended(lm, 'ring'),
    pinky: isFingerExtended(lm, 'pinky'),
  }

  const allExtended = ext.thumb && ext.index && ext.middle && ext.ring && ext.pinky
  const noneExtended = !ext.thumb && !ext.index && !ext.middle && !ext.ring && !ext.pinky

  if (noneExtended) {
    return { gesture: 'Fist' as GestureName, confidence: 0.9 }
  }

  if (ext.index && ext.middle && !ext.ring && !ext.pinky) {
    const sep = twoFingerSeparation(lm, 8, 12)
    const confidence = Math.min(1, sep / (palm * 0.4))
    return { gesture: 'Peace' as GestureName, confidence }
  }

  const thumbCircleDist = dist(lm[4], lm[8])
  if (thumbCircleDist < palm * 0.15 && ext.middle && ext.ring && ext.pinky) {
    const confidence = Math.max(0.7, 1 - thumbCircleDist / (palm * 0.15))
    return { gesture: 'OK' as GestureName, confidence }
  }

  if (allExtended) {
    const sep1 = twoFingerSeparation(lm, 8, 12)
    const sep2 = twoFingerSeparation(lm, 12, 16)
    const sep3 = twoFingerSeparation(lm, 16, 20)
    const spread = (sep1 + sep2 + sep3) / palm
    const confidence = Math.min(1, spread / 0.9)
    return { gesture: 'Open Palm' as GestureName, confidence }
  }

  if (ext.index && !ext.middle && !ext.ring && !ext.pinky) {
    return { gesture: 'Pointing' as GestureName, confidence: 0.85 }
  }

  if (ext.index && !ext.middle && !ext.ring && ext.pinky) {
    return { gesture: 'Rock' as GestureName, confidence: 0.85 }
  }

  if (ext.thumb && !ext.index && !ext.middle && !ext.ring && !ext.pinky) {
    const dir = thumbDirectionUpDown(lm)
    if (dir === 'up') return { gesture: 'Thumbs Up' as GestureName, confidence: 0.9 }
    return { gesture: 'Thumbs Down' as GestureName, confidence: 0.9 }
  }

  return { gesture: null, confidence: 0 }
}

