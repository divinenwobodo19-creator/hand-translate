import { HandResult, Landmark } from '../types'
import { loadTF } from './tfLoader'

type Dataset = {
  labels: string[]
  samples: Record<string, number[][]>
}

let dataset: Dataset = {
  labels: ['Thumbs Up', 'Thumbs Down', 'Peace', 'OK', 'Open Palm', 'Fist', 'Pointing', 'Rock'],
  samples: {
    'Thumbs Up': [],
    'Thumbs Down': [],
    Peace: [],
    OK: [],
    'Open Palm': [],
    Fist: [],
    Pointing: [],
    Rock: [],
  },
}

let collectLabel: string | null = null
let model: any = null
let inputSize = 0
let modelSeq: any = null
let seqCollectLabel: string | null = null
let seqWindow = 16
let seqBuffer: number[][] = []
let datasetSeq: { labels: string[]; samples: Record<string, number[][][]> } = {
  labels: [...dataset.labels],
  samples: {},
}
for (const l of datasetSeq.labels) datasetSeq.samples[l] = []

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

export function extractFeatures(hand: HandResult) {
  const lm = hand.landmarks
  const palm = palmSize(lm)
  const thumbA = angleAt(lm[1], lm[2], lm[4])
  const idxA = angleAt(lm[5], lm[6], lm[8])
  const midA = angleAt(lm[9], lm[10], lm[12])
  const ringA = angleAt(lm[13], lm[14], lm[16])
  const pinkA = angleAt(lm[17], lm[18], lm[20])
  const idxD = dist(lm[8], lm[0]) / palm
  const midD = dist(lm[12], lm[0]) / palm
  const ringD = dist(lm[16], lm[0]) / palm
  const pinkD = dist(lm[20], lm[0]) / palm
  const thumbD = dist(lm[4], lm[0]) / palm
  const sep1 = dist(lm[8], lm[12]) / palm
  const sep2 = dist(lm[12], lm[16]) / palm
  const sep3 = dist(lm[16], lm[20]) / palm
  const wristZ = lm[0].z
  const zMean = (lm[4].z + lm[8].z + lm[12].z + lm[16].z + lm[20].z) / 5 - wristZ
  const h = hand.handedness === 'Left' ? 0 : 1
  const arr = [
    thumbA,
    idxA,
    midA,
    ringA,
    pinkA,
    idxD,
    midD,
    ringD,
    pinkD,
    thumbD,
    sep1,
    sep2,
    sep3,
    zMean,
    h,
  ]
  inputSize = arr.length
  return arr
}

export function startCollect(label: string) {
  collectLabel = label
}

export function stopCollect() {
  collectLabel = null
}

export function collectFromHand(hand: HandResult) {
  if (!collectLabel) return
  const f = extractFeatures(hand)
  const arr = dataset.samples[collectLabel]
  if (arr.length >= 1000) return
  arr.push(f)
}

export function getDetailedStats(): Record<string, { frame: number; seq: number }> {
  const stats: Record<string, { frame: number; seq: number }> = {} as any
  for (const l of dataset.labels) {
    const f = dataset.samples[l]?.length ?? 0
    const s = datasetSeq.samples[l]?.length ?? 0
    stats[l] = { frame: f, seq: s }
  }
  return stats
}

export async function train() {
  const tf = await loadTF()
  const xs: number[][] = []
  const ys: number[] = []
  for (let i = 0; i < dataset.labels.length; i++) {
    const l = dataset.labels[i]
    const samples = dataset.samples[l]
    for (const s of samples) {
      xs.push(s)
      ys.push(i)
    }
  }
  if (xs.length < dataset.labels.length) return { ok: false, message: 'Not enough samples' }
  const x = tf.tensor2d(xs, [xs.length, inputSize])
  const y = tf.oneHot(tf.tensor1d(ys, 'int32'), dataset.labels.length)
  const m = tf.sequential()
  m.add(tf.layers.dense({ units: 32, activation: 'relu', inputShape: [inputSize] }))
  m.add(tf.layers.dense({ units: 32, activation: 'relu' }))
  m.add(tf.layers.dense({ units: dataset.labels.length, activation: 'softmax' }))
  m.compile({ optimizer: tf.train.adam(0.001), loss: 'categoricalCrossentropy', metrics: ['accuracy'] })
  const res = await m.fit(x, y, { epochs: 25, batchSize: 32, shuffle: true, verbose: 0 })
  model = m
  x.dispose()
  y.dispose()
  return { ok: true, message: `acc ${(res.history.acc?.[res.history.acc.length - 1] ?? 0).toFixed(2)}` }
}

