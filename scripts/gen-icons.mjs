import fs from 'node:fs/promises'
import sharp from 'sharp'

const svg = await fs.readFile('public/icons/icon.svg')
await sharp(svg).resize(192, 192, { fit: 'contain', background: { r: 11, g: 18, b: 32, alpha: 1 } }).png().toFile('public/icons/icon-192.png')
await sharp(svg).resize(512, 512, { fit: 'contain', background: { r: 11, g: 18, b: 32, alpha: 1 } }).png().toFile('public/icons/icon-512.png')
console.log('Generated icons: icon-192.png, icon-512.png')
