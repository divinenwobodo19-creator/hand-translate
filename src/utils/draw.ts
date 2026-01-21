import { Landmark } from '../types'

const connections: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [0, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [0, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
]

export function clearCanvas(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h)
}

export function drawLandmarks(
  ctx: CanvasRenderingContext2D,
  landmarks: Landmark[],
  color: string,
) {
  ctx.fillStyle = color
  for (const p of landmarks) {
    ctx.beginPath()
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function drawLandmarksSquares(
  ctx: CanvasRenderingContext2D,
  landmarks: Landmark[],
  color: string,
) {
  ctx.fillStyle = color
  for (const p of landmarks) {
    ctx.fillRect(p.x - 4, p.y - 4, 8, 8)
  }
}

export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: Landmark[],
  color: string,
) {
  ctx.strokeStyle = color
  ctx.lineWidth = 3
  for (const [a, b] of connections) {
    const p1 = landmarks[a]
    const p2 = landmarks[b]
    ctx.beginPath()
    ctx.moveTo(p1.x, p1.y)
    ctx.lineTo(p2.x, p2.y)
    ctx.stroke()
  }
}

export function drawHalo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
) {
  const prevAlpha = ctx.globalAlpha
  ctx.globalAlpha = 0.25
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = prevAlpha
}