export function isModelReady() {
  return !!model
}

export async function predict(hand: HandResult) {
  if (!model) return { gesture: null as string | null, confidence: 0 }
  const tf = await loadTF()
  const f = extractFeatures(hand)
  const x = tf.tensor2d([f], [1, inputSize])
  const y = model.predict(x)
  const arr = Array.from(y.dataSync() as Float32Array)
  x.dispose()
  if (y.dispose) y.dispose()
  let bestI = 0
  let bestV = -Infinity
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] > bestV) {
      bestV = arr[i]
      bestI = i
    }
  }
  const label = dataset.labels[bestI]
  return { gesture: label, confidence: bestV }
}

export function clearDataset() {
  for (const l of dataset.labels) {
    dataset.samples[l] = []
  }
}

export function clearLabel(label: string) {
  if (dataset.samples[label]) dataset.samples[label] = []
  if (datasetSeq.samples[label]) datasetSeq.samples[label] = []
}
export function exportDataset(): string {
  const obj = {
    labels: dataset.labels,
    frames: dataset.samples,
    seqLabels: datasetSeq.labels,
    sequences: datasetSeq.samples,
    inputSize,
  }
  return JSON.stringify(obj)
}

export function importDataset(json: string) {
  try {
    const obj = JSON.parse(json)
    if (Array.isArray(obj.labels) && obj.frames && typeof obj.inputSize === 'number') {
      dataset.labels = obj.labels
      dataset.samples = obj.frames
      inputSize = obj.inputSize
    }
    if (Array.isArray(obj.seqLabels) && obj.sequences) {
      datasetSeq.labels = obj.seqLabels
      datasetSeq.samples = obj.sequences
    }
    return true
  } catch {
    return false
  }
}
export async function saveModel() {
  if (!model) return false
  const tf = await loadTF()
  await model.save('indexeddb://hand-gesture-model')
  return true
}

export async function loadModel() {
  const tf = await loadTF()
  try {
    model = await tf.loadLayersModel('indexeddb://hand-gesture-model')
    return true
  } catch {
    return false
  }
}

export async function saveSequenceModel() {
  if (!modelSeq) return false
  const tf = await loadTF()
  await modelSeq.save('indexeddb://hand-sequence-model')
  return true
}

export async function loadSequenceModel() {
  const tf = await loadTF()
  try {
    modelSeq = await tf.loadLayersModel('indexeddb://hand-sequence-model')
    return true
  } catch {
    return false
  }
}

export function setLabels(labels: string[]) {
  dataset.labels = labels
  dataset.samples = {}
  for (const l of labels) {
    dataset.samples[l] = []
  }
  datasetSeq.labels = labels
  datasetSeq.samples = {}
  for (const l of labels) datasetSeq.samples[l] = []
}

export function startSequenceCollect(label: string, window: number) {
  seqCollectLabel = label
  seqWindow = window
  seqBuffer = []
}

export function stopSequenceCollect() {
  seqCollectLabel = null
  seqBuffer = []
}

export function collectSequenceFrame(hand: HandResult) {
  if (!seqCollectLabel) return
  const f = extractFeatures(hand)
  seqBuffer.push(f)
  if (seqBuffer.length >= seqWindow) {
    const arr = datasetSeq.samples[seqCollectLabel]
    if (arr.length < 1000) arr.push(seqBuffer.slice(0, seqWindow))
    seqBuffer = []
  }
}

