import * as T from 'three'
import TR from './tr.js'

const $ = (id) => document.getElementById(id)
const TEST = new URLSearchParams(location.search).get('test'), LIGHT = TEST === 'light' // light: for machines that draw without a graphics card
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------- language ---------- */
const nodes = [...document.querySelectorAll('[data-t]')], EN = Object.fromEntries(nodes.map((e) => [e.dataset.t, e.innerHTML]))
const langs = [...document.querySelectorAll('.lang button')]
let lang = 'en'; const redraw = [], t = (en, tr) => lang === 'tr' ? tr : en
function setLang(l) {
  lang = l; document.documentElement.lang = l
  for (const e of nodes) e.innerHTML = (l === 'tr' ? TR : EN)[e.dataset.t]
  document.title = l === 'tr' ? 'Abdurrahman Polat, QA Otomasyon Mühendisi' : 'Abdurrahman Polat, QA Automation Engineer'
  for (const b of langs) b.setAttribute('aria-pressed', b.lang === l)
  fonts().then(() => { for (const f of redraw) f() })
}
// the 3D screens are drawn on canvas, so every letter they need has to be loaded before drawing
const fonts = () => Promise.race([Promise.all(['640 60px Mona', '500 30px Mono'].map((f) => document.fonts.load(f, lang === 'tr' ? 'aşığİ' : 'a'))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {})
// on a slow connection the fonts may come after the first drawing
document.fonts.addEventListener('loadingdone', () => { for (const f of redraw) f() })
// ?lang=tr in the address wins, then the last choice, then the language of the browser
const query = new URLSearchParams(location.search), saved = (() => { try { return localStorage.lang } catch { return null } })()
for (const b of langs) b.onclick = () => { setLang(b.lang); query.set('lang', b.lang); history.replaceState(null, '', `?${query}`); try { localStorage.lang = b.lang } catch {} }
const wanted = query.get('lang') ?? saved ?? navigator.language.slice(0, 2)
if (wanted === 'tr') setLang('tr')

let renderer
try { renderer = new T.WebGLRenderer({ canvas: $('scene'), antialias: true, alpha: true, powerPreference: 'high-performance' }) } catch { $('scene').hidden = true }
if (renderer) {
  await fonts()
  start()
}

function start() {
renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1
renderer.shadowMap.enabled = !LIGHT; renderer.shadowMap.type = T.VSMShadowMap
const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 1, 80)

/* ---------- studio: soft boxes in a grey room, seen only as reflections ---------- */
{ const room = new T.Scene(), panel = (w, h, x, y, z, v, tint = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m) }
  room.add(new T.Mesh(new T.SphereGeometry(30, 32, 16), new T.MeshBasicMaterial({ color: 0x8c8a82, side: T.BackSide })))
  panel(5, 16, -14, 3, 8, 8, 0xfff6e6); panel(2, 18, 13, 2, 7, 9, 0xfff3e2); panel(16, 5, 0, 15, 3, 5); panel(3, 14, 6, 0, -14, 6); panel(22, 9, 0, -13, 4, .25)
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, .015).texture; scene.environmentIntensity = .85 }
const key = new T.DirectionalLight(0xfff0da, 1.7); key.position.set(-7, 9, 13); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 9; key.shadow.blurSamples = 16; key.shadow.bias = -.0006; key.shadow.intensity = .5
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 4, far: 32 }); scene.add(key, key.target)

/* ---------- shapes ---------- */
const W = 3, H = 6.36, R = .52
const rr = (w, h, r, C = T.Shape) => { const s = new C(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s }
const slab = (shape, d, bevel) => { const g = new T.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 28 }); g.translate(0, 0, -(d - bevel * 2) / 2); return g }
const face = (w, h, r) => { const g = new T.ShapeGeometry(rr(w, h, r), 28), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g }
const add = (to, g, m, x = 0, y = 0, z = 0) => { const a = new T.Mesh(g, m); a.position.set(x, y, z); a.castShadow = a.receiveShadow = true; to.add(a); return a }
const metal = (color, roughness = .3, o = {}) => new T.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...o })
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; redraw.push(() => { g.reset(); draw(g); x.needsUpdate = true }); x.redraw = redraw.at(-1); return x }
// brushed metal: long horizontal noise in the roughness
const brushed = tex(64, 1024, (c) => { let s = 7; for (let y = 0; y < 1024; y++) { s = s * 16807 % 2147483647; const v = 188 + s % 34; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, 64, 1) } }); brushed.colorSpace = T.NoColorSpace; brushed.wrapS = brushed.wrapT = T.RepeatWrapping

