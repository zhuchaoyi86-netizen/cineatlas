// A local graph, projected by filmmaker, film or movement. The edges always
// refer to the original pair; a style label never implies a whole-school debt.
const network = {
  open: false,
  mode: 'director',
  id: '',
  year: '',
  page: 0,
  edge: 0,
  trail: [],
  items: [],
}
const decadeOf = (f) => String(Math.floor(f.year / 10) * 10)
const edgeKey = (c, i) =>
  [c.film, c.companion]
    .filter(Boolean)
    .map(film)
    .find((f) => f.di === i)
const graphFilm = (c, i) => edgeKey(c, i) || D[i].films[0]
const graphLabels = { director: '导演', movie: '作品', school: '流派' }
const graphName = (f, mode) =>
  mode === 'director'
    ? short(D[f.di])
    : mode === 'movie'
      ? f.title
      : D[f.di].style
const graphBtn = (mode, f) =>
  button(
    'graph:' + mode + ':' + f.id,
    '查看影史关系图',
    icon('guide') + '关系图',
    'ghost graphBtn',
  )
function neighbours(f, mode) {
  const center = D[f.di]
  const candidates = []
  const group = (d) =>
    mode === 'school' ? d.style === center.style : d === center
  for (const c of connections) {
    if (mode === 'movie' && ![c.film, c.companion].includes(f.id)) continue
    const incoming = group(D[c.b])
    const outgoing = group(D[c.a]) && f.di !== c.b
    if (!outgoing && !incoming) continue
    const other = outgoing ? c.b : c.a
    const otherFilm = graphFilm(c, other)
    // A film-to-film arrow is only shown when both films are identified.
    if (mode === 'movie' && !edgeKey(c, other)) continue
    const edge = { ...c, other: otherFilm, outgoing }
    if (mode === 'movie' && c.label === '流派启发')
      Object.assign(edge, { kind: 'parallel', label: '流派对读' })
    candidates.push(edge)
  }
  const priority = { influence: 0, exchange: 1, parallel: 2 }
  candidates.sort(
    (a, b) =>
      Number([b.film, b.companion].includes(f.id)) -
        Number([a.film, a.companion].includes(f.id)) ||
      priority[a.kind] - priority[b.kind],
  )
  const groups = new Map()
  const groupID = (g) =>
    mode === 'school' ? D[g.di].style : mode === 'movie' ? g.id : g.di
  for (const e of candidates) {
    const k = groupID(e.other)
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(e)
  }
  const edges = Array.from(groups.values(), (options) => ({
    ...options[0],
    options,
  }))
  const seen = new Set(groups.keys())
  const suggest = (g, label, body, route) => {
    if (seen.has(groupID(g)) || group(D[g.di]) || edges.length >= 4) return
    seen.add(groupID(g))
    edges.push({
      a: f.di,
      b: g.di,
      kind: 'parallel',
      label,
      body,
      film: f.id,
      companion: g.id,
      other: g,
      route,
      outgoing: true,
    })
  }
  // Thematic paths and shared tags are editorial comparisons, never sources.
  for (const r of routes) {
    const s = r.stops.find((s) => s.film === f.id)
    if (!s) continue
    for (const stop of r.stops) {
      const g = film(stop.film)
      suggest(
        g,
        '主题对读',
        '「' + r.title + '」 · ' + s.comment + stop.comment,
        r.id,
      )
    }
  }
  const shared = (g) => g.tags.filter((tag) => f.tags.includes(tag))
  const pool = F.filter(
    (g) => D[g.di].country !== center.country && shared(g).length,
  )
  pool.sort(
    (a, b) =>
      shared(b).length - shared(a).length ||
      Number(decadeOf(a) === decadeOf(f)) -
        Number(decadeOf(b) === decadeOf(f)) ||
      b.score - a.score,
  )
  for (const g of pool) {
    suggest(
      g,
      '同题对读',
      '两片都涉及「' +
        shared(g).join('、') +
        '」。' +
        viewingNotes[f.id].split('。')[0] +
        '。' +
        viewingNotes[g.id].split('。')[0] +
        '。',
    )
  }
  // Same-period recommendations stay explicitly undirected.
  if (edges.length < 3) {
    const nearby = F.filter((g) => D[g.di].country !== center.country).sort(
      (a, b) => Math.abs(a.year - f.year) - Math.abs(b.year - f.year),
    )
    for (const g of nearby) {
      if (edges.length >= 3) break
      const years = Math.abs(f.year - g.year)
      suggest(
        g,
        years < 10 ? '同期对读' : '跨代对读',
        '从' +
          f.year +
          '年的《' +
          f.title +
          '》看到' +
          g.year +
          '年的《' +
          g.title +
          '》。' +
          viewingNotes[g.id].split('。')[0] +
          '。两片按上映时间与不同地区配对。',
      )
    }
  }
  // The work itself can be unique, so also offer the director's other films.
  if (mode === 'movie' && edges.length < 4) {
    for (const g of center.films) {
      if (g === f || edges.length >= 4) continue
      edges.push({
        a: f.di,
        b: f.di,
        kind: 'parallel',
        label: '同一导演',
        body: viewingNotes[g.id],
        film: f.id,
        companion: g.id,
        other: g,
        outgoing: true,
      })
    }
  }
  return edges
}
function graphSnapshot() {
  const { id, mode, page, edge, year } = network
  return { id, mode, page, edge, year, variant: network.items[edge]?.body }
}
function graphOpen(mode, id) {
  if (modal.open) closeSheet()
  stop()
  collapse()
  stopMotion()
  hidePeek()
  if (!network.open) {
    const d = D[selected] || curated[0]
    const initial =
      results(d).find((f) => f.id === pinnedFilm) || results(d)[0] || d.films[0]
    network.trail = []
    network.open = true
    document.body.classList.add('historyOpen')
    $('#history').hidden = false
    for (const el of $$('#canvas,#spot,#toolbar,.tools')) el.inert = true
    const resume =
      !mode &&
      network.id &&
      film(network.id).di === d.i &&
      matches(film(network.id)) &&
      (!pinnedFilm || pinnedFilm === network.id)
    if (resume) {
      network.year = filters.year
      renderGraph()
      return
    }
    network.id = ''
    graphSet(
      id || initial.id,
      mode || 'director',
      id ? decadeOf(film(id)) : filters.year,
    )
  } else if (id) graphSet(id, mode)
}
function graphSet(
  id,
  mode = network.mode,
  year = decadeOf(film(id)),
  memorize = true,
) {
  if (
    memorize &&
    network.id &&
    (id !== network.id || mode !== network.mode || year !== network.year)
  ) {
    network.trail.push(graphSnapshot())
    if (network.trail.length > 50) network.trail.shift()
  }
  Object.assign(network, { id, mode, year, page: 0, edge: 0 })
  renderGraph()
}
function graphClose() {
  stop()
  collapse()
  network.open = false
  if (!reduceMotion.matches)
    $('#canvas').animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 400 })
  document.body.classList.remove('historyOpen')
  $('#history').hidden = true
  for (const el of $$('#canvas,#spot,#toolbar,.tools')) el.inert = false
  toolbar()
  navState()
}
function locateFilm(id, period = true) {
  const f = film(id)
  if (modal.open) closeSheet()
  if (network.open) graphClose()
  for (const key in filters) filters[key] = ''
  filters.year = period ? decadeOf(f) : ''
  selected = f.di
  pinnedFilm = id
  refresh()
  focusDirector(f.di, true)
}
function graphYear(year, auto = false) {
  if (!year) {
    graphSet(network.id, network.mode, '', !auto)
    return
  }
  const list = F.filter((f) => decadeOf(f) === year)
  if (!list.length) return
  const current = film(network.id)
  const hit =
    list.find((f) => f.id === network.id) ||
    list.find((f) => f.di === current.di) ||
    list.find((f) =>
      connections.some(
        (c) => [c.film, c.companion].includes(f.id) && c.kind === 'influence',
      ),
    ) ||
    list[0]
  graphSet(hit.id, network.mode, year, !auto)
}
function graphPlay() {
  if (playing) {
    stop()
    toolbar()
    return
  }
  const years = decades
    .map(String)
    .filter((y) => F.some((f) => decadeOf(f) === y))
  let i = years.indexOf(network.year || decadeOf(film(network.id)))
  const step = () => {
    i = (i + 1) % years.length
    graphYear(years[i], true)
  }
  playing = setInterval(step, 5200)
  step()
}
function graphActions(act, arg, val) {
  if (
    act === 'graph' ||
    act === 'guide' ||
    (act === 'begin' && arg === 'guide')
  ) {
    if (act === 'graph') graphOpen(arg, val)
    else graphOpen()
    return true
  }
  if (act === 'chain') {
    const e = connections[+arg]
    graphOpen('director', graphFilm(e, e.a).id)
    const all = neighbours(film(network.id), 'director')
    const pos = all.findIndex((x) => x.other.di === e.b)
    const per = mobile() || innerHeight < 675 ? 4 : 6
    if (pos >= 0) {
      network.page = Math.floor(pos / per)
      network.edge = pos % per
      renderGraph()
      const item = network.items[network.edge]
      if (item.options)
        graphActions(
          'alternate',
          item.options.findIndex(
            (v) => v.film === e.film && v.label === e.label,
          ),
        )
    }
    return true
  }
  if (act === 'onmap') {
    locateFilm(arg)
    return true
  }
  if (!network.open) return false
  if (['locate', 'bySchool'].includes(act)) {
    graphClose()
    return false
  }
  switch (act) {
    case 'home':
      locateFilm(network.id, Boolean(network.year))
      break
    case 'exitGraph':
      graphClose()
      break
    case 'graphBack':
      if (network.trail.length) {
        const { variant, ...previous } = network.trail.pop()
        Object.assign(network, previous)
        renderGraph(variant)
      }
      break
    case 'dimension':
      graphSet(network.id, arg, network.year)
      break
    case 'inspect':
      network.edge = +arg
      inspectEdge()
      if (mobile()) {
        const panel = $('#history')
        const visible =
          panel.getBoundingClientRect().bottom -
          $('#inspector').getBoundingClientRect().top
        if (visible < 195)
          panel.scrollBy({
            top: 195 - visible,
            behavior: reduceMotion.matches ? 'instant' : 'smooth',
          })
      }
      break
    case 'alternate': {
      const item = network.items[network.edge]
      Object.assign(item, item.options[+arg])
      $('#history .graphStage').innerHTML = graphStage(
        network.items,
        film(network.id),
      )
      inspectEdge()
      break
    }
    case 'graphPage':
      network.page = +arg
      network.edge = 0
      renderGraph()
      break
    case 'year':
      graphYear(network.year === arg ? '' : arg)
      break
    case 'set':
      if (arg !== 'year') return false
      graphYear(val)
      break
    case 'play':
      graphPlay()
      break
    default:
      return false
  }
  return true
}
function historyNode(f, center, mode, edgeIndex) {
  const d = D[f.di],
    sameStyle =
      !center && mode === 'school' && d.style === D[film(network.id).di].style
  const title = sameStyle ? '流派内部' : graphName(f, mode)
  const sub =
    mode === 'movie' ? short(d) : mode === 'school' ? short(d) : d.country
  const caption =
    mode === 'movie' ? d.country : mode === 'school' ? d.country : f.year
  const image =
    mode === 'movie' ? 'assets/' + f.poster : 'assets/d' + f.di + '.jpg'
  const action = center
    ? mode === 'movie'
      ? 'movie:' + f.id
      : mode === 'director'
        ? 'director:' + d.i
        : 'school:' + d.style
    : 'graph:' + (sameStyle ? 'director' : mode) + ':' + f.id
  const target = center ? '打开档案' : '以此为中心'
  return `<div data-subject="${mode === 'movie' ? f.id : mode === 'school' ? d.style : d.i}" class="vertex ${center ? 'hub' : ''} ${mode}" ${center ? '' : 'data-edge="' + edgeIndex + '"'}>${button(
    action,
    title + ' · ' + target,
    '<span class="portrait"><img draggable="false" src="' +
      image +
      '" alt=""></span><strong>' +
      title +
      '</strong><small>' +
      sub +
      ' · ' +
      caption +
      (mode === 'director' ? '' : ' · ' + f.year) +
      '</small>',
    'nodeName',
  )}
 ${mode !== 'movie' ? button('graph:movie:' + f.id, '展开作品 ' + f.title, '《' + f.title + '》', 'nodeFilm') : ''}
 ${center && mode !== 'school' ? button('graph:school:' + f.id, '展开流派 ' + d.style, d.style + icon('right'), 'nodeSchool') : ''}</div>`
}
function graphStage(items, f) {
  const mode = network.mode
  const lines = [],
    labels = [],
    nodes = []
  // Node centers are in a percentage coordinate system. Paths and labels share it at every viewport size.
  items.forEach((e, i) => {
    const side = i % 2 === 0 ? -1 : 1
    const count = Math.ceil((items.length - (i % 2)) / 2)
    const row = Math.floor(i / 2)
    const y =
      count === 1
        ? mobile()
          ? 15
          : 44
        : count === 2
          ? (mobile() ? [15, 72] : [21, 67])[row]
          : [12, 44, 76][row]
    const x = 50 + side * (mobile() ? 36 : 35)
    const midX = (x + 50) / 2,
      midY = (y + 44) / 2
    const labelX = midX + (mobile() ? side * (y > 44 ? 5 : -6) : 0)
    const labelY = midY + (mobile() ? (y > 44 ? 2 : -5) : 0)
    // On narrow screens bend the curve through the displaced label.
    const line = mobile()
      ? `M50 44 Q${2 * labelX - midX} ${2 * labelY - midY} ${x} ${y}`
      : `M50 44 C${50 + side * 17} 44 ${x - side * 17} ${y} ${x} ${y}`
    lines.push(
      `<path data-do="inspect:${i}" data-edge="${i}" class="${e.kind}" d="${line}" vector-effect="non-scaling-stroke" />`,
    )
    const arrow =
      e.kind === 'influence'
        ? (e.outgoing ? side : -side) > 0
          ? '→'
          : '←'
        : ''
    labels.push(
      `<button class="wireLabel ${e.kind}" data-do="inspect:${i}" data-edge="${i}" style="left:${labelX}%;top:${labelY}%" aria-label="解读${short(D[e.a])}与${short(D[e.b])}的${e.label}">${arrow === '←' ? '← ' : ''}${e.label}${arrow === '→' ? ' →' : ''}${e.options?.length > 1 ? '<sup>' + e.options.length + '</sup>' : ''}</button>`,
    )
    nodes.push(
      `<div class="orbit" style="left:${x}%;top:${y}%">${historyNode(e.other, false, mode, i)}</div>`,
    )
  })
  return `<svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines.join('')}</svg>${labels.join('')}${nodes.join('')}<div class="orbit origin">${historyNode(f, true, mode)}</div>`
}
function renderGraph(variant) {
  $('#history').scrollTop = 0
  const previous = graphPositions()
  const f = film(network.id),
    d = D[f.di]
  const all = neighbours(f, network.mode)
  const per = mobile() || innerHeight < 675 ? 4 : 6,
    pages = Math.max(1, Math.ceil(all.length / per))
  network.page = Math.min(network.page, pages - 1)
  network.items = all.slice(network.page * per, (network.page + 1) * per)
  if (!network.items[network.edge]) network.edge = 0
  const item = network.items[network.edge]
  if (variant && item?.options)
    Object.assign(
      item,
      item.options.find((v) => v.body === variant),
    )
  $('#history').innerHTML = `<section class="networkView">
 <img class="graphBackdrop" alt="" src="assets/d${d.i}.jpg">
 <div class="graphBar">${button('graphBack', '后退', icon('back'), 'circle')}<h2>影史脉络</h2>
 ${switcher('dimension', Object.entries(graphLabels), network.mode)}
 ${button('paths', '主题线路', '影史路径' + icon('right'), 'routesLink')}</div>
 <div class="graphKey"><span>创作影响</span><span>交流合作</span><span>作品对读</span><em>点连线看解读，点外围节点继续探索</em>
 ${pages > 1 ? button('graphPage:' + ((network.page + 1) % pages), '下一组联系', network.page + 1 + ' / ' + pages + ' ' + icon('right')) : ''}</div>
 <div class="graphStage">${graphStage(network.items, f)}</div>
 <div class="workStrip"><label>${network.year ? network.year + ' 年代' : short(d) + ' · 选片'}<select aria-label="选择关系图作品"></select></label>
 <div class="workList"></div></div></section>
 <aside id="inspector" aria-label="关系解读"></aside>
 ${button('exitGraph', '关闭关系图，返回原地图', icon('close'), 'circle exitGraph')}`
  $('[data-do=graphBack]').disabled = !network.trail.length
  const options = network.year
    ? F.filter((x) => decadeOf(x) === network.year).sort(
        (a, b) => a.year - b.year,
      )
    : d.films.slice().sort((a, b) => a.year - b.year)
  const select = $('.workStrip select')
  const films = network.year ? options : F
  for (const g of films)
    select.add(
      new Option(g.year + ' · ' + g.title + ' / ' + short(D[g.di]), g.id),
    )
  select.value = f.id
  select.onchange = () => {
    stop()
    graphSet(select.value, network.mode, network.year)
  }
  $('.workList').innerHTML = options
    .map((g) =>
      button(
        'graph:movie:' + g.id,
        g.title + ' · ' + g.year,
        '<img src="assets/' + g.poster + '" alt="">' + g.title,
        'workPick ' + (f === g ? 'current' : ''),
      ),
    )
    .join('')
  const hit = $('.workList .current')
  if (hit)
    hit.parentElement.scrollLeft =
      hit.offsetLeft - hit.parentElement.clientWidth / 2 + hit.offsetWidth / 2
  toolbar()
  navState()
  inspectEdge()
  moveGraph(previous)
}
function miniMap(a, b) {
  const point = (d) => [180 + d.x, 180 - project(d.y)]
  const [x, y] = point(a),
    [u, v] = point(b)
  const path = `M${x} ${y} Q${(x + u) / 2} ${Math.min(y, v) - Math.min(64, Math.abs(x - u) * 0.34)} ${u} ${v}`
  const top = clamp((y + v) / 2 - 78, 0, 202)
  return `<svg class="miniWorld" viewBox="0 ${top} 360 158" aria-hidden="true">
 <image width="360" height="360" href="assets/night.webp"/>
 <path d="${path}" pathLength="1"/>
 ${[
   [x, y],
   [u, v],
 ]
   .map(
     ([i, j]) =>
       '<circle cx="' +
       i +
       '" cy="' +
       j +
       '" r="7"/><circle class="hot" cx="' +
       i +
       '" cy="' +
       j +
       '" r="3"/>',
   )
   .join('')}</svg>`
}
function inspectEdge() {
  const e = network.items[network.edge],
    box = $('#inspector')
  if (!e) {
    box.innerHTML = '<div class="readEdge">这部影片尚无可对读的作品。</div>'
    return
  }
  for (const el of $$('#history [data-edge]')) {
    const on = Number(el.dataset.edge) === network.edge
    el.classList.toggle('hotEdge', on)
    if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(on))
  }
  const a = D[e.a],
    b = D[e.b]
  const arrow = e.kind === 'influence' ? ' → ' : ' · '
  const text =
    e.kind === 'influence'
      ? '影响线索'
      : e.kind === 'parallel'
        ? '作品对读'
        : '交流与合作'
  const source = e.url
    ? srcLink(e.url, e.url.includes('bfi.org') ? '英国电影协会' : 'Criterion')
    : e.route
      ? button('route:' + e.route, '查看主题线路', '查看主题线路 ↗')
      : '片库对读 · 不代表直接影响'
  const names = [...new Set([a, b])]
    .map((d) =>
      button('graph:director:' + graphFilm(e, d.i).id, d.name, short(d)),
    )
    .join(arrow)
  const films = [e.film, e.companion]
    .filter(Boolean)
    .map(film)
    .sort((p, q) => p.year - q.year)
  const dates = films
    .map((f) => button('graph:movie:' + f.id, '在时间轴展开' + f.title, f.year))
    .join(' — ')
  const variants =
    e.options?.length > 1
      ? '<div class="options">' +
        e.options
          .map((v, i) =>
            button(
              'alternate:' + i,
              v.label,
              network.mode === 'school'
                ? short(D[v.a]) + ' · ' + short(D[v.b]) + ' · ' + v.label
                : v.label,
              v.film === e.film && v.label === e.label ? 'chosen' : '',
            ),
          )
          .join('') +
        '</div>'
      : ''
  const link = (f) =>
    button(
      'movie:' + f.id,
      '查看' + f.title,
      `<img src="assets/${f.poster}" alt=""><span><strong>${f.title}</strong><small>${f.year} · ${short(D[f.di])}</small></span>${icon('right')}`,
      'pairFilm',
    )
  const place = (d) =>
    button(
      'onmap:' + graphFilm(e, d.i).id,
      '在地图查看' + d.name,
      icon('pin') + d.country + ' · ' + d.city,
    )
  box.innerHTML = `<div class="placeBox">${miniMap(a, b)}<div class="cityPair">${place(a)}${a.city === b.city ? '' : place(b)}</div></div>
 <div class="readEdge" aria-live="polite"><div class="caption">${text}　/　${e.label}<span class="edgeDates">${dates}</span></div>
 <div class="pairNames">${names}</div><div class="pairCredit">${a.en}${a.i === b.i ? '' : '　/　' + b.en}</div>${variants}<p>${e.body}</p>
 <div class="cite">${source}</div><div class="pairFilms">${films.map(link).join('')}</div></div>
 <div class="graphActions">${button('onmap:' + network.id, '在地图中定位当前作品', icon('map') + '定位' + short(D[film(network.id).di]))}${button('graph:' + (network.mode === 'school' && a.style === b.style ? 'director' : network.mode) + ':' + e.other.id, '继续探索' + short(D[e.other.di]), '沿线探索 ' + icon('right'))}</div>`
  box.scrollTop = 0
  for (const el of $$('.decade')) {
    const decade = el.dataset.do.split(':')[1]
    const hit = films.filter((f) => decadeOf(f) === decade)
    el.classList.toggle('edgeTime', hit.length > 0)
    el.title =
      decade +
      ' 年代' +
      (hit.length ? ' · ' + hit.map((f) => f.title).join(' / ') : '')
  }

  if (!reduceMotion.matches)
    box.querySelector('.readEdge').animate(
      [
        { opacity: 0.25, translate: '0 5px' },
        { opacity: 1, translate: '0' },
      ],
      { duration: 300 },
    )
}
let compactGraph = matchMedia('(max-width:740px), (max-height:674px)')
compactGraph.addEventListener('change', () => {
  if (network.open) renderGraph()
})
