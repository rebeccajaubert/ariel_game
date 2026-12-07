import { createHash, randomUUID } from 'node:crypto'
import { access, mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import type { Plugin } from 'vite'

const originals = fileURLToPath(new URL('../visuals/', import.meta.url))
const generated = fileURLToPath(new URL('../generated-art/', import.meta.url))
const maxSide = 1800
const quality = 88
const excludedFolders = ['private', 'references']

function sourceName(file: string) {
  const name = relative(originals, file)
  const folders = name.split(sep)
  if (isAbsolute(name) || folders.some(folder => folder === '..' || excludedFolders.includes(folder))) return
  if (name.endsWith('.webp')) return name
  if (/\.jpe?g$/i.test(name)) return name + '.webp'
}

async function optimize(file: string, name: string) {
  const input = await readFile(file)
  const fingerprint = createHash('sha256')
    .update(`webp:${sharp.versions.webp}:${maxSide}:${quality}:full-resolution-decode:`)
    .update(input)
    .digest('hex')
  const output = join(generated, name)
  const stamp = output + '.sha256'
  if (await readFile(stamp, 'utf8').catch(() => '') === fingerprint) {
    if (await access(output).then(() => true, () => false)) return false
  }

  const data = await sharp(input)
    .autoOrient()
    .resize({
      width: maxSide,
      height: maxSide,
      fit: 'inside',
      withoutEnlargement: true,
      // Keep the resize consistent with the previous PNG sources.
      fastShrinkOnLoad: false,
    })
    .webp({ quality })
    .toBuffer()
  await mkdir(dirname(output), { recursive: true })
  const temporary = output + '.' + randomUUID()
  await writeFile(temporary, data)
  await rename(temporary, output)
  await writeFile(stamp, fingerprint)
  return true
}

async function prepareDirectory(directory: string): Promise<void> {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) {
      if (!excludedFolders.includes(entry.name)) await prepareDirectory(path)
    } else if (entry.isFile()) {
      const name = sourceName(path)
      if (name) await optimize(path, name)
    }
  }
}

export function webpArt(): Plugin {
  return {
    name: 'webp-art',
    async buildStart() {
      await prepareDirectory(originals)
    },
    configureServer(server) {
      let pending = Promise.resolve()
      const update = (file: string) => {
        const name = sourceName(file)
        if (!name) return
        pending = pending.then(async () => {
          if (await optimize(file, name)) server.ws.send({ type: 'full-reload' })
        }).catch(error => {
          server.config.logger.error(String(error))
        })
      }
      server.watcher.on('add', update)
      server.watcher.on('change', update)
    },
  }
}
