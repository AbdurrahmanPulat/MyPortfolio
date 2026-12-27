import { test as base, expect } from '@playwright/test'

// Every test fails if the page logs an error, whatever else it checks.
const test = base.extend({
  scene: async ({ page }, use) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.goto('/?test=light')
    await page.waitForSelector('html[data-ready]')
    await use({
      goTo: async (stop) => {
        await page.locator(`[data-stop="${stop}"]`).evaluate((s) => scrollTo(0, s.offsetTop + innerHeight * 0.1))
        await expect.poll(() => page.evaluate(() => { window.__scene.settle(); return window.__scene.at() })).toBe(stop)
      },
      fault: () => page.evaluate(() => window.__scene.fault()),
    })
    expect(errors).toEqual([])
  },
})
const box = (page, s) => page.locator(s).first().evaluate((e) => { const { top, bottom, left, right } = e.getBoundingClientRect(); return { top, bottom, left, right } })

test('the first screen says who, what, and how to get in touch', async ({ page, scene }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Abdurrahman Polat')
  for (const s of ['h1', '.role', '.lead', '.hero .links']) await expect(page.locator(s)).toBeInViewport({ ratio: 0.99 })
  await expect(page.locator('.lead')).toContainText('Close to four years')
})

test('profile links go to the right person, at the top and at the end', async ({ page, scene }) => {
  for (const [name, href] of [['LinkedIn', 'https://www.linkedin.com/in/abdurrahman-polat-519845203/'], ['GitHub', 'https://github.com/AbdurrahmanPulat']]) {
    const links = page.getByRole('link', { name })
    await expect(links).toHaveCount(2)
    for (const l of await links.all()) await expect(l).toHaveAttribute('href', href)
  }
  const tried = page.getByRole('link', { name: 'See the shop, the tests and every answer' })
  await expect(tried).toHaveAttribute('href', 'https://github.com/AbdurrahmanPulat/what-the-tests-missed')
})

test('the 3D scene keeps up with the text', async ({ scene }) => {
  for (let stop = 1; stop < 8; stop++) await scene.goTo(stop)
})

test('the faulty record is red until the end, where every layer agrees', async ({ scene }) => {
  await scene.goTo(3)
  await expect.poll(scene.fault).toBeGreaterThan(0.95)
  await scene.goTo(7)
  await expect.poll(scene.fault).toBeLessThan(0.05)
})

