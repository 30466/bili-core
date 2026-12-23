import { chromium } from 'playwright'
import { launchChromium } from '../dist/browser-runtime.js'

console.log('配套 Chromium', chromium.executablePath())
for (const headless of [false, true]) {
  const browser = await launchChromium(headless)
  try {
    const page = await browser.newPage()
    await page.setContent('<h1>Browser OK</h1>')
    console.log(headless ? '无头模式' : '可见窗口', browser.version(), await page.textContent('h1'))
    if (!headless) await page.waitForTimeout(2000)
  } finally {
    await browser.close()
  }
}
