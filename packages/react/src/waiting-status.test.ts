import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { WAITING_STATUS_DELAY_MS, WaitingStatus } from './waiting-status.ts'

describe('WaitingStatus', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('[waiting-status] mounts its live region empty and says the label once the wait outlasts a beat', () => {
    const host = document.createElement('div')
    const root = createRoot(host)

    act(() => {
      root.render(createElement(WaitingStatus, { label: 'Loading' }))
    })

    const status = host.querySelector('[role="status"]')

    expect(status?.textContent).toBe('')

    act(() => {
      vi.advanceTimersByTime(WAITING_STATUS_DELAY_MS)
    })

    expect(status?.textContent).toBe('Loading')

    act(() => {
      root.unmount()
    })
  })
})
