import { useEffect } from 'react'
import { useNavigation } from 'react-router'

const PENDING = 'data-pending'

const leadsTo = (
  link: HTMLAnchorElement,
  { pathname, search }: { pathname: string; search: string }
): boolean =>
  !link.getAttribute('href')?.startsWith('#') &&
  link.origin === window.location.origin &&
  link.pathname === pathname &&
  link.search === search

/**
 * Marks `data-pending` on every link on screen that leads exactly where the
 * router is going — same path, same query; a fragment-only link never — until it gets there: the press shows it went through for the beat
 * before the next page or its skeleton stands. Set on the DOM rather than
 * through each link, since a header, a row and a button are drawn by
 * different components and none of them knows a navigation is on its way.
 */
export const useMarkPendingLinks = (): void => {
  const { location } = useNavigation()
  const pathname = location?.pathname ?? null
  const search = location?.search ?? ''

  useEffect(() => {
    if (pathname === null) {
      return
    }

    const links = [
      ...document.querySelectorAll<HTMLAnchorElement>('a[href]')
    ].filter((link) => leadsTo(link, { pathname, search }))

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
