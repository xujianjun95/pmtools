import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const cssPath = new URL('../public/project/yessir/styles.css', import.meta.url)
const htmlPath = new URL('../public/project/yessir/index.html', import.meta.url)

function stripCssComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '')
}

function parseBlocks(input) {
  const blocks = []
  let i = 0
  while (i < input.length) {
    while (i < input.length && /\s/.test(input[i])) i += 1
    if (i >= input.length) break
    const braceStart = input.indexOf('{', i)
    if (braceStart === -1) break
    const header = input.slice(i, braceStart).trim()
    let depth = 1
    let j = braceStart + 1
    while (j < input.length && depth > 0) {
      if (input[j] === '{') depth += 1
      else if (input[j] === '}') depth -= 1
      j += 1
    }
    const body = input.slice(braceStart + 1, j - 1)
    blocks.push({ header, body })
    i = j
  }
  return blocks
}

function parseDeclarations(body) {
  const map = new Map()
  for (const part of body.split(';')) {
    const colon = part.indexOf(':')
    if (colon === -1) continue
    const prop = part.slice(0, colon).trim().toLowerCase()
    const val = part.slice(colon + 1).trim()
    if (prop) map.set(prop, val)
  }
  return map
}

function normalizeSelector(selector) {
  return selector.replace(/\s+/g, ' ').trim()
}

function collectRulesForScope(blocks, selector) {
  const target = normalizeSelector(selector)
  const merged = new Map()
  for (const block of blocks) {
    if (block.header.startsWith('@')) continue
    const selectors = block.header.split(',').map(normalizeSelector)
    if (selectors.includes(target)) {
      for (const [k, v] of parseDeclarations(block.body)) {
        merged.set(k, v)
      }
    }
  }
  return merged
}

function hasVerticalPadding(paddingVal) {
  if (!paddingVal) return false
  const parts = paddingVal.split(/\s+/).filter(Boolean)
  const top = parts[0]
  const bottom = parts.length >= 3 ? parts[2] : top
  return !/^0(px|rem|em|%)?$/.test(top) || !/^0(px|rem|em|%)?$/.test(bottom)
}

function parseCssScopes(rawCss) {
  const cleaned = stripCssComments(rawCss)
  const topBlocks = parseBlocks(cleaned)
  const desktopBlocks = []
  const tabletBlocks = []
  const mobileBlocks = []

  for (const block of topBlocks) {
    if (/^@media\s*\(\s*min-width\s*:\s*981px\s*\)$/i.test(block.header)) {
      desktopBlocks.push(...parseBlocks(block.body))
    } else if (/^@media\s*\(\s*max-width\s*:\s*980px\s*\)$/i.test(block.header)) {
      tabletBlocks.push(...parseBlocks(block.body))
    } else if (/^@media\s*\(\s*max-width\s*:\s*720px\s*\)$/i.test(block.header)) {
      mobileBlocks.push(...parseBlocks(block.body))
    }
  }

  return {
    top: topBlocks.filter((b) => !b.header.startsWith('@')),
    desktop: desktopBlocks,
    tablet: tabletBlocks,
    mobile: mobileBlocks,
  }
}

