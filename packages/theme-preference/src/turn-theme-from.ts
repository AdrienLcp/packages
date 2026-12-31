import { flushSync } from 'react-dom'

let latestTurn: ViewTransition | null = null

/**
 * Runs `turn`, which switches the theme, inside a view transition that the
 * stylesheet opens from the middle of `origin`: `--press-x` and `--press-y`
 * on `<html>` say where, `data-theme-turns` that a theme is turning.
 *
 * The switch happens whatever becomes of the animation: with no `origin`, or
 * in a browser without view transitions, `turn` runs at once.
 */
export const turnThemeFrom = ({
  origin,
  turn
}: {
  origin: Element | null | undefined
  turn: () => void
}): void => {
  if (
    origin === null ||
    origin === undefined ||
    !('startViewTransition' in document)
  ) {
    turn()
    return
  }

  const { height, left, top, width } = origin.getBoundingClientRect()
  const root = document.documentElement
  root.style.setProperty('--press-x', `${left + width / 2}px`)
  root.style.setProperty('--press-y', `${top + height / 2}px`)
  root.dataset.themeTurns = ''

  // A function, never `{ types, update }`: Chrome 111 to 124 throws on the
  // object, and the theme would not switch at all.
  const transition = document.startViewTransition(() => flushSync(turn))
  latestTurn = transition

  // A second press skips the turn still running, which then finishes while
  // the new one plays: only the latest takes the mark off.
  const endTurn = (): void => {
    if (latestTurn === transition) {
      latestTurn = null
      delete root.dataset.themeTurns
    }
  }

  // A skipped transition (a hidden tab, a second press) rejects `ready`. An
  // error thrown by `turn` still surfaces, through `updateCallbackDone`.
  transition.ready.catch(() => undefined)
  transition.finished.then(endTurn, endTurn)
}