export async function trainSequence() {
  const tf = await loadTF()
  const xs: number[][][] = []
  const ys: number[] = []
  for (let i = 0; i < datasetSeq.labels.length; i++) {
    const l = datasetSeq.labels[i]
    const samples = datasetSeq.samples[l]
    for (const s of samples) {
      xs.push(s)
      ys.push(i)
    }
  }
  if (xs.length < datasetSeq.labels.length) return { ok: false, message: 'Not enough sequences' }
  const x = tf.tensor3d(xs, [xs.length, seqWindow, inputSize])
  const y = tf.oneHot(tf.tensor1d(ys, 'int32'), datasetSeq.labels.length)
  const m = tf.sequential()
  m.add(tf.layers.lstm({ units: 48, inputShape: [seqWindow, inputSize], returnSequences: false }))
  m.add(tf.layers.dense({ units: 48, activation: 'relu' }))
  m.add(tf.layers.dense({ units: datasetSeq.labels.length, activation: 'softmax' }))
  m.compile({ optimizer: tf.train.adam(0.001), loss: 'categoricalCrossentropy', metrics: ['accuracy'] })
  const res = await m.fit(x, y, { epochs: 30, batchSize: 16, shuffle: true, verbose: 0 })
  modelSeq = m
  x.dispose()
  y.dispose()
  return { ok: true, message: `seq acc ${(res.history.acc?.[res.history.acc.length - 1] ?? 0).toFixed(2)}` }
}

export function isSequenceModelReady() {
  return !!modelSeq
}

export async function predictSequence(buffer: number[][]) {
  if (!modelSeq) return { gesture: null as string | null, confidence: 0 }
  if (buffer.length === 0) return { gesture: null as string | null, confidence: 0 }
  const tf = await loadTF()
  const b = buffer.slice(-seqWindow)
  if (b.length < seqWindow) return { gesture: null as string | null, confidence: 0 }
  const x = tf.tensor3d([b], [1, seqWindow, inputSize])
  const y = modelSeq.predict(x)
  const arr = Array.from(y.dataSync() as Float32Array)
  x.dispose()
  if (y.dispose) y.dispose()
  let bestI = 0
  let bestV = -Infinity
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] > bestV) {
      bestV = arr[i]
      bestI = i
    }
  }
  const label = datasetSeq.labels[bestI]
  return { gesture: label, confidence: bestV }
}

function r(n: number, s: number) {
  return n + (Math.random() - 0.5) * s
}