test('桌面端 .sim-stage 完全贴合 .sim-panel 高度，不得写死最小高度或卡片高度变量', async () => {
  const scopes = parseCssScopes(await readFile(cssPath, 'utf8'))
  const baseAndDesktop = [...scopes.top, ...scopes.desktop]

  for (const selector of ['.sim-stage', '.sim-stage.has-dock-open']) {
    const decls = collectRulesForScope(baseAndDesktop, selector)
    const minH = decls.get('min-height')
    assert.ok(
      !minH || /^(0(px)?|auto)$/i.test(minH),
      `${selector} 不应设置 min-height（当前为 ${minH}），请移除以让舞台高度完全跟随 #sim-panel。`
    )
    assert.equal(
      decls.has('--ys-dock-card-h'),
      false,
      `${selector} 不应再定义 --ys-dock-card-h，三张置顶卡片应等分主面板可用高度。`
    )
    assert.equal(
      hasVerticalPadding(decls.get('padding')),
      false,
      `${selector} 不应设置上下 padding（当前为 ${decls.get('padding')}），以免造成置顶列与主面板顶底偏差。`
    )
    const pTop = decls.get('padding-top')
    const pBottom = decls.get('padding-bottom')
    assert.ok(!pTop || /^0(px)?$/.test(pTop), `${selector} 的 padding-top 必须为 0 或未设置`)
    assert.ok(!pBottom || /^0(px)?$/.test(pBottom), `${selector} 的 padding-bottom 必须为 0 或未设置`)
  }
})

