import { spawn } from 'node:child_process'

const serverUrl = 'http://127.0.0.1:5173'
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'

async function isServerReady() {
  try {
    const response = await fetch(serverUrl, { method: 'HEAD' })
    return response.ok
  } catch {
    return false
  }
}

async function waitForServer(timeoutMs = 30000) {
  const startedAt = Date.now()
  while (Date.now() - startedAt < timeoutMs) {
    if (await isServerReady()) return
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(`Vite dev server did not start at ${serverUrl}`)
}

let viteProcess = null

if (!(await isServerReady())) {
  viteProcess = spawn(npmCommand, ['run', 'dev', '--', '--host', '127.0.0.1', '--port', '5173', '--strictPort'], {
    stdio: 'inherit',
    shell: false,
  })

  viteProcess.on('exit', (code) => {
    if (code !== 0) {
      process.exit(code ?? 1)
    }
  })

  await waitForServer()
}

const electronProcess = spawn('electron', ['.'], {
  stdio: 'inherit',
  shell: true,
  env: {
    ...process.env,
    VITE_DEV_SERVER_URL: serverUrl,
  },
})

electronProcess.on('exit', (code) => {
  if (viteProcess) {
    viteProcess.kill()
  }
  process.exit(code ?? 0)
})
