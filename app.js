const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s))
const paths = {
  link: 'M10 13a5 5 0 0 0 7 .2l4-4a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7-.2l-4 4a5 5 0 0 0 7 7l2-2',
  diagonal: 'M5 19 19 5M5 5h14v14',
  forward: 'M3 12h18m-7-7 7 7-7 7',
  guide:
    'M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M15 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M9 6l6-1M7 9l4 6M17 8l-4 7',
  globe:
    'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M2 12h20 M12 2C6 7 6 17 12 22C18 17 18 7 12 2',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16',
  film: 'M3 3h18v18H3z M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4M3 12h18',
  rank: 'M4 21V10h5v11z M9 21V3h6v18z M15 21V14h5v7z',
  save: 'M5 4q0-1 1-1h12q1 0 1 1v17l-7-4.8L5 21z',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0 M16 16l5 5',
  down: 'M6 9l6 6 6-6',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  tag: 'M3 3h9l9 9-9 9-9-9z M9 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  shuffle:
    'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 3.5-2.5M14 8q2-2 4-2h3m-3-3 3 3-3 3',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  target:
    'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 1v5M12 18v5M1 12h5M18 12h5 M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  full: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  close: 'M5 5l14 14M19 5 5 19',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  right: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  play: 'M6 3l15 9-15 9z',
  pause: 'M5 4h4v16H5zM15 4h4v16h-4z',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.4',
  star: 'M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4L7 14.5l-5-5 7-1z',
}
function icon(k) {
  return `<svg class="ic-${k}" viewBox="0 0 24 24" fill="${['play', 'pause', 'star'].includes(k) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
}
function button(act, label, body, cls = '') {
  return `<button class="${cls}" data-do="${act}" aria-label="${label}" title="${label}">${body}</button>`
}
$$('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
const D = directors,
  F = D.flatMap((d) => d.films),
  film = (id) => F.find((f) => f.id === id)
const views = [
  ['home', 'map', '导演地图'],
  ['library', 'film', '电影片库'],
  ['guide', 'guide', '影史脉络'],
  ['rank', 'rank', '排行榜'],
]
$('#nav').innerHTML = views
  .map(([a, k, t]) => button(a, t, icon(k) + t))
  .join('')
const filters = { country: '', style: '', theme: '', year: '' }
const decades = Array.from({ length: 13 }, (_, i) => 1900 + i * 10)
const fields = {
  country: ['globe', '国家 / 地区', D.map((d) => d.country)],
  style: [
    'layers',
    '电影流派',
    [
      '法国新浪潮',
      '现代主义',
      '诗电影',
      '意大利新现实主义',
      '日本古典电影',
      '台湾新电影',
      '慢电影',
      '德国表现主义',
      ...D.map((d) => d.style),
    ],
  ],
  theme: ['tag', '作品主题', F.flatMap((f) => f.tags)],
  year: ['', '全部年代', decades.map(String)],
}
let saved = new Set()

let pinnedFilm = '',
  selected = 3,
  visible = D,
  playing,
  zoom = 1,
  dx = 0,
  dy = 0,
  stack = [],
  order = 'score',
  lib = 'directors',
  query = '',
  openMenu = '',
  noteTimer
const modal = $('#overlay'),
  canvas = $('#canvas'),
  popup = $('#popup')
const mobile = () => innerWidth <= 740
function notice(t) {
  $('#notice').textContent = t
  $('#notice').style.opacity = 1
  clearTimeout(noteTimer)
  noteTimer = setTimeout(() => ($('#notice').style.opacity = 0), 2300)
}
function matches(f) {
  const d = D[f.di]
  return (
    (!filters.country || d.country === filters.country) &&
    (!filters.style || d.style === filters.style) &&
    (!filters.theme || f.tags.includes(filters.theme)) &&
    (!filters.year || Math.floor(f.year / 10) * 10 === Number(filters.year))
  )
}
const results = (d) => d.films.filter(matches)
const active = () => Object.values(filters).some(Boolean)
function collapse() {
  document
    .querySelector('[aria-expanded="true"]')
    ?.setAttribute('aria-expanded', 'false')
  popup.hidden = true
  openMenu = ''
}
function menu(key, el) {
  if (openMenu === key) return collapse()
  collapse()
  el.setAttribute('aria-expanded', 'true')
  openMenu = key
  const [pic, title, values] = fields[key],
    r = el.getBoundingClientRect()
  popup.innerHTML = ['', ...new Set(values)]
    .filter(
      (v) =>
        !network.open ||
        key !== 'year' ||
        !v ||
        F.some((f) => decadeOf(f) === v),
    )
    .map((v) =>
      button(
        'set:' + key + ':' + v,
        v || '全部',
        v ? v + (key === 'year' ? ' 年代' : '') : '全部',
        v === (network.open && key === 'year' ? network.year : filters[key])
          ? 'active'
          : '',
      ),
    )
    .join('')
  popup.hidden = false
  popup.style.left =
    Math.max(6, Math.min(innerWidth - popup.offsetWidth - 8, r.left)) + 'px'
  popup.style.top =
    (key === 'year' ? r.top - popup.offsetHeight - 10 : r.bottom + 10) + 'px'
}
function toolbar() {
  $('#filters').innerHTML =
    ['country', 'style', 'theme']
      .map((key) => {
        const [pic, title] = fields[key]
        return button(
          'filter:' + key,
          title,
          icon(pic) +
            '<span>' +
            (filters[key] || title) +
            '</span>' +
            icon('down'),
          'pill' + (filters[key] ? ' active' : ''),
        )
      })
      .join('') +
    (active()
      ? button('clear', '清除筛选', icon('close') + '重置', 'pill clear')
      : '')
  const year = network.open ? network.year : filters.year
  const spotlight = network.open ? decadeOf(film(network.id)) : ''
  const t = year ? year + ' 年代' : '全部年代'
  $('#timeline').innerHTML =
    button(
      'play',
      playing ? '暂停播放' : '按年代播放',
      icon(playing ? 'pause' : 'play'),
      'circle',
    ) +
    button(
      'filter:year',
      '选择年代',
      t + icon('down'),
      'timelineBtn' + (year ? ' active' : ''),
    ) +
    '<div class="ruler">' +
    decades
      .map((y) =>
        button(
          'year:' + y,
          y + ' 年代',
          y,
          'decade' +
            (String(y) === year
              ? ' active'
              : String(y) === spotlight
                ? ' linked'
                : ''),
        ),
      )
      .join('') +
    '</div>' +
    button('info', '关于与数据来源', icon('info'))
  $('[data-do=play]').id = 'play'
  $('[data-do=info]').id = 'info'
  if (network.open) {
    for (const el of $$('.decade')) {
      const decade = el.dataset.do.split(':')[1]
      el.disabled = !F.some((f) => decadeOf(f) === decade)
      el.classList.toggle(
        'linked',
        network.items.some((c) =>
          [c.film, c.companion]
            .filter(Boolean)
            .some((id) => decadeOf(film(id)) === decade),
        ) || decade === spotlight,
      )
    }
  }
  if (network.open) {
    const item = network.items[network.edge]
    const years = [item?.film, item?.companion]
      .filter(Boolean)
      .map((id) => decadeOf(film(id)))
    for (const el of $$('.decade'))
      el.classList.toggle(
        'edgeTime',
        years.includes(el.dataset.do.split(':')[1]),
      )
  }
  if (mobile() && year)
    $('.decade.active')?.scrollIntoView({ block: 'nearest', inline: 'center' })
}
function stop() {
  clearInterval(playing)
  playing = null
}
function clearAll() {
  for (const k in filters) filters[k] = ''
  stop()
  stopMotion()
  resetCamera()
}
function refresh() {
  collapse()
  visible = curated.filter((d) => results(d).length)
  if (!visible.some((d) => d.i === selected)) selected = visible[0]?.i ?? null
  toolbar()
  profile()
  measure()
  draw()
}
function favorite(id) {
  const exists = saved.has(id)
  return button(
    'save:' + id,
    exists ? '取消收藏' : '加入收藏',
    icon('save'),
    'favorite' + (exists ? ' fav' : ''),
  )
}
function tile(f, detail = false) {
  return button(
    'movie:' + f.id,
    f.title,
    `<img loading="lazy" src="assets/${f.poster}" alt=""><strong>${f.title}</strong><small>${f.year}${detail ? ' · ' + D[f.di].name : ''}</small>`,
    'tile',
  )
}
function profile() {
  const d = D[selected],
    box = $('#spot')
  if (!visible.length) {
    box.innerHTML =
      '<div class="profile empty">没有匹配的作品' +
      button('clear', '重置筛选', '重置筛选', 'primary') +
      '</div>'
    return
  }
  if (!d) {
    box.innerHTML = ''
    return
  }
  const arr = results(d)
  if (pinnedFilm)
    arr.sort(
      (a, b) => Number(b.id === pinnedFilm) - Number(a.id === pinnedFilm),
    )
  const index = visible.indexOf(d)
  const number = (n) => String(n).padStart(2, '0')
  const browse =
    visible.length > 1
      ? `<div class="browse">${button('prev', '上一位导演', icon('back'))}<span><strong>${number(index + 1)}</strong><i></i>${number(visible.length)}</span>${button('next', '下一位导演', icon('right'))}</div>`
      : ''
  const old = box.querySelector('.profile')
  box.innerHTML = `<div class="profile" data-director="${d.i}">
 <div class="photo ${d.i === 0 ? 'wong' : ''} director${d.i}" data-do="director:${d.i}">
 <img draggable="false" src="assets/d${d.i}.jpg" alt="${d.name}">
 ${browse}
 ${button('dismiss', '收起导演卡片', icon('close'), 'circle')}
 <div class="identity"><div class="sceneCredit">${d.country} <i></i> ${d.city}</div><h1 class="${d.name.length > 6 ? 'long' : ''}">${d.name}</h1><span>${d.en}</span>${favorite('d' + d.i)}</div></div>
 <div class="pad">
 <div class="line" data-country="${d.country}">${d.born}${d.born.length === 4 ? ' 年生' : ''}<i></i>${button('graph:director:' + arr[0].id, '展开影史关系图', icon('guide') + d.style, 'spotGraph')}</div>
 <p class="bio">${d.bio}</p>
 <div class="subhead">${active() ? '匹配作品' : '代表作品'}${button('director:' + d.i, '查看导演档案及全部作品', '导演档案 · ' + d.films.length + ' 部' + icon('right'))}</div>
 <div class="movies">${arr
   .slice(0, 3)
   .map((f) => tile(f))
   .join('')}</div></div>
 <div class="compact">${button('director:' + d.i, d.name, '<strong>' + d.name + '</strong><small>' + d.country + ' · ' + d.films.length + ' 部作品</small>', 'miniName')}${arr
   .slice(0, 3)
   .map((f) =>
     button(
       'movie:' + f.id,
       f.title,
       '<img src="assets/' + f.poster + '" alt="">',
     ),
   )
   .join('')}${button('dismiss', '收起', icon('close'))}</div>
 </div>`
  dissolve(box, old, d)
  for (const adjacent of [visible[index - 1], visible[index + 1]]) {
    if (!adjacent) continue
    for (const item of results(adjacent).slice(0, 3)) {
      const img = new Image()
      img.fetchPriority = 'low'
      img.src = 'assets/' + item.poster
    }
  }
}
const project = (lat) =>
  (Math.asinh(Math.tan((lat * Math.PI) / 180)) * 180) / Math.PI
const inverse = (m) =>
  (Math.atan(Math.sinh((m * Math.PI) / 180)) * 180) / Math.PI
// Keep the world map usable while the optional street renderer downloads.
let streetAssets
function loadStreetAssets() {
  if (streetAssets) return
  const css = document.createElement('link')
  css.rel = 'stylesheet'
  css.href = 'assets/maplibre-gl.css'
  document.head.append(css)
  streetAssets = Promise.all(['assets/maplibre-gl.js', 'styles.js'].map(src =>
    new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = src
      script.onload = resolve
      script.onerror = reject
      document.head.append(script)
    }),
  )).then(() => streetView(geo(), baseLng())).catch(() => {
    loadingFailed = true
  })
}
let streetMap,
  streetReady = false,
  loadingFailed = false
function streetView(g, center) {
  const { W, H, u, v, cx, cy } = g,
    el = $('#streets')
  if (zoom < 1.65 || loadingFailed) {
    el.style.opacity = 0
    $('#credits').hidden = true
    return
  }
  if (typeof maplibregl === 'undefined' || typeof baseStyles === 'undefined') {
    loadStreetAssets()
    return
  }
  const lng = center + (W / 2 - cx - dx) / u,
    lat = inverse(17 + (cy + dy - H / 2) / v)
  const cam = { center: [lng, lat], zoom: Math.log2((u * 360) / 512) }
  const sy = v / u
  el.style.height = H / sy + 'px'
  el.style.transform = 'scaleY(' + sy + ')'
  if (!streetMap) {
    try {
      streetMap = new maplibregl.Map({
        container: el,
        style:
          baseStyles[document.body.classList.contains('day') ? 'day' : 'night'],
        interactive: false,
        renderWorldCopies: false,
        fadeDuration: 200,
        attributionControl: false,
        localIdeographFontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
        ...cam,
      })
      streetMap.on('sourcedata', (e) => {
        if (
          e.sourceId === 'openmaptiles' &&
          e.tile &&
          e.tile.state === 'loaded' &&
          !streetReady
        ) {
          streetReady = true
          streetView(geo(), baseLng())
        }
      })
      streetMap.on('error', (e) => {
        if (!streetReady && e.sourceId === 'openmaptiles')
          $('#credits').hidden = true
      })
    } catch {
      loadingFailed = true
      return
    }
  }
  const dim = W + 'x' + Math.round(H / sy)
  if (el.dataset.dim !== dim) {
    el.dataset.dim = dim
    streetMap.resize()
  }
  streetMap.jumpTo(cam)
  el.style.opacity = streetReady ? Math.min(1, (zoom - 1.65) / 0.75) : 0
  $('#credits').hidden = !streetReady
}
const captions = [
  ['北美洲', -101, 57],
  ['南美洲', -61, -6],
  ['欧洲', 19, 62],
  ['非洲', 21, 5],
  ['亚洲', 83, 56],
  ['澳大利亚', 135, -24],
  ['北大西洋', -38, 27],
  ['南大西洋', -16, -27],
  ['印度洋', 76, -24],
  ['太平洋', -126, -12],
  ['俄罗斯', 88, 65],
  ['中国', 92, 36],
  ['加拿大', -101, 48],
  ['巴西', -51, -14],
  ['阿尔及利亚', 3, 27],
  ['蒙古', 104, 47],
  ['哈萨克斯坦', 66, 47],
  ['美国', -99, 38],
  ['印度', 78, 22],
  ['安哥拉', 17, -13],
]
$('#labels').innerHTML = captions
  .map(
    ([t, x, y]) =>
      `<span class="${t.endsWith('洋') ? 'sea' : t.endsWith('洲') ? '' : 'nation'}" style="left:${(x + 180) / 3.6}%;top:${(180 - project(y)) / 3.6}%">${t}</span>`,
  )
  .join('')
const highlights = [3, 18, 22, 5, 14, 0, 6, 7, 11, 10, 9, 44]
const featured = [
  3, 18, 5, 22, 46, 47, 4, 53, 20, 21, 10, 0, 34, 57, 31, 52, 55, 56, 24, 25,
  14, 33, 50, 58,
]
const curated = [
  ...featured.map((i) => D[i]),
  ...D.filter((d) => !featured.includes(d.i)),
]

const offsets = {
  14: [-4, -10],
  18: [14, 0],
  6: [0, 45],
  7: [16, 16],
  22: [-39, -18],
  5: [44, -22],
  11: [0, 20],
  10: [-7, -5],
  3: [6, -29],
  0: [-3, 15],
  9: [-102, -12],
  44: [2, 18],
}
function short(d) {
  if (d.name.length <= 6) return d.name
  return (
    {
      10: '阿巴斯',
      45: '拉巴基',
      43: '坎帕内利亚',
      37: '阿彼察邦',
      25: '基耶斯洛夫斯基',
    }[d.i] || d.name.split('·').at(-1)
  )
}
// One bounded Mercator world. The director rail covers part of the viewport.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const baseLng = () => (mobile() ? 88 : 18)
let layout,
  tween = 0,
  paintFrame = 0,
  targetView = null
function measure() {
  const W = canvas.clientWidth,
    H = canvas.clientHeight,
    m = mobile()
  const rail =
    m || selected === null ? 0 : $('#spot').offsetWidth + $('#spot').offsetLeft
  canvas.style.setProperty('--rail', rail + 'px')
  const side = rail ? rail + 18 : 0
  const sx = Math.max(
    (W - side - 68) / 305,
    (W - rail) / 360,
    m ? Math.min(3.36, (W - 90) / 104) : 2.05,
  )
  const sy = Math.max(
    H / 250,
    2.44,
    Math.min(sx * 1.22, (H - (m ? 170 : 154)) / 157),
  )
  layout = {
    W,
    H,
    side,
    rail,
    cx: m ? W * 0.5 : side + (W - side - 59) * 0.5,
    cy: (H - (m ? 121 : 48)) * 0.5,
    sx,
    sy,
  }
}
function geo(z = zoom) {
  if (!layout) measure()
  return { ...layout, u: layout.sx * z, v: layout.sy * z }
}
function bounded(view) {
  const z = clamp(
    view.z,
    mobile()
      ? Math.max(
          0.57,
          layout.H / (310 * layout.sy),
          layout.W / (360 * layout.sx),
        )
      : 1,
    streetReady ? 22000 : Math.max(zoom, 8),
  )
  const { W, H, rail, u, v, cx, cy } = geo(z)
  // Keep both datelines outside the usable stage, even with the card closed.
  const x = clamp(
    view.x,
    W - cx - u * (180 - baseLng()),
    rail - cx + u * (180 + baseLng()),
  )
  const y = clamp(view.y, H - cy - v * 134, v * 163 - cy)
  return { x, y, z }
}
function applyView(view) {
  const { x, y, z } = bounded(view)
  dx = x
  dy = y
  zoom = z
}
function current() {
  return { x: dx, y: dy, z: zoom }
}
function stopMotion() {
  cancelAnimationFrame(tween)
  tween = 0
  targetView = null
}
function scheduleDraw() {
  if (!paintFrame)
    paintFrame = requestAnimationFrame(() => {
      paintFrame = 0
      draw()
    })
}
function fly(view, ms = 520, cinematic = false) {
  stopMotion()
  const end = bounded(view),
    start = current()
  if (reduceMotion.matches || ms === 0) {
    applyView(end)
    draw()
    return
  }
  const begin = performance.now()
  targetView = end
  function move(time) {
    const t = clamp((time - begin) / ms, 0, 1)
    const ease = cinematic
      ? t * t * t * (10 + t * (6 * t - 15))
      : 1 - Math.pow(1 - t, 4)
    const z = start.z * (end.z / start.z) ** ease
    // Interpolate translation in proportion to scale to preserve the zoom anchor.
    const f =
      Math.abs(start.z - end.z) < 0.0001
        ? ease
        : (z - start.z) / (end.z - start.z)
    // Ease away from the previous city, then settle on the next one.
    const arc = cinematic ? Math.sin(Math.PI * ease) : 0
    const lift =
      arc *
      Math.min(
        0.115,
        (Math.hypot(end.x - start.x, end.y - start.y) / layout.W) * 0.14,
      )
    applyView({
      x: (start.x + (end.x - start.x) * f) * (1 - lift),
      y: (start.y + (end.y - start.y) * f) * (1 - lift) + arc * 9,
      z: z * (1 - lift),
    })
    draw()
    if (t < 1) tween = requestAnimationFrame(move)
    else {
      tween = 0
      targetView = null
    }
  }
  tween = requestAnimationFrame(move)
}
function scale(f, x = layout.cx, y = layout.cy, ms = 380) {
  const { cx, cy } = layout
  const start = targetView || current(),
    z = start.z * f
  const limited = bounded({ ...start, z }).z
  const ratio = limited / start.z
  fly(
    {
      x: x - cx - (x - cx - start.x) * ratio,
      y: y - cy - (y - cy - start.y) * ratio,
      z: limited,
    },
    ms,
  )
}
function resetCamera() {
  fly({ x: 0, y: 0, z: 1 }, 620)
}
const marksHost = $('#markers'),
  pins = new Map()
const projected = D.map((d) => project(d.y))
let lastLayoutKey = ''
function markerFor(d, portrait, picked, count) {
  let pair = pins.get(d.i)
  if (!pair) {
    const node = document.createElement('button'),
      line = document.createElement('span')
    node.dataset.do = 'pick:' + d.i
    node.setAttribute('aria-label', d.name + '，' + d.city)
    node.innerHTML = `<span class="face"><img draggable="false" src="assets/d${d.i}.jpg" alt=""></span><b>${short(d)}</b><em class="groupcount"></em>`
    line.className = 'leader'
    line.innerHTML = '<i class="anchorDot"></i>'
    marksHost.append(line, node)
    pair = { node, line, badge: node.lastElementChild }
    pins.set(d.i, pair)
  }
  const cls = portrait ? 'marker' + (picked ? ' selected' : '') : 'point'
  const { node, badge } = pair
  if (node.className !== cls) node.className = cls
  const more = count > 1 && picked
  badge.hidden = !more
  if (more) badge.textContent = '+' + (count - 1)
  node.hidden = false
  return pair
}
function draw() {
  applyView(current())
  const { W, H, u, v, cx, cy } = geo(),
    m = mobile()
  const center = baseLng(),
    left = cx + dx - u * (180 + center),
    top = cy + dy - v * 163
  const world = $('#world')
  world.style.visibility = zoom > 3 && streetReady ? 'hidden' : 'visible'
  // A fixed-size texture avoids allocating a city-scale CSS background.
  world.style.transform = `translate3d(${left}px,${top}px,0) scale(${(u * 360) / 2048},${(v * 360) / 2048})`
  $('#labels').style.setProperty(
    '--label-scale',
    `scale(${2048 / (u * 360)},${2048 / (v * 360)})`,
  )
  $('#labels').style.opacity = clamp(2.15 - zoom, 0, 1)
  streetView({ W, H, u, v, cx, cy }, center)
  const key = [W, H, u, v, selected, visible.map((d) => d.i).join(',')].join(
    '/',
  )
  // Pan by moving a single layer. Re-evaluate collisions only at a new scale.
  marksHost.style.transform = `translate3d(${dx}px,${dy}px,0)`
  if (lastLayoutKey === key) return
  lastLayoutKey = key
  const priority = [selected, ...highlights]
  const ordered = [...visible].sort(
    (a, b) =>
      (priority.includes(a.i) ? priority.indexOf(a.i) : 100) -
      (priority.includes(b.i) ? priority.indexOf(b.i) : 100),
  )
  const size = m ? 41 : Math.max(48, Math.min(W * 0.041, H * 0.076, 78))
  const main = [],
    minor = [],
    dots = [],
    used = new Set()
  const X = (d) => cx + u * (d.x - center),
    Y = (d) => cy + v * (17 - projected[d.i])
  const spread = clamp((1.82 - zoom) / 0.65, 0, 1)
  for (const d of ordered) {
    const hero = highlights.includes(d.i),
      picked = d.i === selected
    const ratio = spread * (W < 1100 || H < 650 ? 0.84 : 1)
    let [ox, oy] =
      hero && !m
        ? offsets[d.i].map((n) => n * ratio)
        : [0, m && d.i === 3 ? -14 * spread : 0]
    if (!m && d.i === 9) ox = -Math.min(W * 0.092, 110) * spread
    if (m && d.i === 44) ox = 24 * spread
    const x = X(d) + ox,
      y = Y(d) + oy,
      n = short(d).length
    const near = main.some(
      (p) =>
        Math.abs(p.x - x) < Math.max(size + 18, (p.n + n) * 6 + 11) &&
        Math.abs(p.y - y) < size + 32,
    )
    if (
      picked ||
      (!near && (hero || zoom > 1.38 || active() || visible.length < 15))
    )
      main.push({ d, x, y, n, ox, oy })
    else minor.push({ d, x: X(d), y: Y(d) })
  }
  function put({ d, x, y, ox = 0, oy = 0 }, portrait) {
    used.add(d.i)
    const picked = d.i === selected
    const count = picked
      ? visible.filter(
          (p) => Math.abs(X(p) - X(d)) < 32 && Math.abs(Y(p) - Y(d)) < 32,
        ).length
      : 0
    const { node, line } = markerFor(d, portrait, picked, count)
    node.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`
    line.hidden = Math.hypot(ox, oy) < size * 0.54
    if (!line.hidden) {
      line.style.transform = `translate3d(${x - ox}px,${y - oy}px,0) rotate(${Math.atan2(oy, ox)}rad)`
      line.style.width = Math.hypot(ox, oy) + 'px'
    }
  }
  for (const p of main) put(p, true)
  for (const p of minor) {
    if (
      main.some(
        (a) =>
          Math.hypot(a.x - p.x, a.y - p.y) < size * 0.59 ||
          (Math.abs(a.x - p.x) < a.n * 7 + 8 &&
            p.y > a.y &&
            p.y < a.y + size / 2 + 33),
      ) ||
      dots.some((a) => Math.hypot(a.x - p.x, a.y - p.y) < 11)
    )
      continue
    dots.push(p)
    put(p, false)
  }
  pins.forEach(({ node, line }, id) => {
    if (!used.has(id)) node.hidden = line.hidden = true
  })
}
function focusDirector(i, guided = false) {
  hidePeek()
  const old = selected
  selected = i
  if (old !== i) profile()
  measure()
  const d = D[i],
    { W, H, cx, cy, side, u, v } = geo()
  const x = u * (d.x - baseLng()) + dx + cx,
    y = v * (17 - projected[i]) + dy + cy
  const far = mobile() || x < side + 36 || x > W - 76 || y < 108 || y > H - 158
  let z = guided ? (mobile() ? 1.12 : 1.26) : Math.max(zoom, 1.1)
  if (far && zoom > 2.4) z = 1.55
  const weight = far || guided ? 1 : 0.17
  draw()
  fly(
    {
      x: dx * (1 - weight) - (d.x - baseLng()) * layout.sx * z * weight,
      y: dy * (1 - weight) - (17 - projected[i]) * layout.sy * z * weight,
      z,
    },
    far || guided ? 960 : 680,
    true,
  )
}
function shareButton(view, id) {
  return button(
    'share:' + view + ':' + id,
    '复制分享链接',
    icon('link'),
    'circle shareLink',
  )
}
async function copyPage(el, view, id) {
  const url = new URL(
    location.protocol === 'file:' ||
      ['127.0.0.1', 'localhost'].includes(location.hostname)
      ? 'https://cineatlas-world.pages.dev/'
      : location.href,
  )
  url.search = new URLSearchParams({ view, id })
  url.hash = ''
  try {
    await navigator.clipboard.writeText(url.href)
    const label = document.createElement('span')
    label.role = 'status'
    label.className = 'copyTip'
    label.textContent = '已复制链接'
    el.querySelector('.copyTip')?.remove()
    el.append(label)
    setTimeout(() => label.remove(), 1800)
  } catch {
    window.prompt('复制分享链接', url.href)
  }
}
function head(title, sub = '', extra = '') {
  return `<div class="bar"><div>${stack.length > 1 ? button('back', '返回', icon('back'), 'circle') : ''}<h2>${title}</h2></div>${extra}${button('close', '关闭', icon('close'), 'circle')}</div>${sub ? '<p class="sub">' + sub + '</p>' : ''}`
}
function switcher(key, items, current) {
  return (
    '<div class="switch">' +
    items
      .map(([id, t]) =>
        button(key + ':' + id, t, t, current === id ? 'active' : ''),
      )
      .join('') +
    '</div>'
  )
}
function dirTile(d) {
  return button(
    'director:' + d.i,
    d.name,
    `<img loading="lazy" src="assets/d${d.i}.jpg" alt=""><span><strong>${d.name}</strong><small>${d.country} · ${d.films.length} 部作品</small></span>`,
    'dirTile',
  )
}
function noResult(message) {
  return '<div class="empty">' + message + '</div>'
}
const grids = (list, type) =>
  list.length
    ? `<div class="${type}">${list.map((v) => (type === 'posters' ? tile(v, true) : dirTile(v))).join('')}</div>`
    : noResult('没有符合条件的条目')
