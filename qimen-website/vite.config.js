import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

function computeEngineHash() {
  const hash = crypto.createHash('sha256')
  const dirs = [
    path.join(rootDir, 'public', 'qimen_engine'),
    path.join(rootDir, 'public', 'qimen_api'),
  ]
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue
    for (const name of fs.readdirSync(dir).sort()) {
      const fullPath = path.join(dir, name)
      if (fs.statSync(fullPath).isFile()) {
        hash.update(name)
        hash.update(fs.readFileSync(fullPath))
      }
    }
  }
  return hash.digest('hex').slice(0, 12)
}

function stampServiceWorkerEngineHash() {
  return {
    name: 'stamp-sw-engine-hash',
    closeBundle() {
      const swDistPath = path.join(rootDir, 'dist', 'sw.js')
      if (!fs.existsSync(swDistPath)) return
      const content = fs.readFileSync(swDistPath, 'utf8')
      const stamped = content.replaceAll('__ENGINE_HASH__', computeEngineHash())
      fs.writeFileSync(swDistPath, stamped, 'utf8')
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), tailwindcss(), stampServiceWorkerEngineHash()],
})