/* ---------- what is printed on each layer ---------- */
const PX = 330, FW = 2.82, FH = 6.18, tw = FW * PX | 0, th = FH * PX | 0
const text = (c, s, x, y, font, color, align = 'left', ls = '0px') => { c.font = font; c.fillStyle = color; c.textAlign = align; c.letterSpacing = ls; c.fillText(s, x, y) }
const box = (c, x, y, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
const chrome = (c, title) => {
  const g = c.createLinearGradient(0, 0, 0, th); g.addColorStop(0, '#eef3ec'); g.addColorStop(.42, '#ffffff'); c.fillStyle = g; c.fillRect(0, 0, tw, th)
  text(c, '9:41', 92, 100, '620 42px Mona', '#131c1b'); box(c, tw / 2 - 140, 44, 280, 80, 40, '#050707')
  for (let i = 0; i < 4; i++) box(c, tw - 214 + i * 15, 92 - i * 7, 10, 10 + i * 7, 3, '#131c1b'); c.strokeStyle = '#131c1b'; c.lineWidth = 4; c.beginPath(); c.roundRect(tw - 136, 70, 56, 30, 9); c.stroke(); box(c, tw - 130, 76, 38, 18, 5, '#131c1b')
  c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(84, 208); c.lineTo(62, 230); c.lineTo(84, 252); c.stroke(); text(c, title, tw / 2, 244, '620 42px Mona', '#131c1b', 'center'); box(c, tw / 2 - 160, th - 34, 320, 11, 6, '#131c1b') }
const tick = (c, x, y, r, color = '#0e5a4b') => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = r * .165; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - r * .43, y + r * .02); c.lineTo(x - r * .1, y + r * .35); c.lineTo(x + r * .46, y - r * .3); c.stroke() }
const ui = tex(tw, th, (c) => {
  chrome(c, t('Order 1048', 'Sipariş 1048')); tick(c, tw / 2, 472, 92)
  text(c, t('Order received', 'Sipariş alındı'), tw / 2, 672, '660 84px Mona', '#131c1b', 'center', '-2px'); text(c, t('We sent the details to your email', 'Ayrıntıları e-postana gönderdik'), tw / 2, 740, '450 38px Mona', '#5b6765', 'center')
  box(c, 54, 838, tw - 108, 420, 44, '#eef0ea')
  const item = (y, a, b, k) => { const q = c.createLinearGradient(90, y, 210, y + 120); q.addColorStop(0, k[0]); q.addColorStop(1, k[1]); box(c, 92, y, 130, 130, 28, q); text(c, a, 258, y + 56, '600 43px Mona', '#131c1b'); text(c, b, 258, y + 106, '450 35px Mona', '#5b6765') }
  item(882, t('Desk lamp', 'Masa lambası'), t('Graphite, 1 piece', 'Grafit, 1 adet'), ['#38423f', '#8d9995']); item(1062, t('Warm bulb', 'Sarı ışık ampul'), t('E27, 2 pieces', 'E27, 2 adet'), ['#d9b98a', '#f0dfc2'])
  const step = (x, on, s) => { c.fillStyle = on ? '#0e5a4b' : '#c9d2cf'; c.beginPath(); c.arc(x, 1376, 17, 0, 7); c.fill(); text(c, s, x, 1448, `${on ? 620 : 460} 35px Mona`, on ? '#131c1b' : '#5b6765', 'center') }
  c.fillStyle = '#c9d2cf'; c.fillRect(160, 1373, tw - 320, 6); step(160, 1, t('Received', 'Alındı')); step(tw / 2, 0, t('Packed', 'Paketlendi')); step(tw - 160, 0, t('On its way', 'Yolda'))
  box(c, 54, 1622, tw - 108, 142, 36, '#131c1b'); text(c, t('Track order', 'Siparişi takip et'), tw / 2, 1709, '600 46px Mona', '#f3f6f4', 'center'); text(c, t('Back to shop', 'Alışverişe dön'), tw / 2, 1862, '560 42px Mona', '#131c1b', 'center')
})
// the production check: the real numbers, on an example screen. One dot per scenario
let done = 40
const check = tex(tw, th, (c) => {
  chrome(c, t('Production check', 'Canlı kontrol'))
  text(c, '40', 62, 560, '620 300px Mona', '#131c1b', 'left', '-14px'); text(c, t('critical scenarios,', 'kritik senaryo,'), 72, 650, '560 50px Mona', '#131c1b'); text(c, t('three times a day', 'günde üç kez'), 72, 714, '560 50px Mona', '#131c1b')
  for (let i = 0; i < 40; i++) { const x = 100 + i % 8 * 97.7, y = 822 + (i / 8 | 0) * 92; if (i < done) tick(c, x, y, 33); else { c.strokeStyle = '#c9cec7'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 31, 0, 7); c.stroke() } }
  c.fillStyle = '#d3d6cf'; c.fillRect(72, 1318, tw - 144, 3); text(c, t('Before every release', 'Her yayından önce'), 72, 1410, '460 40px Mona', '#5b6765'); text(c, '100+', 66, 1568, '620 150px Mona', '#131c1b', 'left', '-6px'); text(c, t('scenarios', 'senaryo'), 440, 1564, '560 50px Mona', '#131c1b')
  box(c, 54, 1700, tw - 108, 142, 36, '#131c1b'); text(c, t('Open report', 'Raporu aç'), tw / 2, 1787, '600 46px Mona', '#f3f6f4', 'center')
})
// two lines per row, set to the right: that is the side you see when the layers stand behind each other
const pair = (c, y, a, b, ka, kb, line) => { text(c, a, tw - 72, y, '560 66px Mono', ka, 'right', '-2px'); text(c, b, tw - 72, y + 62, '500 42px Mono', kb, 'right', '-1px'); if (line) { c.fillStyle = line; c.fillRect(72, y + 100, tw - 144, 2) } }
const service = tex(tw, th, (c) => { const p = '#eef5f1', g = '#9fe0ca', l = '#ffffff24'
  text(c, t('Service', 'Servis'), tw - 72, 190, '620 104px Mona', p, 'right', '-3px')
  ;[['201', '/orders'], ['200', '/stock'], ['200', '/orders/1048']].forEach(([a, b], i) => pair(c, 390 + i * 210, a, b, g, p, l))
  text(c, t('Response', 'Cevap'), tw - 72, 1130, '600 60px Mona', p, 'right', '-1px'); pair(c, 1270, '1048', t('received', 'alındı'), p, g, l) })