test('桌面端 .sim-pinned-dock 必须通过 top:0; bottom:0 贴齐主面板上下边缘，禁用 translateY/min-height', async () => {
  const scopes = parseCssScopes(await readFile(cssPath, 'utf8'))
  const baseAndDesktop = [...scopes.top, ...scopes.desktop]

  const dock = collectRulesForScope(baseAndDesktop, '.sim-pinned-dock')
  assert.equal(dock.get('position'), 'absolute', '.sim-pinned-dock 在桌面端必须保持 position: absolute。')
  assert.ok(/^0(px)?$/.test(dock.get('top') || ''), '.sim-pinned-dock 必须设置 top: 0，不能使用 top: 50% 居中偏移。')
  assert.ok(/^0(px)?$/.test(dock.get('bottom') || ''), '.sim-pinned-dock 必须设置 bottom: 0，以自动贴齐 #sim-panel 底边。')

  const minH = dock.get('min-height')
  assert.ok(!minH || /^0(px)?$/.test(minH), `.sim-pinned-dock 不应设置 min-height（当前为 ${minH}），避免撑高超出主面板。`)
  assert.equal(
    hasVerticalPadding(dock.get('padding')),
    false,
    `.sim-pinned-dock 不应设置上下 padding（当前为 ${dock.get('padding')}），应仅保留左右留白。`
  )

  for (const selector of [
    '.sim-pinned-dock',
    '.sim-pinned-dock[data-side="left"]',
    '.sim-stage.has-dock-open .sim-pinned-dock',
  ]) {
    const transform = collectRulesForScope(baseAndDesktop, selector).get('transform') || ''
    assert.doesNotMatch(
      transform,
      /translateY\s*\(/i,
      `${selector} 的 transform 不应包含 translateY()（当前为 ${transform}），避免垂直错位。`
    )
  }
})

test('桌面端 .dock-slots 必须用 Grid 等分 3 行且保持 12px 间距，.dock-slot-wrap 不得写死像素高度', async () => {
  const scopes = parseCssScopes(await readFile(cssPath, 'utf8'))
  const baseAndDesktop = [...scopes.top, ...scopes.desktop]

  const stageDesktop = collectRulesForScope(scopes.desktop, '.sim-stage')
  assert.equal(
    stageDesktop.get('--ys-dock-slot-gap'),
    '12px',
    '桌面 @media (min-width: 981px) 的 .sim-stage 应定义 --ys-dock-slot-gap: 12px。'
  )

  const slots = collectRulesForScope(baseAndDesktop, '.dock-slots')
  assert.equal(slots.get('display'), 'grid', '.dock-slots 桌面端必须使用 display: grid。')
  assert.equal(
    slots.get('grid-template-rows'),
    'repeat(3, minmax(0, 1fr))',
    '.dock-slots 桌面端必须使用 grid-template-rows: repeat(3, minmax(0, 1fr)) 等分三张卡片高度。'
  )
  assert.equal(slots.get('height'), '100%', '.dock-slots 桌面端必须设置 height: 100%。')
  assert.match(
    slots.get('gap') || '',
    /^(12px|var\(--ys-dock-slot-gap,\s*12px\))$/,
    `.dock-slots 间距必须保持 12px（当前为 ${slots.get('gap')}）。`
  )

  const wrap = collectRulesForScope(baseAndDesktop, '.dock-slot-wrap')
  assert.equal(wrap.get('height'), '100%', '.dock-slot-wrap 桌面端必须设置 height: 100%，不要写死像素高度。')
  assert.equal(wrap.get('min-height'), '0', '.dock-slot-wrap 桌面端必须设置 min-height: 0，避免筛选变矮时撑破网格行。')
  assert.doesNotMatch(
    wrap.get('height') || '',
    /px$/i,
    '.dock-slot-wrap 桌面端禁止使用固定像素高度（例如 170px）。'
  )
  assert.equal(
    wrap.has('container-type'),
    false,
    '.dock-slot-wrap 不得添加 container-type，以免形成 Backdrop Root 破坏卡片毛玻璃效果。'
  )
})

test('窄屏保留面板上方三列横排与移动端卡片高度', async () => {
  const scopes = parseCssScopes(await readFile(cssPath, 'utf8'))

  const dockTablet = collectRulesForScope(scopes.tablet, '.sim-pinned-dock')
  assert.equal(dockTablet.get('position'), 'static', '@media (max-width: 980px) 中 .sim-pinned-dock 必须保持 position: static。')

  const slotsTablet = collectRulesForScope(scopes.tablet, '.dock-slots')
  assert.equal(
    slotsTablet.get('grid-template-columns'),
    'repeat(3, minmax(0, 1fr))',
    '@media (max-width: 980px) 中 .dock-slots 必须保持三列横排 repeat(3, minmax(0, 1fr))。'
  )
  assert.equal(
    slotsTablet.get('grid-template-rows'),
    'none',
    '@media (max-width: 980px) 中 .dock-slots 必须重置 grid-template-rows: none，以免继承桌面 3 行网格。'
  )

  const wrapTablet = collectRulesForScope(scopes.tablet, '.dock-slot-wrap')
  assert.equal(wrapTablet.get('height'), '146px', '@media (max-width: 980px) 中 .dock-slot-wrap 应保留 146px 高度。')

  const wrapMobile = collectRulesForScope(scopes.mobile, '.dock-slot-wrap')
  assert.equal(wrapMobile.get('height'), '118px', '@media (max-width: 720px) 中 .dock-slot-wrap 应保留 118px 高度。')
})

test('HTML 结构保证置顶列与主面板同级，且外观控制条位于 #sim-stage 之后', async () => {
  const html = await readFile(htmlPath, 'utf8')
  const stageStart = html.indexOf('id="sim-stage"')
  const dockIdx = html.indexOf('id="sim-pinned-dock"')
  const panelIdx = html.indexOf('id="sim-panel"')
  const controlsIdx = html.indexOf('class="stage-controls"')

  assert.ok(stageStart !== -1 && dockIdx !== -1 && panelIdx !== -1 && controlsIdx !== -1, '缺少必要的演示区结构节点。')
  assert.ok(stageStart < dockIdx && dockIdx < panelIdx && panelIdx < controlsIdx, '演示区节点顺序必须为 #sim-stage -> #sim-pinned-dock -> #sim-panel -> .stage-controls。')

  const dockCloseIdx = html.indexOf('</aside>', dockIdx)
  assert.ok(dockCloseIdx !== -1 && dockCloseIdx < panelIdx, '#sim-pinned-dock 必须在 #sim-panel 之前闭合（两者保持同级直属于 #sim-stage）。')

  const stageCloseIdx = html.indexOf('</div>\n\n            <!-- 舞台下方实时外观控制条', panelIdx)
  assert.ok(stageCloseIdx !== -1 && stageCloseIdx < controlsIdx, '.stage-controls 必须位于 #sim-stage 闭合之后，确保置顶列不会遮挡底栏。')
})
