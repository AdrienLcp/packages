import { afterEach, describe, expect, it, vi } from 'vitest'

import { turnThemeFrom } from './turn-theme-from.ts'

const root = document.documentElement

/** A browser whose transitions the test ends itself. */
const stubViewTransitions = () => {
  const transitions: {
    finished: PromiseWithResolvers<void>
    ready: PromiseWithResolvers<void>
  }[] = []

  const startViewTransition = vi.fn((update: () => void) => {
    const transition = {
      finished: Promise.withResolvers<void>(),
      ready: Promise.withResolvers<void>()
    }
    transitions.push(transition)
    update()

    return {
      finished: transition.finished.promise,
      ready: transition.ready.promise
    }
  })
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: startViewTransition
  })

  return { startViewTransition, transitions }
}

const originAt = (rect: DOMRect): Element => {
  const origin = document.createElement('button')
  vi.spyOn(origin, 'getBoundingClientRect').mockReturnValue(rect)

  return origin
}

const flushPromises = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0))

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition')
  delete root.dataset.themeTurns
  root.removeAttribute('style')
})

describe('turnThemeFrom', () => {
  it('[turn] switches at once in a browser without view transitions', () => {
    const turn = vi.fn()

    turnThemeFrom({ origin: originAt(new DOMRect()), turn })

    expect(turn).toHaveBeenCalledOnce()
    expect(root.dataset.themeTurns).toBeUndefined()
  })

  it('[turn] switches at once with nowhere to open from', () => {
    const { startViewTransition } = stubViewTransitions()
    const turn = vi.fn()

    turnThemeFrom({ origin: null, turn })

    expect(turn).toHaveBeenCalledOnce()
    expect(startViewTransition).not.toHaveBeenCalled()
  })

  it('[turn] opens from the middle of the origin, marked until it ends', async () => {
    const { startViewTransition, transitions } = stubViewTransitions()
    const turn = vi.fn()

    turnThemeFrom({ origin: originAt(new DOMRect(10, 20, 40, 60)), turn })

    expect(startViewTransition).toHaveBeenCalledWith(expect.any(Function))
    expect(turn).toHaveBeenCalledOnce()
    expect(root.style.getPropertyValue('--press-x')).toBe('30px')
    expect(root.style.getPropertyValue('--press-y')).toBe('50px')
    expect(root.dataset.themeTurns).toBe('')

    transitions[0]?.finished.resolve()
    await flushPromises()
    expect(root.dataset.themeTurns).toBeUndefined()
  })

  it('[turn] keeps the mark when a second press skips the first turn', async () => {
    const { transitions } = stubViewTransitions()
    const origin = originAt(new DOMRect())

    turnThemeFrom({ origin, turn: () => undefined })
    turnThemeFrom({ origin, turn: () => undefined })

    // Unhandled, this rejection would fail the run.
    transitions[0]?.ready.reject(new DOMException('Skipped', 'AbortError'))
    transitions[0]?.finished.resolve()
    await flushPromises()
    expect(root.dataset.themeTurns).toBe('')

    transitions[1]?.finished.resolve()
    await flushPromises()
    expect(root.dataset.themeTurns).toBeUndefined()
  })
})
