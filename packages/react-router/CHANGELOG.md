# @adrienlcp/react-router

## 0.3.2

### Patch Changes

- 3a7c4a4: Mark `data-pending` on the pressed link the moment it is pressed, and hold it until the page lands. A page whose chunk is already loaded never puts the router in `loading`, and React renders it whole before the view transition starts, so the link answered nothing for hundreds of milliseconds on a phone.

## 0.3.1

### Patch Changes

- 6eeb7e3: Mark `data-pending` only on links whose path and query both match where the router is going, never on a fragment-only link: a query switch no longer marks the bare page's link and every sibling.

## 0.3.0

### Minor Changes

- 56d76dd: Add `NavigationStage` and `useSlowNavigation`: a page still loading after a beat (the app's `--transition-base`, never under 250ms) stands as its skeleton, cross-faded in and out through one keyed `<ViewTransition>` whose classes default to `fade-reveal` / `fade-leave` and take any `enter`, `exit`, `update` or `share`, per transition type included. `AriaRouterProvider` now marks `data-pending` on every link leading where the router is going, and so needs a data router.

## 0.2.0

### Minor Changes

- 60de920: Stop exporting `useRouterHref`: no project imports it, and `AriaRouterProvider` still hands it to react-aria.

## 0.1.2

### Patch Changes

- 5e76b8b: Point each package homepage to its entry on adrienlcp.com

## 0.1.1

### Patch Changes

- fddc293: Document animating navigations with React's `<ViewTransition>` instead of react-router's `viewTransition` option.

## 0.1.0

### Minor Changes

- 0119a23: First release: `AriaRouterProvider`, `useRouterHref` and `ignoreSupersededNavigation`, with react-aria's `RouterConfig` typed to react-router's `NavigateOptions`
