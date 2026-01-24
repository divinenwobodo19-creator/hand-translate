export type GestureName =
  | 'Thumbs Up'
  | 'Thumbs Down'
  | 'Peace'
  | 'OK'
  | 'Open Palm'
  | 'Fist'
  | 'Pointing'
  | 'Rock'

export type SignLabel =
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'G'
  | 'H'
  | 'I'
  | 'J'
  | 'K'
  | 'L'
  | 'M'
  | 'N'
  | 'O'
  | 'P'
  | 'Q'
  | 'R'
  | 'S'
  | 'T'
  | 'U'
  | 'V'
  | 'W'
  | 'X'
  | 'Y'
  | 'Z'
  | 'HELLO'
  | 'PLEASE'
  | 'THANK YOU'
  | 'YES'
  | 'NO'

export type Label = GestureName | SignLabel

export type GestureHistoryItem = {
  gesture: string
  timestamp: number
  confidence: number
}

export type Settings = {
  threshold: number
  frameSkip: number
  showLandmarks: boolean
  showSkeleton: boolean
  mirror: boolean
  language: 'en'
  voiceOn: boolean
  useTrainedModel: boolean
  recognitionMode: 'gestures' | 'signs'
  seqWindow: number
  cameraFacing: 'user' | 'environment'
  demoMode?: boolean
}

export type AppState = {
  cameraActive: boolean
  currentGesture: string | null
  gestureConfidence: number
  gestureHistory: GestureHistoryItem[]
  handsDetected: number
  isProcessing: boolean
  settings: Settings
  error: string | null
  loadingCamera: boolean
  modelReady: boolean
  trainingStatus: string | null
  datasetStats: Record<string, { frame: number; seq: number }>
  showLanding?: boolean
  showOnboarding?: boolean
  ambientLight?: number
  spelledText?: string
  useSpelling?: boolean
  fps?: number
}

export type Landmark = { x: number; y: number; z: number }

export type HandResult = {
  landmarks: Landmark[]
  handedness: 'Left' | 'Right'
  handednessScore: number
}
