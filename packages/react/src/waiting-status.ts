import { createElement, type ReactNode, useEffect, useState } from 'react'

/**
 * A good connection settles most waits inside this, and a wait announced and
 * over within it is noise nobody needed to hear.
 */
export const WAITING_STATUS_DELAY_MS = 250

const VISUALLY_HIDDEN = {
  border: 0,
  clipPath: 'inset(50%)',
  height: '1px',
  margin: '-1px',
  overflow: 'hidden',
  padding: 0,
  position: 'absolute',
  whiteSpace: 'nowrap',
  width: '1px'
} as const

/**
 * What a skeleton says to somebody who cannot see it: the skeleton is the
 * wait's picture and stays `aria-hidden`, so the words go here. The live region
 * is mounted empty and filled once the wait outlasts a beat, since a
 * `role="status"` that arrives already holding its text is a change no screen
 * reader watched happen.
 *
 * ```tsx
 * <WaitingStatus label={translate('loading')} />
 * ```
 */
export const WaitingStatus = ({
  label
}: {
  /** What is being waited on, said once the wait outlasts `WAITING_STATUS_DELAY_MS`. */
  label: string
}): ReactNode => {
  const [hasWaited, setHasWaited] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setHasWaited(true)
    }, WAITING_STATUS_DELAY_MS)

    return () => {
      window.clearTimeout(timer)
    }
  }, [])

  return createElement(
    'p',
    { role: 'status', style: VISUALLY_HIDDEN },
    hasWaited ? label : ''
  )
}
