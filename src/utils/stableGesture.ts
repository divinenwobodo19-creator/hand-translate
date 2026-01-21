export class StableGesture {
  private last: { g: string | null; t: number; c: number } = { g: null, t: 0, c: 0 }
  private stable: { g: string | null; c: number } = { g: null, c: 0 }
  constructor(private holdMs: number) {}
  next(gesture: string | null, confidence: number, now: number) {
    if (gesture !== this.last.g) {
      this.last = { g: gesture, t: now, c: confidence }
      return null
    }
    if (now - this.last.t >= this.holdMs) {
      if (this.stable.g !== gesture) {
        this.stable = { g: gesture, c: confidence }
        return this.stable
      }
    }
    return null
  }
}
