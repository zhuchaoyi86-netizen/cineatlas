// Static-site adaptation of the React Bits BlurText focus and FadeContent
// effects. See assets/react-bits-LICENSE.md. All tracks use the document clock.
function dissolve(box, previous, director) {
  const current = box.firstElementChild
  const from = previous?.dataset.director
  if (reduceMotion.matches || String(director.i) === from) return
  const direction = from && D[from].x > director.x ? -1 : 1
  const start = document.timeline.currentTime
  const track = (
    el,
    frames,
    duration,
    delay = 0,
    easing = 'cubic-bezier(.22,.72,.18,1)',
  ) => {
    if (!el) return
    const animation = el.animate(frames, {
      duration,
      delay,
      easing,
      fill: 'backwards',
    })
    if (start != null) animation.startTime = start
    return animation
  }
  const small = mobile()
  if (previous && from) {
    previous.classList.add('outFrame')
    previous.inert = true
    previous.setAttribute('aria-hidden', 'true')
    previous
      .querySelectorAll('[data-do]')
      .forEach((el) => el.removeAttribute('data-do'))
    box.append(previous)
    track(previous, [{ opacity: 1 }, { opacity: 0 }], 440, 0, 'ease-in-out')
      .finished.finally(() => previous.remove())
      .catch(() => {})
    track(
      previous.querySelector('.photo img'),
      [{ scale: 1 }, { scale: 1.045 }],
      440,
    )
    for (const el of previous.querySelectorAll('.identity,.pad,.compact')) {
      track(
        el,
        [{ opacity: 1 }, { opacity: 0, translate: -9 * direction + 'px 0' }],
        185,
      )
    }
  }
  const first = from ? 45 : 0
  track(
    current.querySelector('.photo img'),
    [
      { scale: 1.085, translate: direction * 10 + 'px 0', opacity: 0.26 },
      { opacity: 1, offset: 0.63 },
      { scale: 1, translate: '0 0', opacity: 1 },
    ],
    960,
    first,
    'cubic-bezier(.27,.05,.14,1)',
  )
  const title = current.querySelector(small ? '.miniName strong' : 'h1')
  const chars = [...title.textContent]
  title.replaceChildren(
    ...chars.map((c, i) => {
      const unit = document.createElement('b')
      unit.textContent = c
      unit.className = 'focusChar'
      track(
        unit,
        [
          { filter: 'blur(7px)', opacity: 0, scale: 1.12 },
          { filter: 'blur(.5px)', opacity: 0.95, scale: 0.995, offset: 0.72 },
          { filter: 'blur(0px)', opacity: 1, scale: 1 },
        ],
        420,
        first + 80 + i * Math.min(31, 160 / chars.length),
        'cubic-bezier(.4,0,.25,1)',
      )
      return unit
    }),
  )
  current
    .querySelectorAll(
      small
        ? '.miniName small'
        : '.sceneCredit,.identity>span,.line,.bio,.subhead',
    )
    .forEach((el, i) => {
      track(
        el,
        [
          { opacity: 0, translate: '0 7px' },
          { opacity: 1, translate: '0 0' },
        ],
        470,
        first + 178 + i * 34,
      )
    })
  current
    .querySelectorAll(small ? '.compact img' : '.movies .tile')
    .forEach((el, i) => {
      track(
        el,
        [
          { opacity: 0, translate: direction * 16 + 'px 12px', scale: 0.95 },
          { opacity: 1, translate: '0 0', scale: 1 },
        ],
        510,
        first + 236 + i * 58,
      )
    })
}

// Dissolve the last still over the map without keeping a second interactive page.
function leaveCover() {
  if (reduceMotion.matches) return
  const still = modal.querySelector('.scene')
  if (!still) return
  const out = document.createElement('div')
  out.className = 'coverFade'
  out.ariaHidden = 'true'
  out.append(still)
  document.body.append(out)
  const opening = out.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 545,
    easing: 'cubic-bezier(.25,.45,.18,1)',
  })
  opening.finished.finally(() => out.remove()).catch(() => {})
}

function graphPositions() {
  const prior = new Map()
  if (reduceMotion.matches) return prior
  for (const node of $$('.vertex')) {
    const rect = node.querySelector('.portrait').getBoundingClientRect()
    if (rect.width) prior.set(node.dataset.subject, rect)
  }
  return prior
}
// Give recurring portraits a continuous route from the previous layout.
function moveGraph(prior) {
  if (reduceMotion.matches) return
  const ease = 'cubic-bezier(.21,.74,.22,1)'
  const located = $$('.vertex').map((el) => [
    el,
    el.querySelector('.portrait').getBoundingClientRect(),
    prior.get(el.dataset.subject),
  ])
  for (const [el, next, prev] of located) {
    if (prev) {
      const dx = prev.left - next.left + (prev.width - next.width) / 2
      const dy = prev.top - next.top + (prev.height - next.height) / 2
      if (Math.hypot(dx, dy) > 1) {
        el.style.transformOrigin = 'center ' + next.height / 2 + 'px'
        el.animate(
          [
            {
              transform:
                'translate(' +
                dx +
                'px,' +
                dy +
                'px) scale(' +
                prev.width / next.width +
                ')',
            },
            { transform: 'none' },
          ],
          { duration: 600, easing: ease },
        )
      }
    } else {
      el.animate(
        [
          { opacity: 0, transform: 'translateY(9px) scale(.96)' },
          { opacity: 1, transform: 'none' },
        ],
        {
          duration: 470,
          delay: prior.size ? 130 : 45,
          easing: ease,
          fill: 'backwards',
        },
      )
    }
  }
  for (const el of $$('.wires,.wireLabel,.workList,.graphBackdrop')) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 450,
      delay: 135,
      fill: 'backwards',
      easing: 'ease-out',
    })
  }
}
