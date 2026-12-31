const scope = '.reading-prose, .page-home-slot, .identity, .content-prose article > .summary'
const skip = 'pre, math, .katex, .mermaid-block, .alert-content, .slogan-container, .session-log, .about-contacts, .identity h2, [contenteditable=true]'
const candidate = 'p, a, strong, em, code, .summary'
const term = /^(?:\p{Script=Han}{2,6}|\d{4}\s?年|\d+(?:\.\d+)?\s?(?:[KMGT]?i?B|[µmn]?s|[kMG]?Hz|px)|[A-Z][a-z]{2,10} [A-Z][a-z]{2,10}|(?:Vue|Node\.js|Cortex|Android|Nuxt) \d+(?:\.\d+)*)$/u

function classify(element: Element) {
  if (!element.closest(scope) || element.closest(skip)) return
  const text = element.textContent?.trim() ?? ''
  if (element.localName === 'p' || element.classList.contains('summary')) {
    const han = text.match(/\p{Script=Han}/gu)?.length ?? 0
    element.toggleAttribute('data-flow-short', text.length < 34 || !han || (text.length < 68 && han / text.length < .52))
    return
  }
  if (element instanceof HTMLAnchorElement) {
    element.toggleAttribute('data-flow-external', element.hasAttribute('href') && /^https?:$/.test(element.protocol) && element.origin !== location.origin)
  }
  if (element.childElementCount === 0 && !element.closest('td, th, .summary')) {
    element.toggleAttribute('data-flow-term', term.test(text))
  } else {
    element.removeAttribute('data-flow-term')
  }
}

export default defineNuxtPlugin(nuxt => {
  // 保留 Vue 的文本节点和搜索 Range，排版只标记现有元素。
  const observer = new MutationObserver(records => {
    const changed = new Set<Element>()
    for (const record of records) {
      const target = record.target instanceof Element ? record.target : record.target.parentElement
      if (!target || target.closest(skip)) continue
      if (record.type !== 'childList' && !target.closest(scope)) continue
      const inline = target.closest(candidate)
      if (inline) changed.add(inline)
      const paragraph = target.closest('p, .summary')
      if (paragraph) changed.add(paragraph)
      for (const node of record.addedNodes) {
        if (!(node instanceof Element) || node.matches(skip)) continue
        if (node.matches(candidate)) changed.add(node)
        node.querySelectorAll(candidate).forEach(item => changed.add(item))
      }
    }
    changed.forEach(classify)
  })

  function attach() {
    observer.disconnect()
    for (const main of document.querySelectorAll('main.main-content')) {
      main.querySelectorAll(scope).forEach(root => {
        if (root.matches(candidate)) classify(root)
        root.querySelectorAll(candidate).forEach(classify)
      })
      observer.observe(main, { subtree: true, childList: true, characterData: true, attributeFilter: ['href'] })
    }
  }

  nuxt.hook('app:mounted', () => {
    attach()
    const stop = nuxt.hook('page:finish', attach)
    if (import.meta.hot) import.meta.hot.dispose(() => {
      stop()
      observer.disconnect()
    })
  })
})
