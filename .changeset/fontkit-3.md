---
"@adrienlcp/measure-font": patch
---

Reads fonts with fontkit 3. The ascent and descent reported as `hhea` are read from the `hhea` table itself, since fontkit 3 answers its own `ascent` and `descent` with the typo metrics when a font sets `useTypoMetrics`. A variable font's advances follow fontkit 3's whole-unit rounding of its horizontal variation deltas.
