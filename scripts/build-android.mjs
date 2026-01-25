import { spawn } from 'node:child_process'
import path from 'node:path'
import process from 'node:process'

function run(cmd, args = [], cwd = process.cwd()) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd, stdio: 'inherit', shell: false })
    p.on('close', code => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(' ')} exited ${code}`))))
  })
}

function bin(name) {
  return process.platform === 'win32' ? `${name}.cmd` : name
}

async function main() {
  const mode = (process.argv[2] || 'debug').toLowerCase()
  const gradleTask = mode === 'release' ? 'assembleRelease' : 'assembleDebug'
  await run(bin('node'), [path.join('scripts', 'fetch-vendor.mjs')])
  await run(bin('npm'), ['run', 'build'])
  await run(bin('npx'), ['cap', 'copy', 'android'])
  await run(bin('npx'), ['cap', 'sync', 'android'])
  const gradlew = process.platform === 'win32' ? 'gradlew.bat' : 'gradlew'
  await run(path.join('android', gradlew), [gradleTask], path.join(process.cwd(), 'android'))
  const outApk = mode === 'release'
    ? path.join('android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release-unsigned.apk')
    : path.join('android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')
  console.log(`APK: ${outApk}`)
}

main().catch(err => {
  console.error(err.message || err)
  process.exit(1)
})
