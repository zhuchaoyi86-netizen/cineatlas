// Guest records stay on this origin. Account records live only in memory here.
const libraryStore = (() => {
  const key = 'cineatlas-saved'
  const empty = () => ({ saved: [], diary: {} })
  function readGuest() {
    const result = empty()
    try {
      const allowed = new Set([
        ...F.map((f) => f.id),
        ...D.map((d) => 'd' + d.i),
      ])
      const list = JSON.parse(localStorage.getItem(key) || '[]')
      if (Array.isArray(list))
        result.saved = [...new Set(list.filter((id) => allowed.has(id)))]
    } catch {}
    try {
      const entries = JSON.parse(localStorage.getItem(diaryKey) || '{}')
      for (const [id, item] of Object.entries(entries || {})) {
        if (
          film(id) &&
          item &&
          typeof item.text === 'string' &&
          item.text.length <= 1500 &&
          Number.isInteger(item.score) &&
          item.score >= 0 &&
          item.score <= 10
        )
          result.diary[id] = { score: item.score, text: item.text }
      }
    } catch {}
    return result
  }
  function same(a, b) {
    return a?.score === b?.score && a?.text === b?.text
  }
  function plan(local, remote) {
    const bookmarks = local.saved.filter((id) => !remote.saved.includes(id))
    const additions = [],
      conflicts = []
    for (const [id, item] of Object.entries(local.diary)) {
      if (!remote.diary[id]) additions.push(id)
      else if (!same(item, remote.diary[id])) conflicts.push(id)
    }
    return {
      bookmarks,
      additions,
      conflicts,
      count: bookmarks.length + additions.length + conflicts.length,
    }
  }
  function merge(local, remote, choices) {
    const { bookmarks, additions, conflicts } = plan(local, remote)
    const next = {
      saved: [...remote.saved, ...bookmarks],
      diary: { ...remote.diary },
    }
    for (const id of additions) next.diary[id] = local.diary[id]
    for (const id of conflicts) {
      if (!['local', 'remote'].includes(choices[id]))
        throw new Error('请为每一条不同的影评选择版本')
      if (choices[id] === 'local') next.diary[id] = local.diary[id]
    }
    return next
  }
  function guestChange(id, value, review) {
    const data = readGuest()
    if (review) {
      if (value) data.diary[id] = value
      else delete data.diary[id]
      localStorage.setItem(diaryKey, JSON.stringify(data.diary))
    } else {
      const ids = new Set(data.saved)
      if (value) ids.add(id)
      else ids.delete(id)
      data.saved = [...ids]
      localStorage.setItem(key, JSON.stringify(data.saved))
    }
    return data
  }
  return { readGuest, same, plan, merge, guestChange }
})()