const ROWS = ['1045', '1046', '1047', '1048', '1049', '1050', '1051'], BAD = 3, RY = (i) => 390 + i * 210
const data = tex(tw, th, (c) => { const k = '#1a2422'
  text(c, t('Data', 'Veri'), tw - 72, 190, '620 104px Mona', k, 'right', '-3px'); text(c, t('orders', 'siparişler'), 72, 190, '500 46px Mono', '#5d6967', 'left', '-1px')
  ROWS.forEach((a, i) => pair(c, RY(i), a, i % 4 ? t('received', 'alındı') : t('packed', 'paketli'), k, '#4b5754', '#1a242230')) })
const FTH = 206, fault = tex(tw, FTH, (c) => { box(c, 40, 2, tw - 80, FTH - 4, 22, '#c2331f'); pair(c, 88, '1048', t('waiting', 'bekliyor'), '#fff', '#fff') })
// inside of the body, drawn as a teardown photo would show it
const inside = tex(tw, th, (c) => { let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, grad = (x, y, w, h, a, b) => { const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, a); g.addColorStop(1, b); return g }
  c.fillStyle = grad(0, 0, tw, th, '#4a4e4c', '#2c302f'); c.fillRect(0, 0, tw, th)
  c.fillStyle = grad(520, 380, 360, 1300, '#17473c', '#0d2f28'); c.beginPath(); c.roundRect(560, 60, 316, 1560, 26); c.roundRect(60, 60, 816, 300, 26); c.fill()
  c.strokeStyle = '#3c7a69'; c.lineWidth = 2; for (let i = 0; i < 46; i++) { let x = 580 + r() * 270, y = 90 + r() * 1480; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y += 20 + r() * 90); c.lineTo(x += (r() - .5) * 60, y += 30); c.lineTo(x, y + r() * 70); c.stroke(); c.fillStyle = '#c9a25e'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill() }
  for (let i = 0; i < 150; i++) { const x = 572 + r() * 280, y = 84 + r() * 1510, w = 8 + r() * 16; c.fillStyle = ['#0c1211', '#b99a62', '#8b8f8c', '#26312e'][r() * 4 | 0]; c.fillRect(x, y, w, w * .55); c.fillStyle = '#d7d3c8'; c.fillRect(x - 3, y, 3, w * .55); c.fillRect(x + w, y, 3, w * .55) }
  for (const [x, y, w, h, l] of [[600, 420, 236, 210], [600, 660, 236, 300], [640, 990, 190, 130], [600, 1160, 236, 190], [600, 1390, 150, 150]]) { c.fillStyle = grad(x, y, w, h, '#a9aca6', '#6d726e'); c.beginPath(); c.roundRect(x, y, w, h, 10); c.fill(); c.strokeStyle = '#454a47'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#7e837f'; for (let a = x + 22; a < x + w - 14; a += 20) for (let b = y + 22; b < y + h - 14; b += 20) { c.beginPath(); c.arc(a, b, 2.6, 0, 7); c.fill() } }
  c.fillStyle = grad(60, 420, 460, 1240, '#23282a', '#0f1213'); c.beginPath(); c.roundRect(64, 420, 460, 1240, 22); c.fill(); c.strokeStyle = '#454b4c'; c.lineWidth = 3; c.stroke()
  c.fillStyle = '#2f3536'; c.beginPath(); c.roundRect(64, 1720, 816, 230, 26); c.fill(); for (let x = 110; x < 840; x += 24) for (let y = 1760; y < 1920; y += 24) { c.fillStyle = '#15191a'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill() }
  for (const [x, y] of [[92, 392], [540, 392], [850, 1660], [92, 1690], [850, 92]]) { c.fillStyle = grad(x - 14, y - 14, 28, 28, '#e2ded2', '#77786f'); c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); c.strokeStyle = '#3a3d39'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x + 7, y); c.moveTo(x, y - 7); c.lineTo(x, y + 7); c.stroke() } })

