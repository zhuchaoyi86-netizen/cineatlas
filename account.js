// Standalone downloads and third-party static mirrors remain guest-only.
if (
  isSecureContext &&
  (location.hostname === 'cineatlas-world.pages.dev' ||
    location.hostname.endsWith('.cineatlas-world.pages.dev') ||
    (['localhost', '127.0.0.1'].includes(location.hostname) &&
      location.port === '8153'))
) {
  window.cineAccount = (() => {
    const utf8 = new TextEncoder()
    const hex = (data) =>
      [...new Uint8Array(data)]
        .map((x) => x.toString(16).padStart(2, '0'))
        .join('')
    const sha = async (text) =>
      hex(await crypto.subtle.digest('SHA-256', utf8.encode(text)))
    async function derive(name, password) {
      const key = await crypto.subtle.importKey(
        'raw',
        utf8.encode(password),
        'PBKDF2',
        false,
        ['deriveBits'],
      )
      return hex(
        await crypto.subtle.deriveBits(
          {
            name: 'PBKDF2',
            hash: 'SHA-256',
            salt: utf8.encode('CineAtlas:v1:' + name),
            iterations: 600000,
          },
          key,
          256,
        ),
      )
    }
    async function request(action, data = {}) {
      let response, body
      try {
        response = await fetch('/api/sync', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          redirect: 'error',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, ...data }),
          signal: AbortSignal.timeout(18000),
        })
        body = await response.json()
      } catch {
        throw new Error('未能确认同步，请检查网络并重试')
      }
      if (!response.ok && !body?.conflict)
        throw new Error(body?.error || '请求失败，请稍后重试')
      return body
    }
    const read = (user) =>
      request('read', user ? { id: user.id, version: user.version } : {})
    async function write(user, data) {
      const result = await request('write', {
        id: user.id,
        version: user.version,
        data,
      })
      return result.conflict
        ? result
        : { ...user, version: result.version, data }
    }
    const nav = (where, title) =>
      button('account:' + where, title, title, 'textLink')
    const field = (name, title, auto, placeholder, max, type = 'text') =>
      `<label>${title}<input name="${name}" type="${type}" required maxlength="${max}" autocomplete="${auto}" autocapitalize="none" spellcheck="false" placeholder="${placeholder}"></label>`
    function screen(page, user) {
      const name = user ? escapeText(user.name) : ''
      if (page === 'manage')
        return (
          head('管理账号') +
          `
        <form class="vault"><strong>${name}</strong><p>云端有 ${user.data.saved.length} 个收藏和 ${Object.keys(user.data.diary).length} 条评分或短评。退出登录后，只显示本机的访客记录。</p>
        <small role="status"></small><button class="primary">退出登录</button></form>
        <div class="accountLinks">${nav('import', '导入本机记录')}${nav('delete', '注销账号')}</div>`
        )
      const fresh = ['register', 'reset'].includes(page)
      const remove = page === 'delete'
      const [title, label] = {
        login: ['登录同步', '登录'],
        register: ['创建账号', '创建并登录'],
        reset: ['找回账号', '重置密码并登录'],
        delete: ['注销账号', '永久删除账号'],
      }[page]
      return (
        head(title) +
        `<form class="vault">
        <p>${
          remove
            ? '将永久删除 ' +
              name +
              ' 的云端收藏、评分和影评。本机访客记录不受影响。'
            : page === 'reset'
              ? '用之前保存的恢复码设置新密码。重置后，旧码将失效，其他设备将退出登录。'
              : '在手机和电脑上使用同一账号，继续收藏导演、电影，记录自己的评分和短评。'
        }</p>
        ${remove ? '' : field('username', '用户名', 'username', '3–24 位中文、字母、数字、下划线或短横线', 24)}
        ${page === 'reset' ? field('code', '旧恢复码', 'off', '输入之前保存的恢复码', 64) : ''}
        ${field('password', fresh ? '设置新密码' : '密码', fresh ? 'new-password' : 'current-password', fresh ? '至少 12 个字符，请使用独立密码' : '输入密码', 128, 'password')}
        ${
          fresh
            ? `
          ${field('repeat', '确认密码', 'new-password', '再次输入密码', 128, 'password')}
          <section class="keyCard"><b>${page === 'reset' ? '新' : ''}一次性恢复码</b>
          <p>忘记密码时，凭用户名和此码找回。离开此页后无法查看，请单独保存，切勿分享。</p>
          <code></code><button type="button" class="textLink" data-copy-key>复制恢复码</button></section>
          <label class="consent"><input type="checkbox" required>我已保存用户名和恢复码</label>`
            : ''
        }
        ${remove ? '<label class="consent"><input type="checkbox" required>确认删除，无法恢复</label>' : ''}
        <small role="status"></small><button class="primary">${label}</button></form>
        ${page === 'login' ? '<div class="accountLinks">' + nav('register', '创建账号') + nav('reset', '忘记密码') + '</div>' : ''}`
      )
    }
    function bind(form, page) {
      const output = form.querySelector('code')
      if (!output) return
      output.textContent = hex(crypto.getRandomValues(new Uint8Array(16)))
        .match(/.{4}/g)
        .join('-')
      form.querySelector('[data-copy-key]').onclick = async (e) => {
        const btn = e.currentTarget
        try {
          await navigator.clipboard.writeText(output.textContent)
          btn.textContent = '已复制，请妥善保存'
        } catch {
          btn.textContent = '请选中上方恢复码复制'
        }
      }
    }
    const recoveryHash = (s) => sha(s.replace(/[\s-]/g, '').toLowerCase())
    async function submit(page, form, user) {
      if (page === 'manage') {
        await request('logout')
        return { user: null, message: '已退出，当前显示访客记录' }
      }
      const data = Object.fromEntries(new FormData(form))
      const name = user?.name || data.username.trim().toLowerCase()
      if (!/^[a-z0-9_\u4e00-\u9fff-]{3,24}$/u.test(name))
        throw new Error('用户名限 3–24 位中文、字母、数字、下划线或短横线')
      const args = { name }
      if (page === 'register' || page === 'reset') {
        if (Array.from(data.password.trim()).length < 12)
          throw new Error('密码至少需要 12 个字符')
        if (data.password !== data.repeat) throw new Error('两次密码输入不一致')
        args.nextRecovery = await recoveryHash(
          form.querySelector('code').textContent,
        )
        if (page === 'reset') args.recovery = await recoveryHash(data.code)
      }
      if (page === 'delete') args.id = user.id
      args.proof = await derive(name, data.password)
      if (!form.isConnected) throw new Error('已取消')
      const result = await request(page, args)
      return {
        user: result,
        message: result ? '已登录 · 个人记录仅自己可见' : '已删除云端账号',
      }
    }
    return { read, write, screen, bind, submit }
  })()
}
