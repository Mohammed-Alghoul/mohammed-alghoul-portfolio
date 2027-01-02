# Design system — motion

This is the rule set the site follows. It exists so motion stops being "make it look nice" and becomes a system with names, numbers and one place to change them.

Source: Mohammed's notes on why AI-built interfaces feel like AI-built interfaces — every element fading and sliding up at the same speed on the same curve.

## Tokens

Defined once in `src/styles/global.css` under `:root`. Nothing hard-codes a duration or a curve.

| Token | Value | Used for |
| --- | --- | --- |
| `--dur-press` | 120ms | the frame right after a tap |
| `--dur-hover` | 150ms | hover colour, arrows, small state changes |
| `--dur-ui` | 220ms | buttons, rows, panels, the menu |
| `--dur-enter` | 320ms | elements arriving into the page |
| `--dur-page` | 410ms | page transitions |
| `--dur-frame` | 500ms | selected navigation links and project cards |
| `--ease-standard` | `cubic-bezier(.22, 1, .36, 1)` | everything, unless there is a reason |
| `--ease-enter` | `cubic-bezier(.05, .7, .1, 1)` | entrances only |
| `--ease-exit` | `cubic-bezier(.3, 0, .8, .15)` | exits only |
| `--btn-lift` | -2px | button hover lift |
| `--btn-press` | .97 | button press scale |

Rules that follow from the tokens:

- Hover and press live between 120ms and 180ms. Menus and panels 200ms to 300ms. Pages 350ms to 500ms.
- One curve for the whole site. A second curve has to earn its place.
- Entrances travel 12px at most. Further reads as a slideshow.
- Lists stagger 40ms to 70ms, never more than five items, then the rest arrive together.
- Spring physics only where weight belongs (see technique 1). A spring on every element is noise.

## The eight techniques

Each one is demonstrated side by side with the usual way at `/motion-lab/`.

1. **Travelling frame** — `الإطار المتنقّل`. The header and project list move a single outline between items. The outline traces in as it moves, and snaps into position when reduced motion is enabled. Spring physics remains a comparison in the motion lab.
2. **Staggered entrance** — `الدخول المتتابع`. Rows and sections arrive one after another, 60ms apart, 12px of travel, 260ms each. See `data-reveal` and `--reveal-delay` in `motion.css`.
3. **Clip-path reveal** — `الكشف بالقص`. Section headings are uncovered by a curtain (`inset(0 0 100% 0)` to `inset(0 0 0 0)`, 520ms) instead of fading. See `[data-reveal-clip]`.
4. **Shared element / FLIP** — `العنصر نفسه بينتقل`. A project's artwork and title keep the same `transition:name` on the card and on the case study, so the element travels instead of one page replacing another.
5. **Layout animation** — `الفراغ بينقفل بنعومة`. When something opens or disappears the neighbours move instead of jumping. The expertise accordion uses `interpolate-size` for this; the delete-reflow version is in the motion lab because the portfolio has nothing to delete.
6. **Micro-interactions** — `لمسات صغيرة`. Buttons press to .97, arrows slide 2-3px, small links take the same press. The travelling toggle knob is in the motion lab.
7. **Duration** — `المدة هي الفرق`. The same movement and the same curve at 600ms reads slow and at 220ms reads alive. This is the token table above, applied.
8. **Skeleton instead of a spinner** — `هيكل بدل دوّار`. Loading feels shorter when the shape of the content arrives first. The portfolio is fully static, so this is reference only, in the motion lab.

## Do not

- Do not animate a property that forces layout (`width`, `top`, `height`) unless it is a real layout animation with FLIP.
- Do not scroll-jack, do not magnetise the cursor, do not add scroll-driven reveals that only read on a trackpad.
- Do not add a second easing curve to fix one element.
- Do not ship motion without the `prefers-reduced-motion` branch. Every technique above has one.

## Reduced motion

`motion.css` and `site.ts` both check `prefers-reduced-motion`. When it is set: no reveals, no travelling frame animation, no clip reveal, transitions collapse to 1ms. The page still works, it just stops moving.
