import { accessSync, constants, readdirSync, realpathSync, statSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

/** Respect the cache selected by Playwright, including PLAYWRIGHT_BROWSERS_PATH. */
export function chromiumCandidates(expected: string): string[] {
  let revision = path.dirname(expected)
  while (!/^chromium-\d+$/.test(path.basename(revision))) {
    const parent = path.dirname(revision)
    if (parent === revision) return []
    revision = parent
  }
  const legacy = process.platform === 'darwin' ? 'chrome-mac/Chromium.app/Contents/MacOS/Chromium'
    : process.platform === 'win32' ? 'chrome-win/chrome.exe' : 'chrome-linux/chrome'
  const suffixes = new Set([path.relative(revision, expected), legacy])
  const root = path.dirname(revision)
  const preferred = path.basename(revision)
  const score = (name: string) => name === preferred ? Infinity : Number(name.slice(9))
  const result = new Set<string>()
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) return []
  const folders = readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && /^chromium-\d+$/.test(entry.name))
    .sort((a, b) => score(b.name) - score(a.name))
  for (const entry of folders) {
    const folder = realpathSync(path.join(root, entry.name))
    for (const suffix of suffixes) {
      try {
        const file = realpathSync(path.join(folder, suffix))
        if (!file.startsWith(folder + path.sep) || !statSync(file).isFile()) continue
        accessSync(file, constants.X_OK)
        result.add(file)
      } catch { /* Missing or incomplete cache entry. */ }
    }
  }
  return [...result]
}

export async function launchChromium(headless: boolean) {
  const paths = chromiumCandidates(chromium.executablePath())
  if (!paths.length) throw new Error('未找到 Chromium，请运行 npx playwright install chromium')
  for (const executablePath of paths) {
    try {
      const browser = await chromium.launch({ executablePath, headless })
      console.error('已启动 Chromium', executablePath)
      return browser
    } catch (error) {
      console.error('Chromium 启动失败', executablePath)
      if (executablePath === paths.at(-1)) throw error
    }
  }
  throw new Error('Chromium 启动失败')
}
