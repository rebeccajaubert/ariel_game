import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { webpArt } from './scripts/webp-art.ts'

const worker = readFileSync(new URL('./src/service-worker.js', import.meta.url), 'utf8')
const releaseSha = process.env.ARIEL_RELEASE_SHA
if (releaseSha && !/^[0-9a-f]{40}$/.test(releaseSha)) throw new Error('Invalid ARIEL_RELEASE_SHA')

const publicFiles = ['manifest.webmanifest', 'my-escape-game-icon-180.png', 'icon-192.png', 'icon-512.png']

export default defineConfig({
  base: '/gift-escape-game/',
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: ['index.html', 'dorm-room.html'],
    },
  },
  plugins: [webpArt(), {
    name: 'release-label',
    transformIndexHtml(html) {
      return html.replace('__ARIEL_RELEASE_LABEL__', releaseSha ? `Version ${releaseSha.slice(0, 8)}` : 'Aperçu local')
    },
  }, {
    name: 'offline-shell',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const files = [...Object.keys(bundle).sort(), ...publicFiles]
      const hash = createHash('sha256').update(worker)
      for (const file of files) {
        const output = bundle[file]
        const content = output
          ? output.type === 'chunk' ? output.code : output.source
          : readFileSync(new URL(`./public/${file}`, import.meta.url))
        hash.update(file).update('\0').update(content).update('\0')
      }

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const build = ${JSON.stringify(hash.digest('hex'))};\n`
          + `const files = ${JSON.stringify(files)};\n` + worker,
      })
    },
  }],
})