/* ---------- the wide panel: a web product under test, later a readable spec ---------- */
const pw = 1720, ph = 1120, mono = (c, s, x, y, k = '#1d2624', w = 480, z = 29) => text(c, s, x, y, `${w} ${z}px Mono`, k)
const bar = (c, s) => { c.fillStyle = '#f7f6f1'; c.fillRect(0, 0, pw, ph); c.fillStyle = '#e4e3db'; c.fillRect(0, 0, pw, 96); for (let i = 0; i < 3; i++) { c.fillStyle = '#b4b6ae'; c.beginPath(); c.arc(56 + i * 40, 48, 12, 0, 7); c.fill() } text(c, s, 200, 60, '520 32px Mona', '#4b5450') }
const web = tex(pw, ph, (c) => {
  bar(c, t('Records', 'Kayıtlar')); text(c, t('New record', 'Yeni kayıt'), 70, 210, '640 60px Mona', '#161c1a', 'left', '-1.5px')
  const f = (y, a, b) => { text(c, a, 70, y, '520 30px Mona', '#56605b'); c.fillStyle = '#fff'; c.strokeStyle = '#c4c6bd'; c.lineWidth = 3; c.beginPath(); c.roundRect(70, y + 22, 600, 88, 14); c.fill(); c.stroke(); text(c, b, 98, y + 78, '500 36px Mona', '#161c1a') }
  f(300, t('Name', 'Ad'), t('Quarterly review', 'Üç aylık değerlendirme')); f(476, t('Owner', 'Sorumlu'), t('Operations team', 'Operasyon ekibi')); f(652, t('Due', 'Son tarih'), t('12 March', '12 Mart'))
  box(c, 70, 836, 230, 96, 16, '#0e5a4b'); text(c, t('Save', 'Kaydet'), 185, 898, '620 38px Mona', '#fff', 'center'); tick(c, 356, 884, 26); text(c, t('Record saved', 'Kayıt kaydedildi'), 400, 897, '560 36px Mona', '#0e5a4b')
  c.fillStyle = '#17302a'; c.fillRect(760, 96, pw - 760, ph - 96); text(c, t('saves a new record', 'yeni kaydı kaydeder'), 820, 206, '600 44px Mona', '#eef3ec')
  const L = [["await page.goto('/records/new')"], [`await page.getByLabel('${t('Name', 'Ad')}')`, `  .fill('${t('Quarterly review', 'Üç aylık değerlendirme')}')`], [`await page.getByRole('button',`, `  { name: '${t('Save', 'Kaydet')}' }).click()`], ['await expect(page.getByText(', `  '${t('Record saved', 'Kayıt kaydedildi')}')).toBeVisible()`]]
  let y = 306; for (const g of L) { tick(c, 842, y - 11, 21, '#3f9a80'); for (const s of g) { mono(c, s, 890, y, '#dbe7e0'); y += 50 } y += 54 }
  text(c, t('1 passed', '1 test geçti'), 820, 1030, '600 42px Mona', '#8fd6bf') })
