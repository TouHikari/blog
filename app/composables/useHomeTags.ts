import type { InjectionKey, ShallowRef } from 'vue'

type Target = { readonly name: string | undefined }
type Source = ShallowRef<Target | undefined>
const homeTags: InjectionKey<{ hover: Source, focus: Source }> = Symbol('homeTags')

export function provideHomeTags() {
  const hover = shallowRef<Target>()
  const focus = shallowRef<Target>()
  provide(homeTags, { hover, focus })

  const clear = () => {
    hover.value = undefined
    focus.value = undefined
  }
  const pointer = (event: PointerEvent) => {
    focus.value = undefined
    if (event.pointerType !== 'mouse') hover.value = undefined
  }
  onMounted(() => {
    window.addEventListener('blur', clear)
    window.addEventListener('pointerdown', pointer, true)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('blur', clear)
    window.removeEventListener('pointerdown', pointer, true)
  })
  return computed(() => (hover.value ?? focus.value)?.name)
}

export function useHomeTag(name: () => string | undefined) {
  const state = inject(homeTags, null)
  if (!state) return {}
  const { hover, focus } = state
  const target = { get name() { return name() } }
  const leave = () => {
    if (hover.value === target) hover.value = undefined
  }
  const blur = () => {
    if (focus.value === target) focus.value = undefined
  }
  onBeforeUnmount(() => {
    leave()
    blur()
  })
  const status = computed(() => {
    const current = hover.value ?? focus.value
    if (current === target) return 'home-tag is-primary'
    return current?.name && current.name === target.name ? 'home-tag is-related' : 'home-tag'
  })
  return computed(() => ({
    class: status.value,
    onPointerenter(event: PointerEvent) {
      if (event.pointerType === 'mouse') hover.value = target
    },
    onPointerleave: leave,
    onFocus(event: FocusEvent) {
      if (!(event.target instanceof HTMLElement) || !event.target.matches(':focus-visible')) return
      hover.value = undefined
      focus.value = target
    },
    onBlur: blur
  }))
}