function proto(label: string, h: number) {
  if (label === 'HELLO') {
    return [r(120, 10), r(160, 8), r(90, 10), r(85, 10), r(150, 8), r(0.75, 0.06), r(0.88, 0.06), r(0.64, 0.05), r(0.55, 0.05), r(0.6, 0.05), r(0.22, 0.05), r(0.28, 0.05), r(0.26, 0.05), r(0.01, 0.02), h]
  }
  if (label === 'PLEASE') {
    return [r(140, 10), r(150, 8), r(150, 8), r(150, 8), r(140, 10), r(0.7, 0.06), r(0.7, 0.06), r(0.7, 0.06), r(0.7, 0.06), r(0.66, 0.05), r(0.3, 0.05), r(0.3, 0.05), r(0.3, 0.05), r(0.02, 0.02), h]
  }
  if (label === 'THANK YOU') {
    return [r(150, 10), r(120, 10), r(120, 10), r(120, 10), r(120, 10), r(0.6, 0.05), r(0.55, 0.05), r(0.5, 0.05), r(0.45, 0.05), r(0.8, 0.06), r(0.2, 0.05), r(0.18, 0.05), r(0.16, 0.05), r(0.01, 0.02), h]
  }
  if (label === 'YES') {
    return [r(80, 8), r(80, 8), r(80, 8), r(80, 8), r(80, 8), r(0.4, 0.05), r(0.4, 0.05), r(0.4, 0.05), r(0.4, 0.05), r(0.4, 0.05), r(0.1, 0.04), r(0.1, 0.04), r(0.1, 0.04), r(0.0, 0.02), h]
  }
  if (label === 'NO') {
    return [r(90, 8), r(90, 8), r(70, 8), r(70, 8), r(70, 8), r(0.5, 0.06), r(0.5, 0.06), r(0.3, 0.05), r(0.3, 0.05), r(0.3, 0.05), r(0.15, 0.04), r(0.12, 0.04), r(0.1, 0.04), r(0.0, 0.02), h]
  }
  if (label === 'Open Palm') {
    return [r(175, 5), r(175, 5), r(175, 5), r(175, 5), r(175, 5), r(0.9, 0.08), r(0.95, 0.08), r(1.0, 0.08), r(1.05, 0.08), r(0.85, 0.08), r(0.35, 0.06), r(0.35, 0.06), r(0.35, 0.06), r(0.02, 0.02), h]
  }
  if (label === 'Fist') {
    return [r(60, 8), r(60, 8), r(60, 8), r(60, 8), r(60, 8), r(0.2, 0.05), r(0.22, 0.05), r(0.24, 0.05), r(0.26, 0.05), r(0.25, 0.05), r(0.05, 0.03), r(0.04, 0.03), r(0.03, 0.03), r(-0.02, 0.02), h]
  }
  if (label === 'Peace') {
    return [r(80, 10), r(170, 6), r(170, 6), r(70, 10), r(65, 10), r(0.9, 0.08), r(0.95, 0.08), r(0.35, 0.06), r(0.3, 0.06), r(0.4, 0.06), r(0.38, 0.06), r(0.15, 0.05), r(0.12, 0.05), r(0.01, 0.02), h]
  }
  if (label === 'Pointing') {
    return [r(80, 10), r(170, 6), r(70, 10), r(65, 10), r(60, 10), r(1.0, 0.08), r(0.35, 0.06), r(0.3, 0.06), r(0.25, 0.06), r(0.4, 0.06), r(0.1, 0.05), r(0.08, 0.04), r(0.06, 0.04), r(0.01, 0.02), h]
  }
  if (label === 'Rock') {
    return [r(80, 10), r(165, 8), r(70, 10), r(65, 10), r(160, 8), r(0.95, 0.08), r(0.35, 0.06), r(0.3, 0.06), r(0.95, 0.08), r(0.42, 0.06), r(0.11, 0.05), r(0.26, 0.05), r(0.38, 0.05), r(0.01, 0.02), h]
  }
  if (label === 'OK') {
    return [r(160, 8), r(70, 10), r(170, 6), r(170, 6), r(170, 6), r(0.5, 0.06), r(0.9, 0.08), r(0.95, 0.08), r(1.0, 0.08), r(0.55, 0.06), r(0.20, 0.05), r(0.25, 0.05), r(0.30, 0.05), r(0.02, 0.02), h]
  }
  if (label === 'Thumbs Up') {
    return [r(170, 6), r(70, 10), r(70, 10), r(70, 10), r(70, 10), r(0.45, 0.06), r(0.3, 0.06), r(0.28, 0.06), r(0.26, 0.06), r(0.9, 0.08), r(0.06, 0.03), r(0.05, 0.03), r(0.04, 0.03), r(0.01, 0.02), h]
  }
  if (label === 'Thumbs Down') {
    return [r(60, 8), r(70, 10), r(70, 10), r(70, 10), r(70, 10), r(0.25, 0.05), r(0.3, 0.06), r(0.28, 0.06), r(0.26, 0.06), r(0.4, 0.06), r(0.06, 0.03), r(0.05, 0.03), r(0.04, 0.03), r(-0.02, 0.02), h]
  }
  return [r(80, 10), r(80, 10), r(80, 10), r(80, 10), r(80, 10), r(0.5, 0.1), r(0.5, 0.1), r(0.5, 0.1), r(0.5, 0.1), r(0.5, 0.1), r(0.2, 0.06), r(0.2, 0.06), r(0.2, 0.06), r(0.0, 0.02), h]
}

export function seedDemoDataset(n = 36) {
  const labels = dataset.labels
  inputSize = 15
  for (const l of labels) {
    const arr: number[][] = []
    for (let i = 0; i < n; i++) {
      const h = Math.random() > 0.5 ? 1 : 0
      arr.push(proto(l, h))
    }
    dataset.samples[l] = arr
  }
  return true
}

export async function trainDemo() {
  const res = await train()
  return res
}

export function seedDemoSequenceDataset(n = 12, window = 16) {
  const labels = datasetSeq.labels
  inputSize = 15
  for (const l of labels) {
    const seqs: number[][][] = []
    for (let i = 0; i < n; i++) {
      const h = Math.random() > 0.5 ? 1 : 0
      const base = proto(l, h)
      const seq: number[][] = []
      for (let t = 0; t < window; t++) {
        const drift = (t - window / 2) / window
        const frame = base.map((v, idx) => {
          const noise = (Math.random() - 0.5) * 0.02
          const vary = idx < 5 ? drift * 0.05 : idx < 10 ? drift * 0.02 : drift * 0.01
          return v + noise + vary
        })
        seq.push(frame)
      }
      seqs.push(seq)
    }
    datasetSeq.samples[l] = seqs
  }
  return true
}

export async function trainDemoSequence() {
  const res = await trainSequence()
  return res
}