const spec = tex(pw, ph, (c) => {
  bar(c, 'order.spec'); mono(c, t('# Place an order', '# Sipariş ver'), 70, 220, '#161c1a', 640, 42); mono(c, t('## Order a desk lamp', '## Masa lambası sipariş et'), 70, 310, '#0e5a4b', 600, 34)
  ;[['Open the shop', 'Mağazayı aç'], ['Search for "desk lamp"', '"masa lambası" ara'], ['Add it to the basket', 'Sepete ekle'], ['Place the order', 'Siparişi ver'], ['Check it is received', 'Alındığını kontrol et']].forEach(([a, b], i) => { mono(c, '* ' + t(a, b), 70, 420 + i * 92, '#1d2624', 480, 33) })
  c.fillStyle = '#17302a'; c.fillRect(800, 96, pw - 800, ph - 96)
  ;[t('step("Search for <item>",', 'step("<item> ara",'), '  async (item) => {', t('  await write(item, into(', '  await write(item, into('), t('    textBox("Search")))', '    textBox("Ara")))'), '  await press("Enter")', '})', '', t('step("Place the order",', 'step("Siparişi ver",'), '  async () => {', t('  await click("Order")', '  await click("Sipariş ver")'), '})'].forEach((s, i) => mono(c, s, 858, 220 + i * 72, '#dbe7e0', 480, 32)) })

/* ---------- the phone ---------- */
const phone = new T.Group(), L = [0, 1, 2, 3].map(() => { const g = new T.Group(); phone.add(g); return g }); scene.add(phone)
const black = new T.MeshPhysicalMaterial({ color: 0x050707, roughness: .12, clearcoat: 1, clearcoatRoughness: .04 }), titan = metal(0xb9b7b0, .34, { roughnessMap: brushed }), dark = metal(0x2b302f, .42)
// 0: display
add(L[0], slab(rr(W - .07, H - .07, R - .035), .09, .03), black)
const display = new T.MeshBasicMaterial({ map: ui, color: 0xf6f6f3, toneMapped: false })
add(L[0], face(FW, FH, .43), display, 0, 0, .0465).castShadow = false
// a window reflected in the glass; it slides as the phone turns
const sheen = tex(512, 512, (c) => { const g = c.createLinearGradient(0, 130, 512, 380); for (const [a, b] of [[0, 0], [.4, 0], [.44, .26], [.56, .1], [.57, .2], [.62, 0], [1, 0]]) g.addColorStop(a, `rgba(255,252,244,${b})`); c.fillStyle = g; c.fillRect(0, 0, 512, 512) }); sheen.wrapS = T.RepeatWrapping
add(L[0], face(FW, FH, .43), new T.MeshBasicMaterial({ map: sheen, transparent: true, depthWrite: false, toneMapped: false }), 0, 0, .05).castShadow = false
// 1 and 2: service and data, two machined plates
const plate = (i, body, print, printMat) => { add(L[i], slab(rr(W - .16, H - .16, R - .08), .07, .022), body); const m = add(L[i], face(FW - .04, FH - .04, .4), new T.MeshPhysicalMaterial({ transparent: true, map: print, ...printMat }), 0, 0, .0365); m.castShadow = false }
const plateTex = (t) => t
plate(1, metal(0x24564a, .4, { metalness: .5, roughnessMap: brushed, clearcoat: .3, clearcoatRoughness: .4 }), plateTex(service), { roughness: .5 })
plate(2, metal(0xe2e5e1, .44, { metalness: .45, roughnessMap: brushed }), plateTex(data), { roughness: .5 })
const alertM = new T.MeshBasicMaterial({ map: fault, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), pxu = (FW - .04) / tw, alertBar = add(L[2], new T.PlaneGeometry(tw * pxu, FTH * pxu), alertM, 0, FH / 2 - .02 - (RY(BAD) - 88 + FTH / 2) * pxu, .042); alertBar.castShadow = false
// the test: a pane that passes through the layers and stops where the record is wrong
const pane = new T.Group(), paneM = new T.MeshBasicMaterial({ color: 0x12a07c, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }), rimM = paneM.clone()
{ const rim = rr(W + .5, H + .5, R + .25); rim.holes.push(rr(W + .4, H + .4, R + .2, T.Path)); phone.add(pane); for (const [g, m] of [[face(W + .4, H + .4, R + .2), paneM], [new T.ShapeGeometry(rim, 28), rimM]]) add(pane, g, m).castShadow = false }
// 3: body, with the parts a teardown shows
{ add(L[3], slab(rr(W, H, R), .34, .055), titan); const all = L[3]; L[3] = new T.Group(); L[3].position.z = .165; all.add(L[3])
  add(L[3], slab(rr(W - .2, H - .2, R - .1), .03, .01), dark)
  { const f = add(L[3], face(W - .24, H - .24, R - .12), new T.MeshPhysicalMaterial({ map: inside, roughness: .42, metalness: .35, clearcoat: .25 }), 0, 0, .018); f.castShadow = false }
  for (const [x, y] of [[-.85, 2.42], [-.05, 2.42]]) { const c = add(L[3], new T.CylinderGeometry(.3, .3, .14, 48), metal(0x4a4f4e, .25), x, y, .02); c.rotation.x = Math.PI / 2; const g = add(L[3], new T.CylinderGeometry(.19, .19, .15, 48), black, x, y, .03); g.rotation.x = Math.PI / 2 }
  for (const [x, y, h] of [[1.51, .9, 1], [-1.51, 1.35, .55], [-1.51, .6, .55]]) add(L[3], slab(rr(.05, h, .02), .13, .01), titan, x, y, -.165); L[3] = all }

// soft shadow on the ground
const ground = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: tex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [a, b] of [[0, .5], [.3, .3], [.6, .09], [1, 0]]) g.addColorStop(a, `rgba(19,28,27,${b})`); c.fillStyle = g; c.fillRect(0, 0, 256, 256) }) })); ground.rotation.x = -Math.PI / 2; scene.add(ground)

