import { describe, expect, it } from 'vitest'
import { isInputFocused, isModalOpen } from '~/utils/helpers'

describe('isInputFocused', () => {
  it('returns false when nothing is focused', () => {
    expect(isInputFocused()).toBe(false)
  })

  it('returns true when an input is focused', () => {
    const input = document.createElement('input')
    document.body.appendChild(input)
    input.focus()

    expect(isInputFocused()).toBe(true)

    document.body.removeChild(input)
  })

  it('returns true when a contenteditable element is focused', () => {
    const editable = document.createElement('div')
    editable.setAttribute('contenteditable', 'true')
    document.body.appendChild(editable)
    editable.focus()

    expect(isInputFocused()).toBe(true)

    document.body.removeChild(editable)
  })
})

describe('isModalOpen', () => {
  it('returns false when no modal is open', () => {
    const closedDialog = document.createElement('dialog')
    document.body.appendChild(closedDialog)

    expect(isModalOpen()).toBe(false)

    closedDialog.remove()
  })

  it('returns true when a <dialog> is open', () => {
    const dialog = document.createElement('dialog')
    dialog.setAttribute('open', '')
    document.body.appendChild(dialog)

    expect(isModalOpen()).toBe(true)

    dialog.remove()
  })
})
