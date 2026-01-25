import { spawn } from 'node:child_process'
import path from 'node:path'
import process from 'node:process'
import fs from 'node:fs/promises'

function run(cmd, args = [], cwd = process.cwd()) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd, stdio: 'inherit', shell: false })
    p.on('close', code => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(' ')} exited ${code}`))))
  })
}

function bin(name) {
  return process.platform === 'win32' ? `${name}.cmd` : name
}

async function zipApp() {
  const appPath = path.join('ios', 'App', 'App', 'build', 'Release-iphoneos', 'App.app')
  try {
    await fs.access(appPath)
    const zipName = 'App.app.zip'
    await run(bin('zip'), ['-r', zipName, path.basename(appPath)], path.dirname(appPath))
    console.log(`Zipped: ${path.join(path.dirname(appPath), zipName)}`)
  } catch {}
}

async function main() {
  if (process.platform !== 'darwin') {
    console.error('iOS build must run on macOS')
    process.exit(1)
  }
  await run(bin('node'), [path.join('scripts', 'fetch-vendor.mjs')])
  await run(bin('npm'), ['run', 'build'])
  await run(bin('npx'), ['cap', 'copy', 'ios'])
  await run(bin('npx'), ['cap', 'sync', 'ios'])
  const workspace = path.join('ios', 'App', 'App', 'App.xcworkspace')
  const scheme = 'App'
  await run('xcodebuild', ['-workspace', workspace, '-scheme', scheme, '-sdk', 'iphoneos', '-configuration', 'Release', 'build', 'CODE_SIGNING_ALLOWED=NO'])
  await zipApp()
}

main().catch(err => {
  console.error(err.message || err)
  process.exit(1)
})