const panel = new T.Group(), wide = new T.Group(), tall = new T.Group(); panel.add(wide, tall); scene.add(panel); add(wide, slab(rr(5.7, 3.76, .16), .12, .03), titan)
const panelM = new T.MeshBasicMaterial({ map: web, color: 0xf6f6f3, toneMapped: false }); add(wide, face(5.56, 3.62, .1), panelM, 0, 0, .062).castShadow = false
// a phone shows only the half that matters, close enough to read: the test code, later the plain sentences
const crop = (x, y, cw, ch) => { const g = face(4.5, 4.8, .1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * cw) / pw, 1 - (y + (1 - uv.getY(i)) * ch) / ph); const m = add(tall, g, panelM, 0, 0, .062); m.castShadow = false; return m }
add(tall, slab(rr(4.64, 4.94, .16), .12, .03), titan); const code = crop(800, 130, 900, 960), plain = crop(0, 110, 800, 853)

/* ---------- one pose for each part of the page ---------- */
// z: depth of screen, service, data, body · ry: turn · p: [x, z, y] of the phone · w: [x, y, z] of the wide panel · red: is the fault showing
const OFF = [11, 0, 1], POSE = [
  { z: [2.6, .87, -.87, -2.6], ry: -.66, p: [0, 0], w: OFF, red: 1 },
  { z: [1.0, .35, -.3, -.95], ry: -.95, p: [.5, -3, -10], w: [-.15, -.2, 1.5], red: 0 },
  { z: [2.3, -.3, -1.1, -1.9], ry: -.42, p: [-.2, 0], w: OFF, red: 0 },
  { z: [-1.15, .55, 2.25, -2.6], ry: -.6, p: [0, 0], w: OFF, red: 1 },
  { z: [1.0, .35, -.3, -.95], ry: -.95, p: [.5, -3, -10], w: [-.15, -.2, 1.5], red: 0 },
  { z: [2.85, .95, -.95, -2.85], ry: -.92, p: [.45, -1.5], w: OFF, red: 1 },
  { z: [1.3, .45, -.4, -1.25], ry: -.5, p: [0, 0], w: OFF, red: 0 },
  { z: [.23, .17, .15, 0], ry: -.36, p: [0, 0], w: OFF, red: 0 },
]
// the colour of the page at each stop, see style.css
const MOOD = ['cream', 'sage', 'pine', 'butter', 'sage', 'cream', 'butter', 'pine']
const lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k), clamp = (v) => Math.min(1, Math.max(0, v))
const secs = [...document.querySelectorAll('[data-stop]')]; let tops = [], below = 0, closing = 0 // closing: where the closing buttons end on the page
let dirty = false; redraw.push(() => { dirty = true })
let dots = 0, w = 0, h = 0, small = false, step = 0, mx = 0, my = 0, px = 0, py = 0, clock = 0, at = 0, ran = calm ? 9 : -1.5, spin = 0, held = null, frames = 0, slow = 0, still = 0, sharp = false, last = performance.now(), since = last
function measure() { tops = secs.map((s) => s.offsetTop); below = $('run').getBoundingClientRect().bottom + scrollY; closing = document.querySelector('.end .links').getBoundingClientRect().bottom + scrollY; dirty = true }
function size() { w = innerWidth; h = innerHeight; small = w <= 760; renderer.setPixelRatio(LIGHT ? .2 : Math.min(devicePixelRatio, [2, 1.4, 1, .6][sharp ? 0 : step])); renderer.setSize(w, h, false); cam.aspect = w / h; measure() }
addEventListener('resize', () => { dirty = true; size() }); addEventListener('scroll', () => { if (small) dirty = true }, { passive: true }); size(); { const o = new ResizeObserver(measure); for (const s of ['main', '.intro', '#run']) o.observe(document.querySelector(s)) }
if (!calm) addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / w - .5; my = e.clientY / h - .5 } })
$('run').querySelector('button').onclick = () => { ran = calm ? 9 : 0 }
// drag the phone to turn it; it swings back when you let go
$('scene').addEventListener('pointerdown', (e) => { held = e.clientX })
addEventListener('pointermove', (e) => { if (held !== null) { spin = Math.max(-.8, Math.min(.8, spin + (e.clientX - held) * .007)); held = e.clientX } })
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { held = null })
// 0 to 7: a whole number at each stop, in between while one part of the page hands over to the next
const want = () => { const span = h * (small ? .3 : .5), y = scrollY + h * (small ? .85 : .55); let v = 0; for (let i = 1; i < tops.length; i++) v += clamp((y - tops[i]) / span + .5); return v }
function frame(now) {
  // a frame can carry an older time, after "back" for one: time never runs backwards
  const gap = now - last, dt = Math.max(0, Math.min(.1, gap / 1000)); last = now; clock += dt; px += (mx - px) * .05; py += (my - py) * .05
  const resting = step > 0 && ran > 3.6 && held === null && Math.abs(spin) < .004 && at === want() && Math.abs(mx - px) + Math.abs(my - py) < .02 && !(at > 1.4 && at < 2.6 && done < 40)
  still = resting ? still + 1 : 0
  if (still > 3 && sharp && !dirty) { frames = slow = 0; since = now; return }
  if (still > 3 !== sharp) { sharp = !sharp; size() }
  dirty = false
  ran += dt * .75; if (held === null) spin *= Math.exp(-dt * 2.5)
  const goal = want(); at = calm ? Math.round(goal) : lerp(at, goal, 1 - Math.exp(-dt * 5)); if (Math.abs(at - goal) < .0005) at = goal
  const i = Math.min(POSE.length - 1, at | 0), k = ease(at - i), a = POSE[i], b = POSE[Math.min(POSE.length - 1, i + 1)]
  // opening: the phone comes apart, and the faulty record lights up last
  const open = calm ? 1 : 1 - (1 - clamp((clock - .35) / 2)) ** 3, flare = lerp(clamp((ran - 2.1) / .3), 1, clamp(at * 2))
  phone.rotation.set(.1 + py * .08, lerp(lerp(a.ry, b.ry, k), -.3, 1 - open) + px * .16 + spin - (calm ? 0 : ease(clamp(at - 6)) * Math.PI * 2) + (calm ? 0 : (step ? 0 : Math.sin(clock * .5) * .02)), .035)
  phone.position.set(lerp(a.p[0], b.p[0], k), lerp(a.p[2] ?? 0, b.p[2] ?? 0, k), lerp(a.p[1], b.p[1], k))
  L.forEach((g, n) => { const za = a.z[n], zb = b.z[n], forward = zb - za > 2.4 ? 1 : za - zb > 2.4 ? 1 : 0; g.position.z = lerp(POSE[7].z[n], lerp(za, zb, k), open) * (small ? 1 - .2 * (clamp(at) - clamp(at - 6)) : 1); g.position.x = forward && n !== 3 && (a.z[0] < a.z[2]) !== (b.z[0] < b.z[2]) ? Math.sin(k * Math.PI) * (n === 0 ? 0 : 3.9) : 0 })
  L[1].visible = L[2].visible = L[0].position.z - L[3].position.z > .4 || L[0].position.z < L[2].position.z
  { const go = clamp(ran / 2.1), stay = clamp((ran - 2.9) / .6), show = ran > 0 && at < .6 ? 1 - stay : 0, bad = ran > 2; pane.visible = show > 0; pane.position.z = lerp(L[0].position.z + .45, L[2].position.z + .22, ease(go)); paneM.opacity = .13 * show; rimM.opacity = .9 * show; for (const m of [paneM, rimM]) m.color.set(bad ? 0xc2331f : 0x12a07c)
    const stepNow = String(ran < 0 ? 0 : (ran > .75) + (ran > 1.45) + (ran > 2.1)); if ($('run').dataset.step !== stepNow) $('run').dataset.step = stepNow }
  { const n = calm || at > 2.6 ? 40 : at < 1.5 ? 0 : Math.min(40, dots += dt * 26) & ~1; if (at < 1.5) dots = 0; if (n !== done && at > 1.4) { done = n; check.redraw() } }
  alertM.opacity = lerp(a.red, b.red, k) * flare
  const run = at > 1.5 && at < 2.5 ? check : ui; if (display.map !== run) display.map = run
  const sheet = at < 2.5 ? web : spec; if (panelM.map !== sheet) panelM.map = sheet
  panel.position.set(lerp(a.w[0], b.w[0], k), lerp(a.w[1], b.w[1], k), lerp(a.w[2], b.w[2], k)); panel.rotation.set(.04 + py * .05, -.3 + px * .12, .012); panel.visible = panel.position.x < 9; wide.visible = !small; tall.visible = small; code.visible = sheet === web; plain.visible = !code.visible; if (small) panel.position.y += .92
  if (document.documentElement.dataset.mood !== MOOD[Math.round(at)]) document.documentElement.dataset.mood = MOOD[Math.round(at)]
  sheen.offset.x = phone.rotation.y * .9 + .35
  const hero = small ? 1 - clamp(at) : 1, end = small ? clamp(at - 6) : 0
  if (small) { cam.position.set(0, .2, lerp(28, 26, hero)); cam.setViewOffset(w, h, -.03 * w * hero, lerp(lerp(.13, -Math.max(.25, (closing - scrollY + 14) / h - .2) /* last screen: under the buttons */, end), -Math.max(.47, (below + 14) / h - .2), hero) /* first screen: right under the text, however long it is */ * h, w, h) } else { const first = 1 - ease(clamp(at)), far = Math.max(1, 2 / cam.aspect) // on the first screen the phone must fit between the two columns
    cam.position.set(0, .2, lerp(21 * Math.max(1, 1.5 / cam.aspect), 18.2 * far, first)); cam.setViewOffset(w, h, lerp(-.235, -.062, first) * w, lerp(-.005, -.2 + .5 * (1 - 1 / far), first) * h, w, h) }
  cam.lookAt(0, 0, 0); ground.position.set(phone.position.x * .6, -3.75, 0); ground.scale.set(lerp(5.5, 10, open), 4.2, 1); ground.material.opacity = lerp(1, .4, clamp(-phone.position.y / 10))
  renderer.render(scene, cam)
  // slow machine: fewer pixels, then no shadows. Most frames have to be slow, a single hiccup doesn't count
  if (gap > 24) slow++
  if (!TEST && (++frames >= 60 || now - since > 2500)) { const ms = (now - since) / frames; if (slow > frames * .6 && step < 3) { step = ms > 120 ? 3 : step + 1; if (step === 3) key.castShadow = false; size() } frames = slow = 0; since = now }
}
for (const x of [ui, check, web, spec]) renderer.initTexture(x) // no pause when a new screen first appears
renderer.setAnimationLoop(frame)
document.addEventListener('visibilitychange', () => { last = since = performance.now(); frames = slow = 0; renderer.setAnimationLoop(document.hidden ? null : frame) })
document.documentElement.dataset.ready = '1'
if (TEST) window.__scene = {
  // where the phone really is on the screen, in pixels
  phone() { const v = phone.position.clone(), r = { left: 1e9, top: 1e9, right: -1e9, bottom: -1e9 }; scene.updateMatrixWorld(true); cam.updateMatrixWorld(true)
    for (const g of L) g.traverse((m) => { const p = m.geometry?.attributes.position; if (p && g.visible && m.visible) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).project(cam); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; r.left = Math.min(r.left, x); r.right = Math.max(r.right, x); r.top = Math.min(r.top, y); r.bottom = Math.max(r.bottom, y) } }); return r }, settle: () => { at = want(); clock = ran = 9; dots = 40 }, at: () => at, clock: () => clock, fault: () => alertM.opacity, info: () => renderer.info.render }
}
