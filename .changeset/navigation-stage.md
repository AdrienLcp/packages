---
'@adrienlcp/react-router': minor
---

Add `NavigationStage` and `useSlowNavigation`: a page still loading after a beat (the app's `--transition-base`, never under 250ms) stands as its skeleton, cross-faded in and out through one keyed `<ViewTransition>` whose classes default to `fade-reveal` / `fade-leave` and take any `enter`, `exit`, `update` or `share`, per transition type included. `AriaRouterProvider` now marks `data-pending` on every link leading where the router is going, and so needs a data router.
