import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { realpathSync } from 'node:fs'
import { chromiumCandidates } from '../dist/browser-runtime.js'

test('use matching build first and skip shell-only or incomplete caches', t => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'bili-browser-')))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  function binary(name) {
    const root = join(dir, name, 'bin')
    mkdirSync(root, { recursive: true })
    const file = join(root, 'browser')
    writeFileSync(file, '', { mode: 0o755 })
    return file
  }
  const expected = join(dir, 'chromium-100', 'bin', 'browser')
  binary('chromium_headless_shell-104')
  binary('chromium-preview')
  mkdirSync(join(dir, 'chromium-103'))
  assert.deepEqual(chromiumCandidates(expected), [])
  const old = binary('chromium-99')
  const next = binary('chromium-101')
  assert.deepEqual(chromiumCandidates(expected), [next, old])
  binary('chromium-100')
  assert.deepEqual(chromiumCandidates(expected), [expected, next, old])
})
