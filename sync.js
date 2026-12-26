const sync = (() => {
  const store = libraryStore
  let api,
    account = null,
    busy = false,
    offline = false,
    reading = null
  const current = () => ({ saved: [...saved], diary })
  const owner = () => account?.id || ''
  const status = () =>
    !account
      ? '仅保存在当前浏览器'
      : offline
        ? '连接中断 · 尚未同步'
        : '仅自己可见 · 云端保存'
  const action = (page, label, cls = 'ghost') =>
    button('account:' + page, label, label, cls)
  const route = () => stack.at(-1)?.type
  function tell(message) {
    if (!modal.open) return notice(message)
    modal.querySelector('.syncAlert')?.remove()
    const alert = document.createElement('div')
    alert.className = 'syncAlert'
    alert.setAttribute('role', 'status')
    alert.textContent = message
    modal.prepend(alert)
    setTimeout(() => alert.remove(), 4200)
  }
  function setData(data) {
    saved = new Set(data.saved)
    diary = data.diary
    $$('[data-do^="save:"]').forEach((el) => {
      const id = el.dataset.do.slice(5)
      if (saved.has(id) !== el.classList.contains('fav'))
        el.outerHTML = favorite(id)
    })
  }
  function apply(user, redraw = true) {
    const switched = (user?.id || '') !== owner()
    const changed = switched || user?.version !== account?.version || offline
    const expectedPrevious = owner()
    const old = diary
    account = user
    offline = false
    setData(user?.data || store.readGuest())
    if (!redraw || !modal.open || (!changed && user)) return
    if (['saved', 'journal'].includes(route())) render()
    if (route() === 'account' && switched) return returnToLibrary()
    if (route() === 'movie') {
      const id = stack.at(-1).arg
      const section = modal.querySelector('details.journal')
      if (!section) return
      if (switched || !store.same(old[id], diary[id])) {
        if (section.dataset.editing && (!switched || !expectedPrevious)) {
          section.querySelector('small').textContent = switched
            ? '登录状态已更新，请复制草稿再重新打开'
            : '其他设备有修改 · 请先对照版本'
        } else {
          const open = section.open
          section.outerHTML = journal(film(id))
          modal.querySelector('details.journal').open = open
          bindJournal(id)
        }
      } else if (!section.dataset.editing)
        section.querySelector('small').textContent = status()
    }
  }
  function refreshCloud(force = false) {
    if (reading) return reading
    reading = pull(force).finally(() => {
      reading = null
    })
    return reading
  }
  async function pull(force) {
    if (!api || busy || document.hidden || (!force && !account)) return
    try {
      const result = await api.read(account)
      if (!result?.unchanged) apply(result)
      else if (offline) apply(account)
    } catch {
      offline = true
      if (['saved', 'journal'].includes(route())) render()
    }
  }
  function init() {
    setData(store.readGuest())
    api = window.cineAccount
    addEventListener('storage', (e) => {
      if (!account && (!e.key || ['cineatlas-saved', diaryKey].includes(e.key)))
        apply(null)
      if (e.key === 'cineatlas-session-change') refreshCloud(true)
    })
    if (!api) return
    refreshCloud(true)
    addEventListener('online', () => refreshCloud(true))
    addEventListener('pageshow', (e) => {
      if (e.persisted) refreshCloud(true)
    })
    document.addEventListener('visibilitychange', () => refreshCloud(true))
    setInterval(() => refreshCloud(), 30000)
  }
  function signal() {
    try {
      localStorage.setItem('cineatlas-session-change', String(Date.now()))
    } catch {}
  }
  // Commit against the last known version. Retry unrelated edits only.
  async function change(id, value, review, prior, expected) {
    if (reading) await reading
    if (busy) throw new Error('正在保存，请稍后再试')
    if (expected !== owner()) throw new Error('账号已切换，请重新打开影片')
    if (!account) {
      if (review && !store.same(store.readGuest().diary[id], prior))
        throw new Error('另一窗口已修改这篇影评，请先复制草稿再重新打开')
      try {
        setData(store.guestChange(id, value, review))
      } catch {
        throw new Error('保存失败，请检查浏览器存储权限')
      }
      return
    }
    busy = true
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (review && !store.same(prior, diary[id]))
          throw new Error('另一设备已修改这篇影评')
        const next = current()
        if (review) {
          next.diary = { ...diary }
          if (value) next.diary[id] = value
          else delete next.diary[id]
        } else {
          const ids = new Set(next.saved)
          if (value) ids.add(id)
          else ids.delete(id)
          next.saved = [...ids]
        }
        const result = await api.write(account, next)
        if (!result.conflict) {
          apply(result, ['saved', 'journal'].includes(route()))
          return
        }
        apply(result.conflict)
      }
      throw new Error('云端有新记录，请再保存一次')
    } finally {
      busy = false
    }
  }
  async function toggle(id, el) {
    el.disabled = true
    el.setAttribute('aria-busy', 'true')
    try {
      await change(id, !saved.has(id), false, null, owner())
    } catch (e) {
      tell(e.message)
    } finally {
      el.disabled = false
      el.removeAttribute('aria-busy')
    }
  }
  function bindJournal(id) {
    const section = modal.querySelector('details.journal')
    const form = section.querySelector('form')
    const note = form.querySelector('small')
    const expected = owner()
    let prior = diary[id]
    form.oninput = () => {
      section.dataset.editing = 'true'
    }
    form.onsubmit = async (event) => {
      event.preventDefault()
      const score = Number(form.querySelector('select').value)
      const text = form.querySelector('textarea').value.trim()
      const value = score || text ? { score, text } : null
      section.dataset.editing = 'true'
      note.textContent = '正在保存…'
      form
        .querySelectorAll('textarea,select,button')
        .forEach((el) => (el.disabled = true))
      try {
        await change(id, value, true, prior, expected)
        prior = diary[id]
        delete section.dataset.editing
        section.querySelector('.compare')?.remove()
        section.querySelector('summary span').textContent = score
          ? '★ ' + score + ' / 10'
          : text
            ? '已记录'
            : '写短评'
        note.textContent =
          (value ? '已保存' : '已清除') +
          (account ? ' · 已同步' : ' · 仅此浏览器')
      } catch (e) {
        note.textContent = e.message
        if (account && !store.same(prior, diary[id])) {
          section.querySelector('.compare')?.remove()
          const other = diary[id]
          const box = document.createElement('section')
          box.className = 'compare'
          box.innerHTML =
            '<b>云端版本</b>' +
            excerpt(other) +
            '<button type="button" class="ghost">使用云端</button> <button type="button" class="ghost">用我的草稿覆盖</button>'
          form.before(box)
          box.querySelector('button').onclick = () => {
            section.outerHTML = journal(film(id))
            modal.querySelector('.journal').open = true
            bindJournal(id)
          }
          box.lastElementChild.onclick = () => {
            prior = other
            form.requestSubmit()
          }
        }
      } finally {
        form
          .querySelectorAll('textarea,select,button')
          .forEach((el) => (el.disabled = false))
      }
    }
  }
  function bar() {
    if (!api)
      return '<p class="sub">仅保存在当前浏览器 · <a href="https://cineatlas-world.pages.dev/?view=saved">打开在线同步版 ↗</a></p>'
    const copy = account ? escapeText(account.name) : '访客模式'
    const detail = offline
      ? '暂时连不上云端，请检查网络'
      : account
        ? '已同步 · 仅自己可见'
        : '登录后，可在其他设备继续阅读和写作'
    const count = account && store.plan(store.readGuest(), current()).count
    return `<section class="syncBar"><div><strong>${copy}</strong><small>${detail}</small></div>
      ${offline ? '<button class="ghost" data-refresh>重试</button>' : ''}
      ${count ? action('import', '导入本机记录') : ''}
      ${account ? action('manage', '管理账号') : action('login', '登录同步', 'primary')}</section>`
  }
  function excerpt(entry) {
    return (
      '<p>' +
      (entry
        ? (entry.score ? entry.score + ' 分' : '未评分') +
          '　' +
          escapeText(entry.text || '无文字')
        : '已删除') +
      '</p>'
    )
  }
  function importScreen() {
    const local = store.readGuest()
    const { bookmarks, additions, conflicts } = store.plan(local, current())
    return (
      head('导入本机记录') +
      `<form class="vault" data-version="${account.version}">
      <p>合并到 <b>${escapeText(account.name)}</b> · 新增 ${bookmarks.length} 个收藏、${additions.length} 条评分或短评。相同记录自动跳过，本机原件保留。</p>
      ${conflicts.length ? '<strong>以下影片有不同记录，请分别选择要保留的版本。</strong>' : ''}
      ${conflicts.map((id) => `<fieldset><legend>${film(id).title}</legend>${['remote', 'local'].map((k) => `<label><input type="radio" name="${id}" value="${k}" required> ${k === 'remote' ? '云端' : '本机'}${excerpt(k === 'remote' ? diary[id] : local.diary[id])}</label>`).join('')}</fieldset>`).join('')}
      <small role="status"></small><button class="primary">确认合并</button></form>`
    )
  }
  function screen(page) {
    if (page === 'import' && account) return importScreen()
    return api.screen(page, account)
  }
  function returnToLibrary() {
    while (route() === 'account') stack.pop()
    if (!stack.length) stack.push({ type: 'saved' })
    if (modal.open) render()
  }
  function bind(page) {
    const form = modal.querySelector('.vault')
    if (!form) return
    const original = store.readGuest()
    const version = account?.version
    const expected = owner()
    if (page !== 'import') api.bind(form, page)
    form.onsubmit = async (e) => {
      e.preventDefault()
      const note = form.querySelector('[role=status]')
      if (reading) {
        note.textContent = '正在确认登录状态…'
        await reading
      }
      if (!form.isConnected) return
      if (busy) {
        note.textContent = '同步中，请稍后重试'
        return
      }
      busy = true
      note.textContent = '正在连接…'
      const submit = form.querySelector('button:not([type=button])')
      submit.disabled = true
      try {
        if (expected !== owner()) throw new Error('请重新打开账号面板')
        if (page === 'import') {
          if (
            version !== account.version ||
            JSON.stringify(original) !== JSON.stringify(store.readGuest())
          )
            throw new Error('记录有变化，请返回后重新导入')
          const data = store.merge(
            original,
            current(),
            Object.fromEntries(new FormData(form)),
          )
          const result = await api.write(account, data)
          if (result.conflict) {
            apply(result.conflict, false)
            throw new Error('云端有变化，请返回后重新导入')
          }
          apply(result, !form.isConnected)
          if (form.isConnected) returnToLibrary()
          tell('已合并，本机记录仍然保留')
        } else {
          const result = await api.submit(page, form, account)
          apply(result.user, !form.isConnected)
          signal()
          if (form.isConnected) returnToLibrary()
          tell(result.message)
        }
      } catch (e) {
        note.textContent = e.message
      } finally {
        busy = false
        submit.disabled = false
      }
    }
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-refresh]')) refreshCloud(true)
    if (
      e.target.closest(
        '[data-do="saved"],[data-do="journal"],[data-do="begin:saved"]',
      )
    )
      refreshCloud()
  })
  return { init, bar, status, screen, bind, bindJournal, favorite: toggle }
})()