test('Turkish leaves no English sentence behind, and switching back restores it', async ({ page, scene }) => {
  const texts = () => page.locator('[data-t]').allTextContents()
  const en = await texts()
  await page.getByRole('button', { name: 'Türkçe' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
  const same = (await texts()).filter((s, i) => s === en[i])
  expect(same).toEqual(['2022', 'Web']) // the same in both languages
  await page.getByRole('button', { name: 'English' }).click()
  expect(await texts()).toEqual(en)
})

test.describe('a visitor with a Turkish browser', () => {
  test.use({ locale: 'tr-TR' })
  test('gets Turkish, can switch, and keeps the choice', async ({ page, scene }) => {
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
    await expect(page.locator('.role')).toHaveText('QA Otomasyon Mühendisi')
    await page.getByRole('button', { name: 'English' }).click()
    await page.goto('/?test=light')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await page.goto('/?test=light&lang=tr') // a shared link wins
    await expect(page.locator('.role')).toHaveText('QA Otomasyon Mühendisi')
  })
})

test('the test runs through the layers, finds the fault, and can be run again', async ({ page, scene }) => {
  const run = page.locator('#run')
  await expect(run).toHaveAttribute('data-step', '3', { timeout: 20_000 })
  await expect(run.getByRole('listitem')).toHaveText(['Screen received', 'Service received', 'Data waiting'])
  await page.getByRole('button', { name: 'Run the test again' }).click()
  await expect(run).not.toHaveAttribute('data-step', '3')
  await expect(run).toHaveAttribute('data-step', '3', { timeout: 20_000 })
})

test('numbers match in both languages', async ({ page, scene }) => {
  const numbers = async () => (await page.locator('main').innerText()).match(/\d+/g).filter((n) => n.length > 1).sort()
  const en = new Set(await numbers())
  await page.getByRole('button', { name: 'Türkçe' }).click()
  expect(new Set(await numbers())).toEqual(en)
})

test('nothing scrolls sideways and the text never runs under the phone', async ({ page, scene }) => {
  for (const [width, height] of [[320, 640], [375, 667], [390, 844], [768, 900], [768, 1024], [820, 1180], [1024, 768], [1366, 650], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height })
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}px`).toBeLessThanOrEqual(0)
    const touching = await page.evaluate(async () => {
      window.__scene.settle()
      await new Promise((r) => setTimeout(r, 300))
      const names = ['.role', '.lead', '.hero .links', '#run'], range = document.createRange()
      const all = names.map((n) => { range.selectNodeContents(document.querySelector(n)); return [n, range.getBoundingClientRect()] })
      all.push(['phone', window.__scene.phone()])
      const meet = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
      return all.flatMap(([n, a], i) => all.slice(i + 1).filter(([, b]) => meet(a, b)).map(([m]) => `${n} and ${m}`))
    })
    expect.soft(touching, `${width} x ${height}`).toEqual([])
  }
})

test('on a phone the closing words and buttons stay clear of the phone', async ({ page, scene }) => {
  for (const lang of ['English', 'Türkçe']) for (const [width, height] of [[360, 640], [360, 780], [390, 844], [430, 932]]) {
    await page.setViewportSize({ width, height })
    await page.getByRole('button', { name: lang }).click()
    for (const up of [0, 120, 240]) {
      const seen = await page.evaluate(async (up) => {
        scrollTo(0, document.documentElement.scrollHeight - innerHeight - up)
        await new Promise((r) => setTimeout(r, 100))
        window.__scene.settle()
        await new Promise((r) => setTimeout(r, 300))
        const phone = window.__scene.phone(), range = document.createRange()
        const meet = ['.end h2', '.end h2 + p', '.end .links'].filter((n) => { range.selectNodeContents(document.querySelector(n)); const a = range.getBoundingClientRect(); return a.left < phone.right && phone.left < a.right && a.top < phone.bottom && phone.top < a.bottom })
        return { meet, phoneShows: innerHeight - phone.top }
      }, up)
      expect.soft(seen.meet, `${lang} ${width} x ${height}, ${up}px above the end`).toEqual([])
      if (!up) expect.soft(seen.phoneShows, `${lang} ${width} x ${height}`).toBeGreaterThan(height * .2)
    }
  }
})

// Coming back from LinkedIn, a browser can hand the first frame a time earlier than the last one it saw.
test('a frame that arrives with an earlier time does not stop the scene', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__back = 0; window.requestAnimationFrame = (f) => raf((t) => f(t - window.__back)) })
  await page.goto('/?test=light')
  await page.waitForSelector('html[data-ready]')
  await page.evaluate(async () => { scrollTo(0, document.documentElement.scrollHeight); await new Promise((r) => setTimeout(r, 1500)); window.__back = 10000; await new Promise((r) => setTimeout(r, 1500)) })
  expect(errors).toEqual([])
})

// The phone opens and sways on this clock. Nothing else notices when it stands still.
test('the clock behind the opening keeps running', async ({ page, scene }) => {
  await expect.poll(() => page.evaluate(() => window.__scene.clock())).toBeGreaterThan(2.35)
})

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })
  test('the scene changes without travelling', async ({ page, scene }) => {
    await page.locator('[data-stop="3"]').evaluate((s) => scrollTo(0, s.offsetTop + innerHeight * 0.1))
    await expect.poll(() => page.evaluate(() => window.__scene.at())).toBe(3)
  })
})

base('without WebGL the page is still a complete CV', async ({ page }) => {
  await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return kind.startsWith('webgl') ? null : real.call(this, kind, ...a) } })
  await page.goto('/')
  for (const name of ['Tarım Kredi Teknoloji', 'Hiwell', 'Marti Technologies', 'Orion Innovation']) await expect(page.getByRole('heading', { name })).toBeVisible()
  await page.getByRole('button', { name: 'Türkçe' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
})
