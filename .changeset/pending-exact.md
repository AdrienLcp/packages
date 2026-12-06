---
'@adrienlcp/react-router': patch
---

Mark `data-pending` only on links whose path and query both match where the router is going, never on a fragment-only link: a query switch no longer marks the bare page's link and every sibling.
