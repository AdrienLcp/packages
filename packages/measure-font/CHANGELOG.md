# @adrienlcp/measure-font

## 0.2.3

### Patch Changes

- 28de270: Depends on fontkit 3.1.1 at least, which ships its own types: `@types/fontkit` is no longer installed. A fallback font file with no full name is reported as "an unnamed font" instead of `null`.

## 0.2.2

### Patch Changes

- 7153723: Reads fonts with fontkit 3. The ascent and descent reported as `hhea` are read from the `hhea` table itself, since fontkit 3 answers its own `ascent` and `descent` with the typo metrics when a font sets `useTypoMetrics`. A variable font's advances follow fontkit 3's whole-unit rounding of its horizontal variation deltas.

## 0.2.1

### Patch Changes

- 959a37d: Depends on linkedom 0.18.15 and zod 4.6.7 at least.

## 0.2.0

### Minor Changes

- 60de920: Drop the library entry: no project imported `openFont`, `zeroWidth`, `textWidth`, `atVariation`, `missingFeatures`, `verticalMetrics`, `fontaineSizeAdjust` or their types. They remain the `measure-font` bin's engine; the package now ships the bin alone.

## 0.1.0

### Minor Changes

- `measure-font` moves out of `@adrienlcp/styles` into `@adrienlcp/measure-font`, a dev dependency: fontkit, wawoff2 and capsize no longer reach an app's runtime dependencies, and `@adrienlcp/styles/font-metrics` becomes `@adrienlcp/measure-font`, with `textWidth` and `zeroWidth` taking a `{ weight, axes, features }` style. The bin measures the `unicode-range` subsets of one face as one font and refuses a face that draws none of the text, refuses a `--figure-feature` the file lacks, reads another axis with `--axis wdth=70`, reads the text from i18n dictionaries (`--text-from`) and prerendered pages (`--text-from-dist`, `--select`, `--uppercase`), gives the ratio range that keeps each edge line of a `--lines` file wrapped as the web font wraps it, measures the digits alone with `--figures-only` and their separators with `--figure-separators`, takes `--ascent` and `--descent` by hand, and warns about the default pangram, digits far off the letters and `USE_TYPO_METRICS`.

### Patch Changes

- e38bb13: Drop branches no input could reach: the font audit reads its regular expression captures by destructuring, `measure-font` checks its number options in one pass, a dictionary translation's options are read as the map they always are, and the prerender's `replaceFormatted` takes at least one node.
