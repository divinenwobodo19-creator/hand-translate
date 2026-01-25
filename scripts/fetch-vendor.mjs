import fs from 'node:fs/promises'
import path from 'node:path'
import https from 'node:https'

const HANDS_VERSION = '0.4.1675469240'
const TF_VERSION = '4.16.0'
const ROOT = 'public/vendor'

function download(url, dest) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return download(res.headers.location, dest).then(resolve).catch(reject)
      }
      if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode}: ${url}`))
      const chunks = []
      res.on('data', d => chunks.push(d))
      res.on('end', async () => {
        const buf = Buffer.concat(chunks)
        await fs.mkdir(path.dirname(dest), { recursive: true })
        await fs.writeFile(dest, buf)
        resolve()
      })
    }).on('error', reject)
  })
}

async function main() {
  // TensorFlow.js
  const tfUrl = `https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@${TF_VERSION}/dist/tf.min.js`
  const tfDest = path.join(ROOT, 'tf.min.js')
  await download(tfUrl, tfDest)
  console.log('Downloaded:', tfDest)

  // Mediapipe Hands JS and core asset
  const base = `https://cdn.jsdelivr.net/npm/@mediapipe/hands@${HANDS_VERSION}`
  await download(`${base}/hands.js`, path.join(ROOT, 'mediapipe', 'hands.js'))
  console.log('Downloaded:', path.join(ROOT, 'mediapipe', 'hands.js'))
  // Core assets required by Hands (data file name used by hands.js)
  await download(`${base}/hands_solution_packed_assets.data`, path.join(ROOT, 'mediapipe', 'hands_solution_packed_assets.data'))
  console.log('Downloaded:', path.join(ROOT, 'mediapipe', 'hands_solution_packed_assets.data'))
}

main().catch(err => {
  console.error('Vendor fetch failed:', err)
  process.exit(1)
})
