import { useEffect, useLayoutEffect } from 'react'
import { useLocation, useNavigation } from 'react-router'

const PENDING = 'data-pending'

type Destination = { pathname: string; search: string }

const leadsTo = (
  link: HTMLAnchorElement,
  { pathname, search }: Destination
): boolean =>
  !link.getAttribute('href')?.startsWith('#') &&
  link.origin === window.location.origin &&
  link.pathname === pathname &&
  link.search === search

const linksLeadingTo = (destination: Destination): HTMLAnchorElement[] =>
  [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].filter((link) =>
    leadsTo(link, destination)
  )

let heldLinks: HTMLAnchorElement[] = []

const releaseHeldLinks = (): void => {
  for (const link of heldLinks) {
    link.removeAttribute(PENDING)
  }

  heldLinks = []
}

/**
 * Marks the links leading to `path` the moment it is asked for, before the
 * router or React has done anything. With the next page's chunk already
 * loaded the router never reports a navigation, and React renders the whole
 * page before it starts the view transition: hundreds of milliseconds on a
 * phone in which the page would otherwise not answer the press.
 */
export const holdPendingLinksTo = (path: string): void => {
  const { origin, pathname, search } = new URL(path, window.location.href)

  if (origin !== window.location.origin) {
    return
  }

  releaseHeldLinks()
  heldLinks = linksLeadingTo({ pathname, search })

  for (const link of heldLinks) {
    link.setAttribute(PENDING, '')
  }
}

/**
 * Marks `data-pending` on every link on screen that leads exactly where the
 * router is going — same path, same query; a fragment-only link never — until it gets there: the press shows it went through for the beat
 * before the next page or its skeleton stands. Set on the DOM rather than
 * through each link, since a header, a row and a button are drawn by
 * different components and none of them knows a navigation is on its way.
 * A link held by `holdPendingLinksTo` lets go as the router settles, in the
 * commit that lands the page, so the page left is captured still pending.
 */
export const useMarkPendingLinks = (): void => {
  const { location, state } = useNavigation()
  const { key } = useLocation()
  const pathname = location?.pathname ?? null
  const search = location?.search ?? ''

  useLayoutEffect(() => {
    if (state === 'idle') {
      releaseHeldLinks()
    }
  }, [key, state])

  useEffect(() => {
    if (pathname === null) {
      return
    }

    const links = linksLeadingTo({ pathname, search })

    for (const link of links) {
      link.setAttribute(PENDING, '')
    }

    return () => {
      for (const link of links) {
        link.removeAttribute(PENDING)
      }
    }
  }, [pathname, search])
}
