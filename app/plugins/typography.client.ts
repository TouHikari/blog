const scope = '.reading-prose, .identity, .content-prose article > .summary'
const skip = 'pre, math, .katex, .mermaid-block, .alert-content, .slogan-container, .session-log, .about-contacts, .identity h2, [contenteditable=true]'
const candidate = 'p, a, strong, em, code, .summary'
const term = /^(?:\p{Script=Han}{2,6}|\d{4}\s?年|\d+(?:\.\d+)?\s?(?:[KMGT]?i?B|[µmn]?s|[kMG]?Hz|px)|[A-Z][a-z]{2,10} [A-Z][a-z]{2,10}|(?:Vue|Node\.js|Cortex|Android|Nuxt) \d+(?:\.\d+)*)$/u

function shortFlow(text: string) {
  if (text.length < 34) return true
  if (text.length >= 68) return !/\p{Script=Han}/u.test(text)
  return (text.match(/\p{Script=Han}/gu)?.length ?? 0) / text.length < .52
}

function classify(element: Element) {
  if (!element.closest(scope) || element.closest(skip)) return
  if (element.localName === 'p' || element.classList.contains('summary')) {
    element.toggleAttribute('data-flow-short', shortFlow(element.textContent?.trim() ?? ''))
    return
  }
  if (element instanceof HTMLAnchorElement) {
    element.toggleAttribute('data-flow-external', element.hasAttribute('href') && /^https?:$/.test(element.protocol) && element.origin !== location.origin)
  }
  if (element.childElementCount === 0 && !element.closest('td, th, .summary')) {
    element.toggleAttribute('data-flow-term', term.test(element.textContent?.trim() ?? ''))
  } else {
    element.removeAttribute('data-flow-term')
  }
}

export default defineNuxtPlugin(nuxt => {
  // 保留 Vue 的文本节点和搜索 Range，排版只标记现有元素。
  const observers = new Map<Element, MutationObserver>()
  function onChanges(records: MutationRecord[]) {
    const changed = new Set<Element>()
    for (const record of records) {
      const target = record.target instanceof Element ? record.target : record.target.parentElement
      if (!target?.isConnected || target.closest(skip)) continue
      if (!target.closest(scope)) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element) || !node.isConnected || node.matches(skip)) continue
          if (node.matches(scope)) collect(node)
          else node.querySelectorAll(scope).forEach(collect)
        }
        continue
      }
      const inline = target.closest(candidate)
      if (inline) changed.add(inline)
      const paragraph = target.closest('p, .summary')
      if (paragraph) changed.add(paragraph)
      for (const node of record.addedNodes) {
        if (node instanceof Element && node.isConnected && !node.matches(skip)) collect(node)
      }
    }
    changed.forEach(classify)

    function collect(root: Element) {
      if (root.matches(candidate)) changed.add(root)
      root.querySelectorAll(candidate).forEach(item => changed.add(item))
    }
  }

  function attach() {
    const mains = new Set(document.querySelectorAll('main.main-content'))
    for (const [main, observer] of observers) {
      if (mains.has(main)) continue
      observer.disconnect()
      observers.delete(main)
    }
    for (const main of mains) {
      if (observers.has(main)) continue
      main.querySelectorAll(scope).forEach(root => {
        if (root.matches(candidate)) classify(root)
        root.querySelectorAll(candidate).forEach(classify)
      })
      const observer = new MutationObserver(onChanges)
      observer.observe(main, { subtree: true, childList: true, characterData: true, attributeFilter: ['href'] })
      observers.set(main, observer)
    }
  }

  nuxt.hook('app:mounted', () => {
    attach()
    const stop = nuxt.hook('page:finish', attach)
    if (import.meta.hot) import.meta.hot.dispose(() => {
      stop()
      observers.forEach(observer => observer.disconnect())
      observers.clear()
    })
  })
})
