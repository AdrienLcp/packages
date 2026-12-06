import { startTransition, useEffect, useState } from 'react'
import {
  type Location,
  useLocation,
  useNavigation,
  useRevalidator
} from 'react-router'

/** Under this a wait shows nothing new, whatever the app's motion tokens say. */
const SHORTEST_BEAT_MS = 250

const durationMs = (value: string): number | null => {
  const match = /^\s*([\d.]+)(ms|s)\s*$/.exec(value)

  if (match === null) {
    return null
  }

  return Number(match[1]) * (match[2] === 's' ? 1000 : 1)
}

/**
 * The beat a wait is allowed before its skeleton shows: the app's
 * `--transition-base`, which `skeleton.after-a-beat` waits as well, and never
 * under 250ms — reduced motion sets the token to zero, and a skeleton flashing
 * on every quick navigation is no less motion.
 */
const beatMs = (): number =>
  Math.max(
    SHORTEST_BEAT_MS,
    durationMs(
      getComputedStyle(document.documentElement).getPropertyValue(
        '--transition-base'
      )
    ) ?? SHORTEST_BEAT_MS
  )

export type SlowNavigationOptions = {
  /** A reload of the current page's data counts as a navigation to it (default: `false`). */
  withReload?: boolean
}

/**
 * Where a navigation is going once it has been on its way for a beat, `null`
 * before then and while nothing is: a wait settled sooner leaves the page
 * being left on screen. The answer changes inside `startTransition`, so a
 * `<ViewTransition>` keyed on it cross-fades the page into the skeleton.
 */
export const useSlowNavigation = ({
  withReload = false
}: SlowNavigationOptions = {}): Location | null => {
  const navigation = useNavigation()
  const current = useLocation()
  const revalidator = useRevalidator()
  const isReloading = withReload && revalidator.state === 'loading'
  const pending = navigation.location ?? (isReloading ? current : null)
  const pendingKey =
    pending === null
      ? null
      : `${navigation.location === undefined ? 'reload' : 'to'} ${pending.key}`
  const [slowKey, setSlowKey] = useState<string | null>(null)

  useEffect(() => {
    if (pendingKey === null) {
      setSlowKey(null)
      return
    }

    const timer = window.setTimeout(() => {
      startTransition(() => setSlowKey(pendingKey))
    }, beatMs())

    return () => window.clearTimeout(timer)
  }, [pendingKey])

  return pendingKey !== null && slowKey === pendingKey ? pending : null
}
