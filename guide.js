// Two distinct kinds of connection: editorial comparisons and documented credits.
function routeFilms(route) {
  return route.stops.map((s) => film(s.film))
}
function routeCard(route) {
  const fs = routeFilms(route),
    places = new Set(fs.map((f) => D[f.di].country))
  return button(
    'route:' + route.id,
    route.title,
    `<span class="runway">${[fs[0], fs[Math.floor(fs.length / 2)], fs.at(-1)].map((f) => `<img src="assets/${f.poster}" alt="">`).join('')}</span>
 <span><small>${fs[0].year} — ${fs.at(-1).year} · ${places.size} 个地区</small><strong>${route.title}</strong></span>${icon('right')}`,
    'routeCard',
  )
}
function routeGrid(list) {
  return '<div class="routeGrid">' + list.map(routeCard).join('') + '</div>'
}
function guideIndex() {
  return (
    head(
      '影史路径',
      '每个箭头对应一段有出处的创作影响。连续的两段关系不代表首尾导演之间有直接联系。',
    ) +
    influencePaths() +
    button(
      'ties',
      '查看创作联系',
      `<span class="cast">${[3, 5, 18, 13].map((i) => `<img src="assets/d${i}.jpg" alt="">`).join('')}</span><span><strong>创作联系</strong><small>从黑泽明谈《飞向太空》到《人工智能》的两代导演</small></span>${icon('right')}`,
      'tiesEntry',
    ) +
    '<h3>主题线路 · ' +
    routes.length +
    '</h3>' +
    routeGrid(routes)
  )
}
function linkCards(items) {
  return items
    .map((c) => {
      const f = film(c.film)
      const person = (id) =>
        button(
          'director:' + id,
          D[id].name,
          `<img loading="lazy" src="assets/d${id}.jpg" alt="">${short(D[id])}`,
        )
      return `<section class="tie"><div>${person(c.a)}<small>${c.label}</small>${person(c.b)}</div><p>${c.body}</p>${button('movie:' + f.id, f.title, '《' + f.title + '》 · ' + f.year)} ${button('chain:' + connections.indexOf(c), '在图中查看', icon('guide') + '图解', 'diagramLink')} ${srcLink(c.url, c.url.includes('bfi.org') ? '英国电影协会' : 'Criterion')}</section>`
    })
    .join('')
}
function routePage(id) {
  const r = routes.find((x) => x.id === +id)
  const fs = routeFilms(r)
  const places = [...new Set(fs.map((f) => D[f.di].country))]
  return (
    head(r.title, r.intro) +
    `<div class="travel">${places.join('　／　')}</div><div class="stops">` +
    r.stops
      .map((s, i) => {
        const f = fs[i],
          d = D[f.di]
        return `<section class="stop"><time>${f.year}</time>${button('movie:' + f.id, f.title, `<img src="assets/${f.poster}" alt="">`, 'still')}<div>${button('movie:' + f.id, f.title, f.title, 'filmName')}<div class="credits">${button('director:' + d.i, d.name, d.name)} · ${button('school:' + d.style, d.style, d.style)}</div><p>${s.comment}</p>${button('onmap:' + f.id, '地图定位' + d.name, icon('pin') + d.country, 'locate') + graphBtn('movie', f)}</div></section>`
      })
      .join('') +
    '</div>'
  )
}
function related(ids, f) {
  const ties = connections.filter((c) =>
    f
      ? c.film === f.id || c.companion === f.id
      : ids.includes(c.a) || ids.includes(c.b),
  )
  const lists = routes.filter((r) =>
    routeFilms(r).some((g) => (f ? f === g : ids.includes(g.di))),
  )
  let html = ties.length
    ? '<h3>创作联系</h3>' +
      linkCards(ties.slice(0, 2)) +
      (ties.length > 2
        ? button('ties', '全部联系', '查看全部创作联系', 'ghost')
        : '')
    : ''
  if (lists.length) html += '<h3>主题线路</h3>' + routeGrid(lists)
  if (f) {
    const d = D[f.di]
    const overlaps = (g) => g.tags.filter((tag) => f.tags.includes(tag)).length
    const similar = F.filter(
      (g) =>
        D[g.di].country !== d.country &&
        overlaps(g) &&
        Math.floor(g.year / 10) !== Math.floor(f.year / 10),
    ).sort((a, b) => overlaps(b) - overlaps(a) || b.score - a.score)
    const chosen = []
    for (const g of similar) {
      if (!chosen.some((h) => D[h.di].country === D[g.di].country))
        chosen.push(g)
      if (chosen.length === 3) break
    }
    if (chosen.length)
      html +=
        '<h3>同题对读 · 跨地区与年代</h3>' +
        chosen
          .map((g) =>
            button(
              'movie:' + g.id,
              g.title,
              `<img src="assets/${g.poster}" alt=""><span><strong>${g.title}</strong><small>${g.year} · ${D[g.di].country} · ${short(D[g.di])}</small></span><small>${g.tags.filter((t) => f.tags.includes(t)).join(' / ')}</small>${icon('right')}`,
              'row',
            ),
          )
          .join('')
  } else if (!html) {
    const others = D.filter(
      (d) => !ids.includes(d.i) && D[ids[0]].style === d.style,
    )
    if (others.length) html += '<h3>相同流派</h3>' + grids(others, 'people')
  }
  return html
}
const normalize = (s) =>
  String(s)
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\p{M}\p{P}\s]/gu, '')
const aliases = {
  法国新浪潮: 'french new wave nouvelle vague',
  香港新浪潮: 'hong kong new wave',
  台湾新电影: 'taiwan new cinema',
  意大利新现实主义: 'italian neorealism',
  慢电影: 'slow cinema',
  德国表现主义: 'german expressionism',
  新好莱坞: 'new hollywood',
  诗电影: 'poetic cinema',
}
let index
function searchResults() {
  const q = query.trim()
  if (!index) {
    const ds = curated.map((d) => ({
      d,
      terms: [
        d.name,
        d.en,
        d.country,
        d.city,
        d.style,
        aliases[d.style] || '',
      ].map(normalize),
    }))
    const fs = F.map((f) => ({
      f,
      terms: [
        f.title,
        f.english,
        f.year,
        Math.floor(f.year / 10) * 10 + '年代',
        ...f.tags,
        ...ds.find(({ d }) => d.i === f.di).terms,
      ].map(normalize),
    }))
    index = { ds, fs }
  }
  const terms = q
    .split(/[\s,，]+/)
    .map(normalize)
    .filter(Boolean)
  const matchesAll = (values) =>
    terms.every((t) => values.some((x) => x.includes(t)))
  const ds = index.ds.filter((x) => matchesAll(x.terms)).map((x) => x.d)
  const fs = index.fs
    .filter((x) => matchesAll(x.terms))
    .map((x) => x.f)
    .sort(
      (a, b) =>
        Number(normalize(b.title) === normalize(q)) -
        Number(normalize(a.title) === normalize(q)),
    )
  const schools = [...new Set(D.map((d) => d.style))].filter((v) =>
    matchesAll([v, aliases[v] || ''].map(normalize)),
  )
  const paths = routes.filter((r) =>
    matchesAll([r.title, r.intro].map(normalize)),
  )
  const examples = [
    '法国 新浪潮',
    '日本 1950年代',
    '塔可夫斯基',
    '科幻 1970年代',
  ]
  const result = $('#results')
  result.innerHTML = terms.length
    ? (schools.length
        ? '<h3>流派专题</h3><div class="chips">' +
          schools
            .map((t) => button('school:' + t, t, t + icon('right'), 'ghost'))
            .join('') +
          '</div>'
        : '') +
        (ds.length
          ? '<h3>导演 · ' + ds.length + '</h3>' + grids(ds, 'people')
          : '') +
        (paths.length ? '<h3>主题线路</h3>' + routeGrid(paths) : '') +
        (fs.length
          ? '<h3>作品 · ' + fs.length + '</h3>' + fs.map((f) => row(f)).join('')
          : '') || noResult('没有找到相关内容，试试减少一个条件。')
    : '<h3>组合搜索</h3><div class="chips">' +
      examples.map((t) => button('example:' + t, t, t, 'ghost')).join('') +
      '</div><h3>推荐导演</h3>' +
      grids(curated.slice(0, 6), 'people') +
      '<h3>精选影片</h3>' +
      [3, 18, 5, 22].map((i) => row(D[i].films[0])).join('')
}
const diaryKey = 'cineatlas-journal-1'
let diary = {}
function escapeText(t) {
  return t
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}
function reviewCard(f, entry) {
  return button(
    'movie:' + f.id,
    f.title,
    `<img loading="lazy" src="assets/${f.poster}" alt=""><span><strong>${f.title}</strong><small>${f.year} · ${D[f.di].name}　${entry ? '我的评分 ' + (entry.score || '未评') : 'IMDb ' + f.score.toFixed(1)}</small><span>${escapeText(entry ? entry.text : viewingNotes[f.id])}</span></span>`,
    'reviewCard',
  )
}
function journal(f) {
  const entry = diary[f.id]
  return `<details class="journal"><summary>我的评分与短评 <span>${entry?.score ? '★ ' + entry.score + ' / 10' : entry ? '已记录' : '写短评'}</span></summary><form>
 <label>个人评分<select aria-label="个人评分"><option value="0">未评分</option>${Array.from({ length: 10 }, (_, i) => `<option value="${10 - i}" ${entry?.score === 10 - i ? 'selected' : ''}>${10 - i} 分</option>`).join('')}</select></label>
 <textarea aria-label="个人短评" rows="3" maxlength="1500" placeholder="记录一个难忘的镜头…">${escapeText(entry?.text || '')}</textarea>
 <div><small role="status">${sync.status()}</small><button class="primary">保存</button></div></form></details>`
}
// These frames travel with the offline edition. Switch on request only.
const covers = [
  ['tt0056663', 'Vivre sa vie', '62%'],
  ['tt0118694', 'In the Mood for Love', '14%'],
  ['tt0079944', 'Stalker', '40%'],
  ['tt0089881', 'Ran', '23%'],
]
let coverIndex = 0
function coverCaption(i) {
  const [id, original] = covers[i],
    f = film(id),
    d = D[f.di]
  return (
    button(
      'movie:' + id,
      '查看《' + f.title + '》与影评',
      '<span>' + f.title + '</span><i>' + original + '</i>' + icon('diagonal'),
      'featureTitle',
    ) +
    '<div class="credit">' +
    short(d) +
    '<b>·</b>' +
    d.country +
    '<b>·</b>' +
    f.year +
    '</div>'
  )
}
function introduction() {
  const frames = covers
    .map(
      ([id, , anchor], i) =>
        `<img class="coverStill ${i === coverIndex ? 'live' : ''}" alt="" style="--anchor:${anchor}" src="assets/frame-${id}.jpg" fetchpriority="${i === coverIndex ? 'high' : 'low'}">`,
    )
    .join('')
  const thumbs = covers
    .map(
      ([id], i) =>
        `<button class="stillPick" data-do="still:${i}" aria-label="切换至《${film(id).title}》" aria-pressed="${i === coverIndex}"><img src="assets/frame-${id}.jpg" alt=""></button>`,
    )
    .join('')
  return `<div class="opening">
    <div class="scene" aria-hidden="true">${frames}</div>
    <div class="coverTop">
      <div class="wordmark"><img alt="" src="brand.svg">CineAtlas</div>
      <div class="coverNav">
        ${button('begin:library', '电影片库', '电影片库')}
        ${button('begin:rank', '排行榜', '排行榜')}
        ${button('begin:saved', '我的收藏', '我的收藏')}
      </div>
      <div class="coverTools">
        ${button('begin:search', '搜索导演、电影或流派', icon('search') + '<span>搜索</span>')}
        ${button('close', '关闭首页介绍', icon('close'), 'exitIntro')}
      </div>
    </div>
    <div class="coverBody">
      <div class="coverKicker">WORLD CINEMA <i></i> 1902 — 2024</div>
      <h2 id="openingTitle">世界电影地图</h2>
      <p>为文艺片爱好者精选 ${F.length} 部电影。<br>从喜欢的导演出发，探索影史，写下你的影评。</p>
      <div class="coverLinks">
        ${button('close', '进入导演地图', '进入导演地图' + icon('forward'), 'enter')}
        ${button('begin:guide', '浏览影史脉络', icon('guide') + '影史脉络', 'readMap')}
      </div>
    </div>
    <div class="coverFoot">
      <div class="coverCaption" aria-live="polite" aria-atomic="true">${coverCaption(coverIndex)}</div>
      <div class="coverControls">
        <div class="stillChoices">${thumbs}</div>
        <div class="frameCount"><span>0${coverIndex + 1}</span> / 0${covers.length}</div>
        ${button('still:prev', '上一张剧照', icon('back'), 'frameStep')}
        ${button('still:next', '下一张剧照', icon('right'), 'frameStep')}
      </div>
    </div>
  </div>`
}
function changeCover(arg) {
  const n = covers.length
  const i =
    arg === 'next'
      ? (coverIndex + 1) % n
      : arg === 'prev'
        ? (coverIndex + n - 1) % n
        : Number(arg)
  if (i === coverIndex) return
  coverIndex = i
  $$('.coverStill').forEach((el, j) => el.classList.toggle('live', i === j))
  $$('.stillPick').forEach((el, j) =>
    el.setAttribute('aria-pressed', String(i === j)),
  )
  $('.frameCount span').textContent = '0' + (i + 1)
  const caption = $('.coverCaption')
  caption.innerHTML = coverCaption(i)
  if (!reduceMotion.matches)
    caption.animate(
      [
        { opacity: 0, translate: '0 6px' },
        { opacity: 1, translate: '0 0' },
      ],
      { duration: 460 },
    )
}
function coverGestures() {
  const page = $('.opening')
  let start
  page.addEventListener(
    'touchstart',
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null
    },
    { passive: true },
  )
  page.addEventListener(
    'touchend',
    (e) => {
      if (!start) return
      const end = e.changedTouches[0],
        dx = end.clientX - start.clientX
      if (
        Math.abs(dx) > 52 &&
        Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.5
      )
        changeCover(dx < 0 ? 'next' : 'prev')
      start = null
    },
    { passive: true },
  )
}
function rememberIntroduction() {
  try {
    localStorage.setItem('cineatlas-welcome-11', 'seen')
  } catch {}
}

// Only connect explicitly directed, individually sourced steps.
function influencePaths() {
  const paths = [
    [52, 22, 0],
    [54, 10, 22, 2],
    [20, 5, 1],
    [3, 5, 1],
    [19, 13],
    [18, 41],
  ]
  return (
    '<h3>创作影响 · 点选导演，查看下一段联系</h3><div class="chains">' +
    paths
      .map((ids) => {
        const nodes = ids.map((id, i) => {
          const c = connections.find(
            (c) => c.a === id && c.b === ids[i + 1] && c.kind === 'influence',
          )
          const act = c
            ? 'chain:' + connections.indexOf(c)
            : 'graph:director:' + D[id].films[0].id
          return button(
            act,
            D[id].name,
            '<img src="assets/d' +
              id +
              '.jpg" alt=""><span>' +
              short(D[id]) +
              '<small>' +
              D[id].country +
              '</small></span>',
          )
        })
        return '<div>' + nodes.join('<i>→</i>') + '</div>'
      })
      .join('') +
    '</div>'
  )
}
