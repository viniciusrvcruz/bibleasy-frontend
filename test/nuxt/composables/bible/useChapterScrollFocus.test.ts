import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useChapterScrollFocus } from '~/composables/bible/useChapterScrollFocus'

const mounted: Array<{ unmount: () => void }> = []

async function mountReader({ withContainer = true } = {}) {
  const chapter = ref(1)
  const containerRef = ref<HTMLElement | null>(null)

  const TestComponent = defineComponent({
    setup() {
      useChapterScrollFocus(containerRef, chapter)

      return () => withContainer
        ? h('div', { ref: containerRef, tabindex: '-1', id: 'container' }, [
            h('button', { id: 'inner-button' }, 'Referência'),
          ])
        : h('div')
    },
  })

  const wrapper = await mountSuspended(TestComponent, { attachTo: document.body })
  mounted.push(wrapper)

  const container = () => document.getElementById('container')

  const changeChapter = async () => {
    chapter.value++
    await nextTick()
  }

  return { container, changeChapter }
}

function appendFocusedInput() {
  const input = document.createElement('input')
  document.body.appendChild(input)
  input.focus()
  return input
}

function appendOpenModal() {
  const toggle = document.createElement('input')
  toggle.type = 'checkbox'
  toggle.className = 'modal-toggle'
  toggle.checked = true
  document.body.appendChild(toggle)
}

afterEach(() => {
  mounted.splice(0).forEach(wrapper => wrapper.unmount())
  vi.restoreAllMocks()
  ;(document.activeElement as HTMLElement | null)?.blur()
  document.body.innerHTML = ''
})

describe('useChapterScrollFocus', () => {
  it('focuses the scroll container on mount so arrow keys scroll the chapter', async () => {
    const { container } = await mountReader()

    expect(document.activeElement).toBe(container())
  })

  it('focuses without scrolling, so a #v<n> verse jump is not undone', async () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')

    await mountReader()

    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
  })

  it('takes focus back after a chapter change left it on the body', async () => {
    const { container, changeChapter } = await mountReader()

    container()!.blur()
    expect(document.activeElement).toBe(document.body)

    await changeChapter()

    expect(document.activeElement).toBe(container())
  })

  it('takes focus from a link outside the reader (e.g. the next-chapter button)', async () => {
    const { container, changeChapter } = await mountReader()
    const link = document.createElement('a')
    link.href = '#'
    document.body.appendChild(link)
    link.focus()

    await changeChapter()

    expect(document.activeElement).toBe(container())
  })

  it('keeps focus on an element already inside the reader', async () => {
    const { changeChapter } = await mountReader()
    const innerButton = document.getElementById('inner-button')!
    innerButton.focus()

    await changeChapter()

    expect(document.activeElement).toBe(innerButton)
  })

  it('does not steal focus from a field the user is typing in', async () => {
    const input = appendFocusedInput()

    const { changeChapter } = await mountReader()
    await changeChapter()

    expect(document.activeElement).toBe(input)
  })

  it('does not move focus behind an open modal', async () => {
    appendOpenModal()

    const { container } = await mountReader()

    expect(document.activeElement).not.toBe(container())
  })

  it('does nothing without a container', async () => {
    const { changeChapter } = await mountReader({ withContainer: false })

    await expect(changeChapter()).resolves.toBeUndefined()
    expect(document.activeElement).toBe(document.body)
  })
})