const amount = (f) =>
  f.gross ? '$' + f.gross.toLocaleString('en-US') : '暂无记录'
const srcLink = (url, title) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`
function row(f, n) {
  const rank = n !== undefined
  return button(
    'movie:' + f.id,
    f.title,
    `${rank ? '<em>' + String(n + 1).padStart(2, '0') + '</em>' : ''}<img loading="lazy" src="assets/${f.poster}" alt=""><span><strong>${f.title}</strong><small>${f.year} · ${D[f.di].name}</small></span><b class="${rank && order === 'gross' ? 'money' : ''}">${rank && order === 'gross' ? amount(f) : icon('star') + f.score.toFixed(1)}</b>${icon('right')}`,
    'row',
  )
}
function show(type, arg) {
  hidePeek()
  collapse()
  stop()
  toolbar()
  if (type === 'search') query = ''
  if (modal.open && stack.length) {
    stack.at(-1).scroll = modal.scrollTop
    stack.at(-1).strip = modal.querySelector('.reel')?.scrollLeft || 0
  }
  stack.push({ type, arg })
  if (!modal.open) {
    modal.innerHTML = ''
    modal.className = type === 'saved' ? 'collection' : type
    modal.showModal()
  }
  render()
}
function closeSheet() {
  if (stack[0]?.type === 'welcome' || modal.classList.contains('welcome'))
    rememberIntroduction()
  stack = []
  if (modal.classList.contains('welcome')) leaveCover()
  modal.close()
  navState()
}
function navState() {
  $$('#nav button,header .saved').forEach((el) =>
    el.classList.toggle(
      'on',
      el.dataset.do === (stack[0]?.type || (network.open ? 'guide' : 'home')),
    ),
  )
}
function render() {
  navState()
  const { type, arg } = stack.at(-1)
  modal.className = type === 'saved' ? 'collection' : type
  let html = ''
  const subset = F.filter(matches)
  const condition = active()
    ? Object.values(filters).filter(Boolean).join(' · ')
    : '全部年代与地区'
  const reset = active()
    ? button('unfilter', '清除筛选', '清除筛选', 'ghost')
    : ''
  modal.removeAttribute('aria-labelledby')
  if (type === 'welcome') {
    html = introduction()
    modal.setAttribute('aria-labelledby', 'openingTitle')
  } else if (type === 'paths') html = guideIndex()
  else if (type === 'route') html = routePage(arg)
  else if (type === 'ties')
    html =
      head('创作联系', '每条记录都附有资料出处。点击导演或作品可继续浏览。') +
      linkCards(connections)
  else if (type === 'library') {
    html =
      head(
        '电影片库',
        condition +
          '　/　' +
          visible.length +
          ' 位导演 · ' +
          subset.length +
          ' 部电影',
        reset,
      ) +
      switcher(
        'lib',
        [
          ['directors', '导演'],
          ['films', '电影'],
          ['schools', '流派专题'],
          ['notes', '影评'],
        ],
        lib,
      )
    if (lib === 'notes') {
      const reviewed = subset
        .filter((f) => viewingNotes[f.id])
        .sort((a, b) => b.year - a.year)
      html += reviewed.length
        ? '<h3>精选短评 · ' +
          reviewed.length +
          '</h3>' +
          reviewed.map((f) => reviewCard(f)).join('')
        : noResult('当前筛选下暂无短评')
    } else if (lib === 'films')
      html += grids(
        subset.sort((a, b) => b.year - a.year),
        'posters',
      )
    else if (lib === 'schools') {
      html +=
        [...new Set(fields.style[2])]
          .map((t) => {
            const ds = visible.filter((d) => d.style === t)
            return ds.length
              ? button(
                  'school:' + t,
                  t,
                  '<span><strong>' +
                    t +
                    '</strong><small>' +
                    ds.slice(0, 4).map(short).join(' · ') +
                    '</small></span>' +
                    icon('right'),
                  'row schoolRow',
                )
              : ''
          })
          .join('') || noResult('没有匹配的专题')
    } else {
      if (!active())
        html +=
          '<div class="masterGrid">' +
          [3, 18, 5, 22]
            .map((i) =>
              button(
                'director:' + i,
                D[i].name,
                '<img src="assets/d' +
                  i +
                  '.jpg" alt=""><span>' +
                  short(D[i]) +
                  '</span>',
                'master',
              ),
            )
            .join('') +
          '</div>' +
          button(
            'school:法国新浪潮',
            '法国新浪潮专题',
            '<span>法国新浪潮　<small>8 位导演 · 从《四百击》到《绿光》</small></span>' +
              icon('right'),
            'wave',
          )
      html += grids(
        active()
          ? visible
          : visible.filter((d) => ![3, 18, 5, 22].includes(d.i)),
        'people',
      )
    }
  } else if (type === 'school') {
    const ds = D.filter((d) => d.style === arg),
      fs = ds.flatMap((d) => d.films).sort((a, b) => a.year - b.year)
    html = head(
      arg,
      ds.length + ' 位导演 · ' + fs.length + ' 部作品',
      button('bySchool:' + arg, '在地图筛选', '在地图筛选', 'ghost'),
    )
    if (arg === '法国新浪潮')
      html +=
        '<p class="sub">从巴黎街头出发。特吕弗把少年的出逃拍成一段长跑，戈达尔用跳切打断一场追逐。沿着这条线，还可以看到瓦尔达、雷乃与德米等左岸派导演对时间、记忆和音乐的探索。</p>'
    html +=
      graphBtn('school', fs[0]) +
      related(ds.map((d) => d.i)) +
      grids(ds, 'people') +
      '<h3>作品年表</h3>' +
      grids(fs, 'posters')
  } else if (type === 'rank') {
    const ranked = subset
      .filter((f) => f[order])
      .sort((a, b) => b[order] - a[order] || b.year - a.year)
    html =
      head(
        '排行榜',
        condition + '　/　片库内 ' + ranked.length + ' 部电影参与排名',
        reset,
      ) +
      switcher(
        'order',
        [
          ['score', 'IMDb 评分榜'],
          ['gross', '全球票房榜'],
        ],
        order,
      )
    html +=
      '<p class="sub">' +
      (order === 'gross'
        ? 'Box Office Mojo 公开记录，单位为美元，含重映。缺少记录的影片不参与排名，早期影片数据可能不完整。'
        : 'IMDb 评分采用十分制，按评分降序排列。相同分数按上映年份从近到远展示。') +
      '</p>'
    html += ranked.length
      ? ranked.map((f, i) => row(f, i)).join('')
      : noResult('当前筛选范围内暂无排名数据')
  } else if (type === 'director') {
    const d = D[arg],
      works = [...d.films].sort((a, b) => a.year - b.year)
    html =
      head(
        '导演档案',
        '',
        shareButton('director', d.i) + graphBtn('director', d.films[0]),
      ) +
      `<section class="directorFeature">
       <img src="assets/d${d.i}.jpg" alt="">
       <div class="profileCopy">
         <div class="sceneCredit">${d.country}<i></i>${d.city}</div>
         <h2>${d.name} ${favorite('d' + d.i)}</h2>
         <div class="orig">${d.en}</div>
         <div class="byline">${d.born}${d.born.length === 4 ? ' 年生' : ''} · ${button('school:' + d.style, d.style, d.style, 'schoolLink')}</div>
         <p>${d.bio}</p>
         ${button('locate:' + arg, '在地图中查看', icon('pin') + '地图定位', 'ghost')}
       </div>
      </section>` +
      reel(d) +
      related([d.i]) +
      `<h3>作品年表 · ${works.length} 部</h3>` +
      works.map((f) => row(f)).join('')
  } else if (type === 'movie') {
    const f = film(arg),
      d = D[f.di]
    html =
      head(
        '影片详情',
        '',
        shareButton('movie', f.id) +
          button('write', '写影评', '写影评', 'ghost'),
      ) +
      `<div class="feature"><img src="assets/${f.poster}" alt="${f.title}"><div><h2>${f.title} ${favorite(f.id)}</h2><div class="orig">${f.english}</div><p class="sub">${f.year} · ${f.tags.join(' / ')}</p><div class="stats"><div>IMDb 评分<strong>★ ${f.score.toFixed(1)}</strong></div><div>全球票房（美元）<strong>${amount(f)}</strong></div></div><p class="sources">${srcLink('https://www.imdb.com/title/' + f.id + '/', 'IMDb')} ${f.gross ? srcLink('https://www.boxofficemojo.com/title/' + f.id + '/', 'Box Office Mojo') : ''}</p></div></div>
  ${viewingNotes[f.id] ? '<section class="note"><h3>观影笔记 · 短评</h3><p>' + viewingNotes[f.id] + '</p></section>' : ''}${journal(f)}${graphBtn('movie', f)}${related([d.i], f)}<h3>导演</h3>${dirTile(d)}${d.films.length > 1 ? '<h3>同一导演的其他作品</h3>' : ''}` +
      (d.films.length > 1
        ? grids(
            d.films.filter((g) => g !== f),
            'posters',
          )
        : '')
  } else if (type === 'account') {
    html = sync.screen(arg)
  } else if (type === 'journal') {
    const mine = F.filter((f) => diary[f.id]?.score || diary[f.id]?.text).sort(
      (a, b) => diary[b.id].score - diary[a.id].score,
    )
    html =
      head('我的影评', '按个人评分排列') + sync.bar() +
      (mine.map((f) => reviewCard(f, diary[f.id])).join('') ||
        noResult('打开影片详情，写下第一条短评或评分。'))
  } else if (type === 'saved') {
    const ds = D.filter((d) => saved.has('d' + d.i)),
      fs = F.filter((f) => saved.has(f.id))
    html =
      head(
        '我的收藏',
        '',
        button('journal', '我的影评', '我的影评', 'ghost'),
      ) +
      sync.bar() +
      (ds.length
        ? '<h3>导演 · ' + ds.length + '</h3>' + grids(ds, 'people')
        : '') +
      (fs.length
        ? '<h3>电影 · ' + fs.length + '</h3>' + grids(fs, 'posters')
        : '')
    if (!ds.length && !fs.length)
      html +=
        noResult('点击导演或影片旁的书签，就可以在这里找到他们。') +
        button('close', '返回地图', '返回地图', 'primary')
  } else if (type === 'search') {
    html =
      head('搜索') +
      '<label class="query">' +
      icon('search') +
      '<input type="search" placeholder="试试「法国 新浪潮」或「日本 1950年代」" aria-label="搜索内容"></label><div id="results"></div>'
  } else if (type === 'group') {
    html =
      head('附近的导演', '选择一位导演，在地图中查看代表作品。') +
      '<div class="people">' +
      arg.map((d) => dirTile(d).replace('director:', 'pickGroup:')).join('') +
      '</div>'
  } else if (type === 'info') {
    html =
      head(
        '关于 CineAtlas',
        '',
        button('begin:welcome', '重看首页介绍', '首页介绍', 'ghost'),
      ) +
      `<section class="about"><h3>世界电影地图</h3><p>收录 ${D.length} 位导演的 ${F.length} 部精选电影。本版以 IMDb 7.0 分为初筛下限，结合代表性和专题选片。每部电影均有短评。每位导演只标一个与其生平或创作相关的城市，位置仅作索引。为避免重叠，部分肖像略有偏移。点选肖像查看作品，放大地图可展开更多导演。</p><p>国家与地区按导演关联的电影文化归类，流派包括电影运动与创作风格，作品主题为编辑标签。年代按作品首次公映或影展首映年份整理，点选已选年代可取消。</p><h3>数据与图像</h3><p>评分来自 ${srcLink('https://developer.imdb.com/non-commercial-datasets/', 'IMDb 数据集')}。票房来自 ${srcLink('https://www.boxofficemojo.com/', 'Box Office Mojo')}，仅统计片库内已有公开记录的影片，未调整通胀。数据为 2026 年 12 月采集的静态快照。未查到或未核实的票房不参与排名。</p><p>人像来自 ${srcLink('https://www.themoviedb.org/', 'TMDB')}，海报来自 MetaHub，作品英文名参考 Cinemeta。地图采用 ${srcLink('https://www.naturalearthdata.com/', 'Natural Earth')} 地形及城市数据，灯光为示意效果。地图不表示任何边界立场。</p><p>仅用于个人学习与非商业展示。影片海报与导演肖像版权归原权利人所有。</p></section>`
  }
  modal.innerHTML = html
  if (!reduceMotion.matches) {
    const rows = modal.querySelectorAll(
      '.master,.row,.dirTile,.tile,.feature,.note,.stop,.routeCard,.reviewCard,.tie',
    )
    Array.from(rows)
      .slice(0, 12)
      .forEach((r, i) =>
        r.animate(
          [
            { opacity: 0, transform: 'translateY(9px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: 340,
            delay: Math.min(i, 7) * 22,
            easing: 'cubic-bezier(.18,.8,.25,1)',
            fill: 'backwards',
          },
        ),
      )
  }
  if (type === 'welcome') coverGestures()
  if (type === 'welcome')
    modal
      .querySelector('.enter')
      .focus({ preventScroll: true, focusVisible: false })
  if (type === 'director') bindReel()
  if (type === 'movie') sync.bindJournal(arg)
  if (type === 'account') sync.bind(arg)
  modal.scrollTop = stack.at(-1).scroll || 0
  if (type === 'search') {
    const input = modal.querySelector('input')
    input.value = query
    input.oninput = () => {
      query = input.value
      modal.scrollTop = 0
      searchResults()
    }
    searchResults()
    input.focus({ preventScroll: true })
    modal.scrollTop = stack.at(-1).scroll || 0
  }
}
function goBack() {
  stack.pop()
  if (stack.length) render()
  else closeSheet()
}
function setFilter(key, value) {
  stop()
  filters[key] = value
  stopMotion()
  refresh()
  resetCamera()
  if (selected !== null && (mobile() || innerWidth < 1050))
    focusDirector(selected, true)
}
canvas.ondblclick = (e) => {
  if (!e.target.closest('button') && !preventClick && e.clientX >= layout.rail)
    scale(1.8, e.clientX, e.clientY - canvas.getBoundingClientRect().top)
}
function play() {
  if (playing) {
    stop()
    toolbar()
    return
  }
  const span = decades.filter((y) =>
    F.some(
      (f) =>
        Math.floor(f.year / 10) * 10 === y &&
        (!filters.country || D[f.di].country === filters.country) &&
        (!filters.style || D[f.di].style === filters.style) &&
        (!filters.theme || f.tags.includes(filters.theme)),
    ),
  )
  if (!span.length) return notice('请先清除筛选')
  let idx = span.indexOf(+filters.year)
  function step() {
    idx = (idx + 1) % span.length
    filters.year = String(span[idx])
    refresh()
    if (selected !== null) focusDirector(selected, true)
  }
  playing = setInterval(step, 3500)
  step()
}
let preventClick = false
document.addEventListener('click', (e) => {
  if (
    e.detail &&
    canvas.contains(e.target) &&
    (preventClick || (layout.rail && e.clientX < layout.rail))
  )
    return
  if (
    e.detail &&
    Date.now() < ignoreSwipeClick &&
    $('#spot').contains(e.target)
  )
    return
  const el = e.target.closest('[data-do]')
  if (!el) {
    if (!popup.contains(e.target)) collapse()
    return
  }
  const [act, arg, val] = el.dataset.do.split(':')
  if (!['filter', 'theme'].includes(act)) collapse()
  if (!['play', 'save'].includes(act) && playing) {
    stop()
    toolbar()
  }
  if (el.matches('.coverLinks .enter') && network.open) graphClose()
  if (graphActions(act, arg, val)) return
  if (
    [
      'home',
      'set',
      'year',
      'clear',
      'random',
      'locate',
      'pick',
      'next',
      'prev',
    ].includes(act)
  )
    pinnedFilm = ''
  switch (act) {
    case 'share':
      copyPage(el, arg, val)
      break
    case 'still':
      changeCover(arg)
      break
    case 'home':
      clearAll()
      selected = 3
      refresh()
      break
    case 'begin':
      closeSheet()
      show(arg)
      break
    case 'close':
      closeSheet()
      break
    case 'back':
      goBack()
      break
    case 'filter':
      menu(arg, el)
      break
    case 'set':
      setFilter(arg, val)
      break
    case 'clear':
    case 'unfilter':
      clearAll()
      refresh()
      if (modal.open) render()
      break
    case 'year':
      setFilter('year', filters.year === arg ? '' : arg)
      break
    case 'play':
      play()
      break
    case 'dismiss':
      selected = null
      stopMotion()
      measure()
      profile()
      draw()
      break
    case 'pick': {
      const d = D[arg],
        { u, v } = geo()
      const nearby = visible.filter(
        (p) =>
          Math.abs(p.x - d.x) * u < 32 &&
          Math.abs(project(p.y) - project(d.y)) * v < 32,
      )
      if (d.i === selected) {
        if (nearby.length > 1) show('group', nearby)
        else show('director', arg)
      } else focusDirector(d.i)
      break
    }
    case 'pickGroup':
      closeSheet()
      focusDirector(+arg)
      break
    case 'locate':
      closeSheet()
      if (!results(D[arg]).length) {
        clearAll()
        refresh()
      }
      focusDirector(+arg)
      break
    case 'prev':
    case 'next': {
      const idx = visible.findIndex((d) => d.i === selected)
      if (visible.length)
        focusDirector(
          visible[
            (idx + (act === 'prev' ? -1 : 1) + visible.length) % visible.length
          ].i,
          true,
        )
      break
    }
    case 'random': {
      const others = visible.filter((d) => d.i !== selected)
      if (others.length)
        focusDirector(others[Math.floor(Math.random() * others.length)].i, true)
      else if (visible.length) focusDirector(visible[0].i)
      else notice('当前没有匹配的导演')
      break
    }
    case 'theme':
      layerMenu(el)
      break
    case 'color':
      if (document.body.classList.contains('day') === (arg === 'day')) break
      document.body.classList.toggle('day', arg === 'day')
      if (streetMap) {
        streetReady = false
        streetMap.setStyle(
          baseStyles[document.body.classList.contains('day') ? 'day' : 'night'],
          { diff: false },
        )
      }
      draw()
      break
    case 'plus': {
      const d = D[selected],
        { cx, cy, u, v, W, H, side } = geo()
      if (d) {
        const x = cx + dx + u * (d.x - baseLng()),
          y = cy + dy + v * (17 - project(d.y))
        if (x >= side && x <= W && y > 0 && y < H - 90) {
          scale(1.6, x, y)
          break
        }
      }
      scale(1.6)
      break
    }
    case 'minus':
      if ((targetView?.z ?? zoom) <= 1.61 && (targetView?.z ?? zoom) > 1)
        resetCamera()
      else scale(1 / 1.6)
      break
    case 'center':
      resetCamera()
      break
    case 'full':
      if (document.fullscreenElement) document.exitFullscreen()
      else if (document.documentElement.requestFullscreen)
        document.documentElement
          .requestFullscreen()
          .catch(() => notice('浏览器未允许全屏'))
      else document.body.classList.toggle('immersive')
      break
    case 'save':
      sync.favorite(arg, el)
      break
    case 'bySchool':
      closeSheet()
      clearAll()
      setFilter('style', arg)
      break
    case 'write': {
      const panel = modal.querySelector('details')
      panel.open = true
      panel.querySelector('textarea').focus({ preventScroll: true })
      panel.scrollIntoView({
        block: 'center',
        behavior: reduceMotion.matches ? 'instant' : 'smooth',
      })
      break
    }
    case 'example':
      query = arg
      modal.querySelector('input').value = arg
      searchResults()
      break
    case 'lib':
      lib = arg
      render()
      break
    case 'reel': {
      const strip = modal.querySelector('.reel')
      if (strip.children.length < 2) break
      const offset = strip.children[1].offsetLeft - strip.children[0].offsetLeft
      strip.scrollBy({
        left: offset * Number(arg),
        behavior: reduceMotion.matches ? 'instant' : 'smooth',
      })
      break
    }
    case 'order':
      order = arg
      render()
      break
    default:
      show(act, arg)
  }
})
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  goBack()
})
modal.addEventListener('click', (e) => {
  const r = modal.getBoundingClientRect()
  if (
    e.target === modal &&
    (e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom)
  )
    closeSheet()
})
document.addEventListener('keydown', (e) => {
  if (modal.open && modal.classList.contains('welcome')) {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      changeCover(e.key === 'ArrowLeft' ? 'prev' : 'next')
      return
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      closeSheet()
      show('search')
      return
    }
  }
  if (e.key === 'Escape' && network.open && !modal.open && !openMenu) {
    graphClose()
    return
  }
  if (e.key === 'Escape') collapse()
  if (
    network.open &&
    !modal.open &&
    ['ArrowLeft', 'ArrowRight'].includes(e.key) &&
    !e.target.closest('select,input')
  ) {
    const n = network.items.length
    if (n) {
      e.preventDefault()
      stop()
      network.edge = (network.edge + (e.key === 'ArrowLeft' ? -1 : 1) + n) % n
      toolbar()
      inspectEdge()
    }
    return
  }
  if (
    !modal.open &&
    !openMenu &&
    e.target !== canvas &&
    ['ArrowLeft', 'ArrowRight'].includes(e.key) &&
    visible.length
  ) {
    e.preventDefault()
    const dir = e.key === 'ArrowLeft' ? -1 : 1
    focusDirector(
      visible[
        (visible.findIndex((d) => d.i === selected) + dir + visible.length) %
          visible.length
      ].i,
      true,
    )
    return
  }
  if (!modal.open && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    show('search')
  }
  if (modal.open || e.target !== canvas) return
  if (e.key.startsWith('Arrow')) {
    dx += { ArrowLeft: 50, ArrowRight: -50 }[e.key] || 0
    dy += { ArrowDown: -50, ArrowUp: 50 }[e.key] || 0
    stopMotion()
    draw()
  }
  if (e.key === '+' || e.key === '-') scale(e.key === '+' ? 1.3 : 1 / 1.3)
})
// The strip is finite and keeps its position when returning from a film.
function reel(d) {
  return `<div class="reelHead"><h3>代表作品</h3><div>${button('reel:-1', '前一张海报', icon('back'), 'circle')}${button('reel:1', '后一张海报', icon('right'), 'circle')}</div></div>
 <div class="reel" tabindex="0" aria-label="横向浏览代表作品">${d.films.map((f) => tile(f)).join('')}</div>`
}
function bindReel() {
  const strip = modal.querySelector('.reel')
  if (!strip) return
  const [back, next] = modal.querySelectorAll('.reelHead .circle')
  let hold,
    drag = false,
    frame = 0
  const update = () => {
    const limit = strip.scrollWidth - strip.clientWidth
    back.disabled = strip.scrollLeft < 2
    next.disabled = limit - strip.scrollLeft < 2
    back.parentElement.hidden = limit < 2
    strip.classList.toggle('fadeL', !back.disabled)
    strip.classList.toggle('fadeR', !next.disabled)
    if (!reduceMotion.matches) {
      const mid = strip.scrollLeft + strip.clientWidth / 2
      for (const tile of strip.children) {
        const distance = clamp(
          (tile.offsetLeft + tile.offsetWidth / 2 - mid) / strip.clientWidth,
          -0.7,
          0.7,
        )
        tile.style.setProperty('--bend', distance * 12 + 'deg')
        tile.style.setProperty('--drop', distance ** 2 * 45 + 'px')
      }
    }
  }
  strip.scrollLeft = stack.at(-1).strip || 0
  strip.onscroll = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(update)
  }
  strip.onpointerdown = (e) => {
    drag = false
    if (e.pointerType === 'mouse' && e.button === 0)
      hold = { x: e.clientX, pos: strip.scrollLeft }
  }
  strip.ondragstart = (e) => e.preventDefault()
  strip.onpointermove = (e) => {
    if (!hold || !e.buttons) return
    const dist = hold.x - e.clientX
    if (!drag && Math.abs(dist) < 5) return
    strip.setPointerCapture(e.pointerId)
    drag = true
    strip.classList.add('held')
    strip.scrollLeft = hold.pos + dist
  }
  strip.onpointerup = strip.onpointercancel = () => {
    strip.classList.remove('held')
    hold = null
  }
  strip.addEventListener(
    'click',
    (e) => {
      if (drag && e.detail) {
        e.stopPropagation()
        drag = false
      }
    },
    true,
  )
  strip.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      ;(e.key === 'ArrowLeft' ? back : next).click()
    }
  }
  update()
}

// The compact director rail is a separate touch target from the map.
const spot = $('#spot')
let swipe = null,
  ignoreSwipeClick = 0
spot.addEventListener('pointerdown', (e) => {
  if (!mobile() || e.pointerType === 'mouse' || visible.length < 2) return
  swipe = { x: e.clientX, y: e.clientY, id: e.pointerId }
})
spot.addEventListener('pointermove', (e) => {
  if (!swipe || e.pointerId !== swipe.id) return
  const diff = e.clientX - swipe.x
  if (Math.abs(diff) < 9 || Math.abs(diff) < Math.abs(e.clientY - swipe.y))
    return
  spot.setPointerCapture(e.pointerId)
  spot.style.translate = clamp(diff * 0.32, -64, 64) + 'px'
})
function endSwipe(e) {
  if (!swipe || e.pointerId !== swipe.id) return
  const dx = e.clientX - swipe.x,
    dy = e.clientY - swipe.y
  swipe = null
  spot.style.translate = ''
  if (
    e.type === 'pointercancel' ||
    Math.abs(dx) < 40 ||
    Math.abs(dx) < Math.abs(dy) * 1.25
  )
    return
  ignoreSwipeClick = Date.now() + 420
  const dir = dx < 0 ? 1 : -1
  const idx = visible.findIndex((d) => d.i === selected)
  focusDirector(visible[(idx + dir + visible.length) % visible.length].i, true)
}
window.addEventListener('pointerup', endSwipe)
window.addEventListener('pointercancel', endSwipe)
const pointers = new Map()
let origin, pinch, velocity
function finger(e) {
  return { x: e.clientX, y: e.clientY - canvas.getBoundingClientRect().top }
}
function pair() {
  const [a, b] = pointers.values()
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    span: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
  }
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0 || pointers.size >= 2) return
  if (
    layout.rail &&
    e.clientX < layout.rail &&
    e.clientY > canvas.getBoundingClientRect().top
  ) {
    collapse()
    return
  }
  stopMotion()
  collapse()
  hidePeek()
  preventClick = false
  const p = finger(e)
  pointers.set(e.pointerId, p)
  origin = { ...p, dx, dy }
  velocity = { x: 0, y: 0, t: performance.now() }
  if (pointers.size === 2) {
    pinch = pair()
    preventClick = true
  }
}
canvas.ondragstart = (e) => e.preventDefault()
window.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return
  const p = finger(e)
  pointers.set(e.pointerId, p)
  if (pointers.size === 2) {
    const n = pair(),
      z = bounded({ x: dx, y: dy, z: (zoom * n.span) / pinch.span }).z
    const { cx, cy } = layout
    applyView({
      x: n.x - cx - ((pinch.x - cx - dx) * z) / zoom,
      y: n.y - cy - ((pinch.y - cy - dy) * z) / zoom,
      z,
    })
    pinch = n
    preventClick = true
    velocity.x = velocity.y = 0
    scheduleDraw()
    return
  }
  const ax = p.x - origin.x,
    ay = p.y - origin.y
  if (!preventClick && Math.hypot(ax, ay) < 5) return
  if (!canvas.classList.contains('drag')) {
    canvas.setPointerCapture(e.pointerId)
    canvas.classList.add('drag')
  }
  preventClick = true
  const oldX = dx,
    oldY = dy,
    t = performance.now(),
    ms = Math.max(t - velocity.t, 6)
  applyView({ x: origin.dx + ax, y: origin.dy + ay, z: zoom })
  velocity = {
    x: ((dx - oldX) / ms) * 0.55 + velocity.x * 0.45,
    y: ((dy - oldY) / ms) * 0.55 + velocity.y * 0.45,
    t,
  }
  scheduleDraw()
})
function release(e) {
  if (!pointers.delete(e.pointerId)) return
  if (pointers.size) {
    origin = { ...pointers.values().next().value, dx, dy }
    return
  }
  canvas.classList.remove('drag')
  if (
    preventClick &&
    e.type === 'pointerup' &&
    !reduceMotion.matches &&
    performance.now() - velocity.t < 75
  ) {
    const x = dx + clamp(velocity.x * 118, -330, 330),
      y = dy + clamp(velocity.y * 118, -300, 300)
    if (Math.hypot(x - dx, y - dy) > 4) fly({ x, y, z: zoom }, 450)
  }
}
window.addEventListener('pointerup', release)
window.addEventListener('pointercancel', release)
window.addEventListener('blur', () => {
  pointers.clear()
  canvas.classList.remove('drag')
  hidePeek()
})
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    if (pointers.size) return
    hidePeek()
    const { x, y } = finger(e)
    if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      stopMotion()
      dx -= e.deltaX
      dy -= e.deltaY
      scheduleDraw()
      return
    }
    const delta =
      e.deltaY * (e.deltaMode ? 16 : 1) * (e.ctrlKey ? 0.009 : 0.0027)
    scale(Math.exp(-clamp(delta, -0.35, 0.35)), x, y, 180)
  },
  { passive: false },
)
window.addEventListener('resize', () => {
  const old = layout
  collapse()
  stopMotion()
  hidePeek()
  measure()
  if (Math.abs(old.W - layout.W) > 120) {
    dx = dy = 0
    zoom = 1
  } else {
    dx *= layout.sx / old.sx
    dy *= layout.sy / old.sy
  }
  draw()
})
const peek = $('#peek')
let peekTimer
function hidePeek() {
  clearTimeout(peekTimer)
  peek.classList.remove('shown')
}
marksHost.addEventListener('pointerover', (e) => {
  const b = e.target.closest('.marker,.point')
  if (
    !b ||
    e.clientX < layout.rail ||
    b.contains(e.relatedTarget) ||
    e.pointerType !== 'mouse' ||
    pointers.size ||
    tween ||
    mobile()
  )
    return
  hidePeek()
  peekTimer = setTimeout(() => {
    if (!b.matches(':hover') || b.hidden || modal.open || openMenu) return
    const d = D[+b.dataset.do.split(':')[1]],
      r = b.getBoundingClientRect()
    const x = clamp(r.left + r.width / 2, layout.side + 94, innerWidth - 104)
    const top = r.top - canvas.getBoundingClientRect().top
    peek.innerHTML =
      '<div>' +
      results(d)
        .slice(0, 3)
        .map((f, i) => `<img style="--i:${i}" src="assets/${f.poster}" alt="">`)
        .join('') +
      '</div><span>' +
      d.city +
      '　·　' +
      results(d).length +
      ' 部作品</span>'
    peek.style.left = x + 'px'
    peek.style.top = (top > 200 ? top - 148 : top + r.height + 42) + 'px'
    peek.classList.add('shown')
  }, 320)
})
marksHost.addEventListener('pointerout', (e) => {
  const b = e.target.closest('button')
  if (b && !b.contains(e.relatedTarget)) hidePeek()
})
function layerMenu(btn) {
  if (openMenu === 'theme') return collapse()
  collapse()
  openMenu = 'theme'
  const day = document.body.classList.contains('day')
  popup.innerHTML = [
    ['night', '银幕夜景'],
    ['day', '雾灰日景'],
  ]
    .map(([key, name]) =>
      button(
        'color:' + key,
        name,
        '<span></span>' + name,
        'swatch ' + key + ((key === 'day') === day ? ' active' : ''),
      ),
    )
    .join('')
  popup.hidden = false
  const r = btn.getBoundingClientRect()
  popup.style.left = Math.max(6, r.left - popup.offsetWidth - 10) + 'px'
  popup.style.top =
    Math.max(6, Math.min(innerHeight - popup.offsetHeight - 12, r.top - 25)) +
    'px'
  btn.setAttribute('aria-expanded', 'true')
}
function trackPointer(e) {
  const el = e.target.closest('.tile,.master,.photo,.pill,.decade')
  if (!el || e.pointerType !== 'mouse' || reduceMotion.matches) return
  const r = el.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width,
    y = (e.clientY - r.top) / r.height
  el.style.setProperty('--mx', x * 100 + '%')
  el.style.setProperty('--tilt', (x - 0.5) * 10 + 'deg')
  el.style.setProperty('--lift', (y - 0.5) * -9 + 'deg')
  el.style.setProperty('--shift', (x - 0.5) * -8 + 'px')
}
document.addEventListener('pointermove', trackPointer, { passive: true })
sync.init()
measure()
refresh()
navState()

let firstVisit = true
try {
  firstVisit = !localStorage.getItem('cineatlas-welcome-11')
} catch {}
const entry = new URLSearchParams(location.search)
const requested = entry.get('id')
if (entry.get('view') === 'saved') show('saved')
else if (entry.get('view') === 'movie' && film(requested)) {
  selected = film(requested).di
  pinnedFilm = requested
  refresh()
  show('movie', requested)
} else if (
  entry.get('view') === 'director' &&
  D.some((d) => String(d.i) === requested)
) {
  selected = Number(requested)
  refresh()
  show('director', selected)
} else if (entry.get('view') === 'history') {
  const target = film(entry.get('film'))
  if (target) graphOpen('movie', target.id)
  else graphOpen()
} else if (
  entry.get('view') === 'home' ||
  (firstVisit && entry.get('view') !== 'map')
)
  show('welcome')
