import { fileURLToPath } from 'node:url'

import { compileString } from 'sass'
import { describe, expect, it } from 'vitest'

const SOURCE_DIRECTORY = fileURLToPath(new URL('.', import.meta.url))

const compile = (source: string) =>
  compileString(source, {
    loadPaths: [SOURCE_DIRECTORY],
    style: 'compressed',
    syntax: 'indented'
  }).css

describe('skip link', () => {
  const css = compile(`
@use 'accessibility'
.skip-link
  @include accessibility.skip-link
`)

  it('[skip-link] shows below the notch and parks past it by the same offset', () => {
    expect(css).toContain(
      'top:max(var(--space-2xs, 0.25rem),var(--safe-area-top, 0px))'
    )
    expect(css).toContain(
      'translate:0 calc(-100% - var(--space-2xs, 0.25rem) - var(--safe-area-top, 0px) - 0.75rem)'
    )
    expect(css).toContain('.skip-link:focus-visible{translate:0}')
  })

  it('[skip-link] hides while a view transition pictures the page', () => {
    expect(css).toContain(
      ':root:active-view-transition .skip-link{visibility:hidden}'
    )
  })

  it('[skip-link] takes another top and left', () => {
    const moved = compile(`
@use 'accessibility'
.skip-link
  @include accessibility.skip-link($top: 1rem, $left: 2rem)
`)

    expect(moved).toContain('left:2rem')
    expect(moved).toContain('top:max(1rem,var(--safe-area-top, 0px))')
  })
})

describe('spin', () => {
  const css = compile(`
@use 'motion'
@layer components
  .spinner
    @include motion.spin(1s)
  @media (width > 40rem)
    .sync
      @include motion.spin(calc(var(--transition-slow) * 2))
`)

  it('[spin] turns the element a full circle at a constant speed, forever', () => {
    expect(css).toContain('.spinner{animation:motion-spin 1s linear infinite}')
    expect(css).toContain(
      '.sync{animation:motion-spin calc(var(--transition-slow)*2) linear infinite}'
    )
    expect(css).toContain('@keyframes motion-spin{to{rotate:360deg}}')
  })

  it('[spin] writes the keyframes once, at the root, outside the rule that includes it first', () => {
    expect(css.match(/@keyframes/g)).toHaveLength(1)
    expect(css.startsWith('@layer components{.spinner')).toBe(true)
    expect(css).toMatch(/\}@keyframes motion-spin/)
  })
})

describe('skeleton', () => {
  const css = compile(`
@use 'skeleton'
@layer components
  .page-skeleton
    @include skeleton.after-a-beat
  .title
    @include skeleton.bone
  .avatar
    @include skeleton.bone(50%)
`)

  it('[skeleton] sweeps a sheen across a tinted block the palette can recolour', () => {
    expect(css).toContain(
      'animation:skeleton-sheen calc(var(--transition-slow, 400ms)*3) linear infinite'
    )
    expect(css).toContain(
      'background-color:var(--bone, color-mix(in oklab, currentColor 9%, transparent))'
    )
    expect(css).toContain('border-radius:50%')
    expect(css).toContain(
      '@keyframes skeleton-sheen{from{background-position:100% 0}to{background-position:0% 0}}'
    )
  })

  it('[skeleton] holds the skeleton back for a beat, and writes each keyframes once', () => {
    expect(css).toContain(
      '.page-skeleton{animation:skeleton-arrive var(--transition-base, 250ms) var(--ease-out, ease-out) var(--transition-base, 250ms) backwards}'
    )
    expect(css.match(/@keyframes skeleton-sheen/g)).toHaveLength(1)
    expect(css.match(/@keyframes skeleton-arrive/g)).toHaveLength(1)
  })

  it('[skeleton] takes its corners from --bone-radius before --radius-s', () => {
    expect(css).toContain(
      'border-radius:var(--bone-radius, var(--radius-s, 0.375rem))'
    )
  })

  const pieces = compile(`
@use 'skeleton'
.lead
  @include skeleton.line(60%)
.press
  @include skeleton.control(8rem)
.page-skeleton
  @include skeleton.shrinks
.photo
  @include skeleton.fades-in
@include skeleton.view-transitions
`)

  it('[skeleton] draws a text line centred in its line box, and a pill press', () => {
    expect(pieces).toContain('margin-block:calc((1lh - .75em)/2)')
    expect(pieces).toContain('width:60%')
    expect(pieces).toContain('border-radius:var(--radius-full, 999px)')
    expect(pieces).toContain('height:var(--control-height, 2.5rem)')
  })

  it('[skeleton] lets every box in a skeleton shrink, at no specificity', () => {
    expect(pieces).toContain(':where(.page-skeleton) *{min-width:0}')
  })

  it('[skeleton] fades a late picture in from its starting style', () => {
    expect(pieces).toMatch(
      /@starting-style\{\.photo\{opacity:0\}\}|\.photo\{@starting-style\{opacity:0\}\}/
    )
  })

  it('[skeleton] fades the leaving picture out before the arriving one fades in', () => {
    expect(pieces).toContain(
      'animation:fade-leave calc(var(--transition-base, 250ms)*.4) ease-in both'
    )
    expect(pieces).toContain(
      'animation:fade-reveal calc(var(--transition-base, 250ms)*.8) var(--ease-out, ease-out) calc(var(--transition-base, 250ms)*.4) both'
    )
    expect(pieces).toContain('@keyframes fade-leave{to{opacity:0}}')
  })
})
