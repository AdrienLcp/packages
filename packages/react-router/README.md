# @adrienlcp/react-router

For apps whose links are
[react-aria-components](https://react-spectrum.adobe.com/react-aria/) and
whose routes are [react-router](https://reactrouter.com/): the wiring every
one of them repeats, kept in one version across them. React 19,
`react-aria-components` and `react-router` are peers.

```bash
pnpm add @adrienlcp/react-router
```

## Links that navigate on the client

```tsx
import { AriaRouterProvider } from '@adrienlcp/react-router'
import { ViewTransition } from 'react'
import { Outlet, useLocation } from 'react-router'

export const RootRoute: React.FC = () => {
  const { pathname } = useLocation()

  return (
    <AriaRouterProvider>
      <ViewTransition default="none" enter="auto" exit="auto" key={pathname}>
        <Outlet />
      </ViewTransition>
    </AriaRouterProvider>
  )
}
```

react-router wraps its updates in `startTransition`, so React's
`<ViewTransition>` animates each navigation; keyed on the path with
`default="none"`, it animates only a change of page, not the loads and
reloads of data in between. Leave react-router's own `viewTransition` option
off: it starts the transition outside React. `@adrienlcp/styles/reduced-motion.css`
stills it for a reader who asked for less motion.

Mounted in the root route's element, inside the router, it hands
react-aria's `RouterProvider` react-router's `navigate`: an `href` on any
react-aria `Link`, `MenuItem` or `ListBoxItem` below it becomes a client-side
navigation instead of a page load.

- **`routerOptions` are typed and forwarded.** Importing anything from this
  package augments react-aria's `RouterConfig`, so `routerOptions` on every
  react-aria link is react-router's `NavigateOptions`:
  `<Link href={paths.settings} routerOptions={{ replace: true }}>`. Drop the
  app's own `declare module 'react-aria-components'` block.
- **`navigateDefaults`** is read when each navigation happens, not when the
  provider renders, so a default computed from live state follows a change
  made mid-session. A link's own `routerOptions` override it.
- **A superseded navigation is not an error.** One navigation cut short by the
  next rejects with `AbortError`, more often while a view transition runs; that
  rejection is swallowed, any other one is not.
- **Give links absolute paths.** A relative `href` is displayed resolved
  against the link's route, but `navigate` runs from the root route.

## A link shows its press went through

Every link on screen leading where the router is going — header, row or
button, react-aria or plain `<a>` — carries `data-pending` from the
press until the navigation lands or is dropped — through the router's
loading and through React rendering the next page, which on a phone takes
longer than any chunk already loaded. Style the wait from it:
`a[data-pending] { cursor: progress }`. The match is exact, path and query:
a period switch marks the period pressed and not the bare page's link, and a
fragment-only link (`#main`) is never marked. This needs a data router (`createBrowserRouter`), since it
reads `useNavigation`.

## A slow page stands as its skeleton

```tsx
import { AriaRouterProvider, NavigationStage } from '@adrienlcp/react-router'
import { ViewTransition } from 'react'
import { matchPath, Outlet } from 'react-router'

const pageOf = (pathname: string) =>
  Object.values(paths).find((path) => matchPath(path, pathname)) ?? null

export const RootRoute: React.FC = () => (
  // The outer one cross-fades the first screen in over the cold load's skeleton.
  <ViewTransition default="none" enter="fade-reveal">
    <AriaRouterProvider>
      <AppShell>
        <NavigationStage
          pageOf={pageOf}
          skeletonOf={({ pathname }) => <PageSkeleton hasWaited pathname={pathname} />}
        >
          <Outlet />
        </NavigationStage>
      </AppShell>
    </AriaRouterProvider>
  </ViewTransition>
)
```

`NavigationStage` keeps the page being left through a wait settled inside a
beat, then swaps it, in a transition, for the next page's skeleton, and the
next page for the skeleton once it lands — each change one keyed
`<ViewTransition>`, its pictures named `fade-leave` and `fade-reveal`.
`@include skeleton.view-transitions` from `@adrienlcp/styles/skeleton` at a
stylesheet's root fades the leaving picture out first and the arriving one in
once it is gone: crossing, two see-through pages are read over each other.

- **The fade is only the default.** `enter`, `exit`, `update` and `share`
  take what `<ViewTransition>` takes, a class per transition type included —
  `enter={{ forward: 'slide-from-end', back: 'slide-from-start', default:
  'fade-reveal' }}` answers the `addTransitionType` a navigation sets. A
  page's own named `<ViewTransition>`s, a thumbnail shared with the header
  of the page it opens included, are not touched.
- **The beat** is the app's `--transition-base`, the delay
  `skeleton.after-a-beat` waits too, and never under 250ms.
- **`pageOf`** names the page an address opens, so moving between two
  addresses of one page swaps nothing; a page with no skeleton returns `null`
  from `skeletonOf` and stays up until the next one lands.
- **A skeleton drawn here already waited its beat**: it stands at once, its
  arrival the view transition's, never `skeleton.after-a-beat`'s again.
- **`withReload`** stands a reload of the page's data as the page's own
  skeleton, and `useSlowNavigation({ withReload })` alone gives the slow
  navigation's `Location` to a page that draws its wait some other way.
- **A view transition runs an exit only from above every element it
  removes**: the cold load's skeleton needs its own exit, and the first screen
  an outer `<ViewTransition>` above the shell, as above.
- **`useEffect` waits for the transition**: React holds a screen's effects
  until its view transition ends, so a motion that must start with the screen
  belongs in `useLayoutEffect`.

## An external URL left alone

react-router's `useHref` resolves every href against the current route, an
external URL included: `https://example.com` would come out as
`/current/route/https:/example.com`. `AriaRouterProvider` hands react-aria an
`useHref` that returns an absolute URL untouched and defers to react-router's
for the rest.

## `ignoreSupersededNavigation`

The `.catch` handler behind the provider, for an app that calls `navigate`
itself: `Promise.resolve(navigate(to)).catch(ignoreSupersededNavigation)`
swallows the `AbortError` of a superseded navigation and throws anything else
again.
