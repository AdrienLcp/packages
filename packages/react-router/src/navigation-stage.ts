import type React from 'react'
import {
  createElement,
  type ReactNode,
  useLayoutEffect,
  ViewTransition,
  type ViewTransitionProps
} from 'react'
import { type Location, useLocation } from 'react-router'

import { useSlowNavigation } from './slow-navigation.ts'

export type NavigationStageProps = Pick<
  ViewTransitionProps,
  'enter' | 'exit' | 'share' | 'update'
> & {
  /** The page on screen: the root route's `<Outlet />`. */
  children: ReactNode
  /**
   * The page an address opens, so two addresses of one page (a sheet and the
   * next) swap nothing: a route pattern, or any name for it (default: the
   * pathname itself).
   */
  pageOf?: (pathname: string) => string | null
  /**
   * The skeleton of the page a navigation is loading, drawn once it outlasts
   * a beat; `null` keeps the page being left up until the next one lands. It
   * already waited its beat, so it stands at once rather than fading in after
   * another.
   */
  skeletonOf: (location: Location) => ReactNode
  /** A reload of the page's data stands as the page's own skeleton too (default: `false`). */
  withReload?: boolean
}

/**
 * The page, cross-faded into the next one — through the next one's skeleton
 * once its chunk or its data outlasts a beat. Keyed on the page, the leaving
 * and the arriving pictures are two subtrees of one `<ViewTransition>`, named
 * `fade-leave` and `fade-reveal` unless `enter` and `exit` say otherwise
 * (`skeleton.view-transitions` from `@adrienlcp/styles/skeleton` fades the
 * leaving one out, then the arriving one in). Each class prop takes what
 * `<ViewTransition>` takes, a class per transition type included
 * (`{ forward: 'slide-in', default: 'fade-reveal' }`); a page's own named
 * `<ViewTransition>`s, shared elements included, are left to themselves.
 * A skeleton is the top of the page to come, so it is shown scrolled to the top.
 */
export const NavigationStage: React.FC<NavigationStageProps> = ({
  children,
  enter = 'fade-reveal',
  exit = 'fade-leave',
  pageOf,
  share,
  skeletonOf,
  update,
  withReload
}) => {
  const location = useLocation()
  const slow = useSlowNavigation({ withReload })
  const pageAt = (pathname: string): string => pageOf?.(pathname) ?? pathname
  const here = pageAt(location.pathname)
  const coming = slow === null ? null : pageAt(slow.pathname)
  const isReload = slow !== null && slow.key === location.key
  const skeleton =
    slow !== null && (coming !== here || isReload) ? skeletonOf(slow) : null
  const isWaiting = skeleton !== null && skeleton !== undefined

  useLayoutEffect(() => {
    if (isWaiting && !isReload) {
      window.scrollTo({ top: 0 })
    }
  }, [isWaiting, isReload])

  return createElement(
    ViewTransition,
    {
      default: 'none',
      enter,
      exit,
      key: isWaiting ? `${coming} waiting` : here,
      share,
      update
    },
    isWaiting ? skeleton : children
  )
}
