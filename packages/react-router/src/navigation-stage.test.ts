import { act, createElement } from 'react'
import { Link } from 'react-aria-components'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { AriaRouterProvider } from './aria-router-provider.ts'
import { NavigationStage } from './navigation-stage.ts'

let root: Root | null = null

beforeAll(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
})

afterEach(() => {
  act(() => root?.unmount())
  document.body.replaceChildren()
  root = null
})

const pause = (ms: number): Promise<void> =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms))
  })

/** A router whose `/slow` page waits on a loader the test lets go of. */
const mount = async () => {
  let land = (): void => undefined
  const router = createMemoryRouter(
    [
      {
        children: [
          {
            element: createElement(
              'nav',
              null,
              createElement(Link, { href: '/slow' }, 'Slow'),
              createElement(Link, { href: '/' }, 'Home')
            ),
            index: true
          },
          {
            element: 'Slow page',
            loader: () =>
              new Promise<null>((resolve) => {
                land = () => resolve(null)
              }),
            path: 'slow'
          }
        ],
        element: createElement(
          AriaRouterProvider,
          null,
          createElement(NavigationStage, {
            children: createElement(Outlet),
            skeletonOf: ({ pathname }) => `Skeleton of ${pathname}`
          })
        ),
        path: '/'
      }
    ],
    { initialEntries: ['/'] }
  )
  const container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)

  await act(async () => {
    root?.render(createElement(RouterProvider, { router }))
  })

  const slowLink = (): HTMLAnchorElement | null =>
    [...container.querySelectorAll('a')].find(
      (anchor) => anchor.textContent === 'Slow'
    ) ?? null

  return { container, land: () => act(async () => land()), router, slowLink }
}

describe('NavigationStage', () => {
  it('[beat] keeps the page being left through a short wait, its link pending', async () => {
    const { container, router, slowLink } = await mount()

    await act(async () => {
      void router.navigate('/slow')
    })

    expect(container.textContent).toContain('Slow')
    expect(container.textContent).not.toContain('Skeleton')
    expect(slowLink()?.hasAttribute('data-pending')).toBe(true)
  })

  it('[beat] stands the next page as its skeleton once the wait outlasts a beat', async () => {
    const { container, router } = await mount()

    await act(async () => {
      void router.navigate('/slow')
    })
    await pause(320)

    expect(container.textContent).toBe('Skeleton of /slow')
  })

  it('[beat] the page lands in the skeleton’s place, and no link stays pending', async () => {
    const { container, land, router, slowLink } = await mount()

    await act(async () => {
      void router.navigate('/slow')
    })
    const link = slowLink()
    await pause(320)
    await land()

    expect(container.textContent).toBe('Slow page')
    expect(link?.hasAttribute('data-pending')).toBe(false)
  })
})
