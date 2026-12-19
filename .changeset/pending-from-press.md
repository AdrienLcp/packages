---
'@adrienlcp/react-router': patch
---

Mark `data-pending` on the pressed link the moment it is pressed, and hold it until the page lands. A page whose chunk is already loaded never puts the router in `loading`, and React renders it whole before the view transition starts, so the link answered nothing for hundreds of milliseconds on a phone.
