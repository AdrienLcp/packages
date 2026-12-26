---
'@adrienlcp/measure-font': patch
---

Depends on fontkit 3.1.1 at least, which ships its own types: `@types/fontkit` is no longer installed. A fallback font file with no full name is reported as "an unnamed font" instead of `null`.
