# DESIGN.md: DeadInk UI/UX specification

## PURPOSE

This file tells a build agent exactly how DeadInk must look and behave on screen. It covers six routes: `/`, `/counter`, `/copy`, `/receipt`, `/books`, `/audit`.

- `/` MUST reproduce the reference image, changing only words, images and data.
- The other five routes are not in the reference. They are derived here from the same tokens and components.

## CONTEXT

- DeadInk (called "EverySlip" in the source file) is a hackathon web app. After every deposit an Animated code carries the whole locked Book to the customer's phone; one such Copy brings back every entry it holds. A printed Receipt's still QR code holds six small blocks, each a blend of the locked records before it. Putting the office's records into one Receipt's equations shows which entry changed and what it used to say.
- Product facts come from `docs/PRD.md` and `docs/COPY_SPEC.md`.
- Stack assumed: Vite, React, TypeScript, Tailwind CSS v4 with `@theme` tokens. No server.
- Related documents: `docs/PRD.md` (what and why), `docs/TRD.md` (formats, verdict codes, storage), `docs/COPY_SPEC.md` (Copy and Animated code), `docs/PROCESS_FLOW.md` (flows and exact verdict wording), `docs/SECURITY.md` (claims the UI may and must not make), `docs/TEST_PLAN.md` (tests). This file owns layout, styling and landing-page text. If a verdict text here ever differs from `docs/PROCESS_FLOW.md`, that file wins.
- Terms: Entry, Books, Block, Receipt, Copy, Animated code, Pocket, Auditor kit and Audit mean what `docs/TRD.md` says. On screen: "phone copy" and "the moving code".

## INPUTS

| Input | Path |
|---|---|
| Reference, supplied | `D:\Web\deadink\7b25e7872f9a95016c11dc740a41978a.webp` (1200x5860) |
| Reference, larger original | The Dribbble URL without its query string: JPEG, 2400x11719. All measurements were taken from this one. |
| Section crops | `D:\Web\deadink\docs\design-reference\*.png`, 1440 px wide, 1 image px = 1 CSS px |

The crops contain MINDEASE branding and photographs that belong to someone else. They are for comparison only. They MUST NOT ship in the app bundle or the public repository: add `docs/design-reference/` and the root `.webp` file to `.gitignore` before the first commit.

## 1. SCALE AND HOW TO READ COORDINATES

- The web page inside the shot is 1080 px wide at the 1200 px reference scale, and starts at (60, 60). At desktop size it is **1440 px** wide.
- **Scale factor: CSS px = reference px x 4/3.** Position: `cssX = (refX - 60) x 4/3`, `cssY = (refY - 60) x 4/3`.
- Tables give rectangles as `x, y, w, h`. "Ref" is the 1200 px image. "CSS" is the 1440 px page with (0, 0) at the page's top-left. **Build from the CSS column.**
- Error: boxes about 1 CSS px. Text sizes were fitted by re-rendering each sampled string and comparing ink edges: Segoe UI landed within about 1 px for most strings, 3.3 px at worst.
- Values marked "est." could not be measured directly.

### Page frame

| Item | Value |
|---|---|
| Matte around the page | `#a7aab1` |
| Page inside the shot | Ref 60, 60, 1080, 5740; CSS 1440 x 7653 |
| Ring outside the page | 4 px, `rgba(255,255,255,0.5)` (measured `#d2d4d8`) |
| Page corner radius | 32 px. The page, avatars and dots are the only large rounded shapes. Everything else is square. |

The matte, ring and radius are the shot's presentation.
- At viewport width >= 1600 px: show them. Page 1440 px wide, centred, 80 px matte top and bottom. A 1600 px viewport then equals the whole reference shot at 4/3.
- Below 1600 px: hide them. Backgrounds run full width, content stays inside 1360 px.

### Grid

- Side gutter 40 px. Content width 1360 px (x 40 to 1400).
- Bento: 3 columns of 442 px, 17 px gaps, rows of 614 px.
- Question cards: 3 columns of 446.7 px, 10 px gaps.
- Data panel: 135 px left inset, 96 px right inset, 15 px gaps.

### Section order at 1440 px

| # | Section | CSS y | Height | Background | Crop |
|---|---|---|---|---|---|
| 1 | Nav and hero | 0 | 1040 | Sky, section 3 | `01-hero.png` |
| 2 | Places row | 1040 | 182 | `#edf0f9` | `02-logo-row.png` |
| 3 | Portrait and statement | 1222 | 650 | `#edf0f9` | `03-portrait-statement.png` |
| 4 | Tools heading | 1872 | 415 | `#ffffff` | `04-tools-heading.png` |
| 5 | Six bento cards | 2287 | 1344 | `#ffffff` | `05-bento-cards.png` (starts at y 2262) |
| 6 | Audit band | 3631 | 1066 | `#0039a4`, full width | `06-audit-band.png` |
| 7 | Data panel | 4697 | 993 | `#ffffff` | `07-data-panel.png` |
| 8 | Hard questions | 5690 | 944 | `#ffffff` | `08-testimonial-cards.png` (y 5690 to 6517) |
| 9 | Night call to action | 6634 | 606 | `#ffffff` | `09-night-cta.png` |
| 10 | Footer | 7240 | 413 | `#ffffff` | `10-footer.png` |

`00-full-page.png` shows the whole page at half size.

## 2. TOKENS

### Typeface

- **Finding: Segoe UI.** Confidence about 97%. Rendered Segoe UI matches the reference's glyph widths and stem widths. Comparison: `design-reference/11-typeface-comparison.png`.
- **Free equivalent: Selawik** (Microsoft, SIL Open Font License 1.1). It has the same advance widths in Regular, Light and Semilight. Differences: kerning (up to 7 px on a 66.67 px line starting "Yo"), a slightly wider and heavier Semibold, small shape differences in letters such as K.
- MUST NOT host Segoe UI files. Naming the installed system font in CSS is fine.
- MUST self-host Selawik from `https://github.com/microsoft/Selawik/releases/download/1.01/Selawik_Release.zip`: `selawksl.woff2` (350), `selawk.woff2` (400), `selawksb.woff2` (600). The npm package `@fontsource/selawik` has no 350 weight, which the headline and wordmark need.
- Selawik has **no rupee sign and no arrows**. MUST load Noto Sans (OFL) for U+20B9 only, from `@fontsource/noto-sans` latin-ext files. Arrows MUST be SVG, never text characters.
- The reference mixes in a second typeface, probably Inter, in the stress card and weekday labels, and another in "Journal Activity". These look like mistakes. Use the main family there.

```css
@font-face { font-family: "Selawik"; font-weight: 350; font-display: swap;
  src: url("/fonts/selawksl.woff2") format("woff2");
  ascent-override: 107.91%; descent-override: 25.1%; line-gap-override: 0%; }
@font-face { font-family: "Selawik"; font-weight: 400; font-display: swap;
  src: url("/fonts/selawk.woff2") format("woff2");
  ascent-override: 107.91%; descent-override: 25.1%; line-gap-override: 0%; }
@font-face { font-family: "Selawik"; font-weight: 600; font-display: swap;
  src: url("/fonts/selawksb.woff2") format("woff2");
  ascent-override: 107.91%; descent-override: 25.1%; line-gap-override: 0%; }
@font-face { font-family: "Rupee"; font-weight: 400; unicode-range: U+20B9; size-adjust: 94%;
  src: url("/fonts/noto-sans-latin-ext-400-normal.woff2") format("woff2"); }
@font-face { font-family: "Rupee"; font-weight: 600; unicode-range: U+20B9; size-adjust: 94%;
  src: url("/fonts/noto-sans-latin-ext-600-normal.woff2") format("woff2"); }
```

The overrides give Selawik the same line-box metrics as Segoe UI. Without them every line of text sits a few pixels off.

### `@theme` block

```css
@import "tailwindcss";

@theme {
  --font-sans: "Segoe UI", "Selawik", "Rupee", system-ui, sans-serif;
  --font-weight-semilight: 350;

  --color-royal: #0039a4;      /* cards, band, primary numbers */
  --color-sky-top: #013cad;
  --color-paper: #edf0f9;      /* sections 2 and 3, app background */
  --color-tile: #e4e8f1;       /* filled place tiles */
  --color-tile-line: #dedfe1;  /* outlined place tiles */
  --color-stone: #e0e0e0;      /* grey cards */
  --color-ink: #000c13;        /* black buttons, statement text */
  --color-heading: #101828;
  --color-body: #393b3d;
  --color-quote: #364153;
  --color-muted: #545456;
  --color-muted-2: #6a7282;
  --color-statement-2: #434444;
  --color-on-royal: #bcccf0;
  --color-on-night: #dbeafe;
  --color-icon: #4183ff;       /* icon squares as measured */
  --color-icon-text: #1f66f0;  /* use when the square holds white TEXT */
  --color-line: #9f9f9f;       /* card border */
  --color-control: #767676;    /* input and outline-button border */
  --color-rule: #eaebed;
  --color-bar: #e8efff;
  --color-chart-1: #90b8ff;
  --color-chart-2: #557df3;
  --color-stat-sky: #0089c7;
  --color-stat-blue: #0048ff;
  --color-stat-green: #00a63e;
  --color-pill: #e9faef;
  --color-success: #007a2e;    /* added */
  --color-danger: #b42318;     /* added */
  --color-star: #ff5400;
  --color-dot: #00e06f;
  --color-glass-solid: #0f0d0e;

  --text-hero-1: 140px;      --text-hero-1--line-height: 140px;      --text-hero-1--letter-spacing: -3px;
  --text-hero-2: 164.9px;    --text-hero-2--line-height: 160px;      --text-hero-2--letter-spacing: -3.95px;
  --text-wordmark: 131.5px;  --text-wordmark--line-height: 132px;    --text-wordmark--letter-spacing: -0.065em;
  --text-h2: 66.67px;        --text-h2--line-height: 73.33px;
  --text-statement: 48px;    --text-statement--line-height: 52.8px;
  --text-subhead: 41.33px;   --text-subhead--line-height: 45.33px;
  --text-card: 24px;         --text-card--line-height: 32px;
  --text-name: 21.33px;      --text-name--line-height: 28px;
  --text-count: 18.67px;     --text-count--line-height: 24px;
  --text-bullet: 17.33px;    --text-bullet--line-height: 24px;
  --text-body: 16px;         --text-body--line-height: 23.33px;
  --text-ui: 16px;           --text-ui--line-height: 24px;
  --text-small: 13.33px;     --text-small--line-height: 18px;
  --text-caption: 12px;      --text-caption--line-height: 16px;
  --text-micro: 10.67px;     --text-micro--line-height: 14px;
  --text-nano: 9.33px;       --text-nano--line-height: 12px;

  --radius-page: 32px;
  --shadow-ink-button: 0 15px 30px -6px rgb(0 12 19 / 0.28); /* est. */

  --breakpoint-sm: 390px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 1024px;
  --breakpoint-xl: 1440px;
}
```

- Letter-spacing is 0 unless a token says otherwise.
- `text-micro` and `text-nano` exist only to match the landing page. The five app routes MUST NOT use text under 13.33 px.

### Shared components

| Component | Spec |
|---|---|
| `ArrowButton` | Square corners. 154.7 x 40 on the landing page, 48 high on app routes. Label starts 13 px from the left (20 px when 48 high), 16 px. Boxed arrow: 24 x 24, 8 px from top and bottom, right inset 8 px (nav button 12 px). Variants below. |
| `ArrowIcon` | 24 x 24 view box, drawn at 18 px, stroke 1.5: `<path d="M4 12h15M14 6l6 6-6 6"/>`, no fill, round caps. External variant is rotated -45 degrees. |
| `ArrowTab` | 48 x 32, `#000c13`, white `ArrowIcon`. Sits 20 px from the card's top or bottom and 20 px from its right edge. |
| `IconSquare` | `#4183ff` square, white 1.5 stroke icon. 40 px in place tiles (20 px icon). 22 px in stat cards (12 px icon). |
| `GlassPanel` | `background: rgb(50 43 47 / 0.30)`, `backdrop-filter: blur(32px)` (est.), 1 px border `rgb(255 255 255 / 0.52)`. |
| `GlassStat` | 110.7 x 86.7, `rgb(0 0 0 / 0.31)`, blur 8 px (est.), no border, 8 px padding. |
| `StatTile` | White, 281.3 x 104.7, padding 19 px. Label, number, note. |
| `QuestionCard` | 446.7 x 400.7, 1 px `#9f9f9f` border, 23 px padding. |

`ArrowButton` variants:

| Variant | Fill | Label | Arrow box |
|---|---|---|---|
| `ghost` | None, 1 px white border | White, weight 400 | White box, `#000c13` arrow |
| `white` | `#ffffff` | `#0b0b0b`, weight 600 in the hero, 400 elsewhere on the landing page | `#000c13` box, white arrow |
| `ink` | `#000c13` | White, weight 600 | White box, `#000c13` arrow |
| `outline` (app only) | White, 1 px `#767676` border | `#000c13`, weight 600 | `#000c13` box, white arrow |
| `danger` (app only) | `#b42318` | White, weight 600 | White box, `#b42318` arrow |

Icons: use one 1.5 stroke outline set, for example Lucide. The reference's own icon set is UNKNOWN.

### DeadInk mark and wordmark

Original artwork. A torn receipt with five blocks inside and the sixth outside it: the missing piece that somebody else holds. It was rendered at 33, 69 and 146 px wide and stays readable.

```svg
<svg viewBox="0 0 146 132" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M20 6h78v114l-13-10-13 10-13-10-13 10-13-10-13 10z" fill="none"
        stroke="currentColor" stroke-width="10" stroke-linejoin="round"/>
  <path fill="currentColor" d="M36 24h20v20H36zM36 50h20v20H36zM36 76h20v20H36zM62 50h20v20H62zM62 76h20v20H62zM116 2h24v24h-24z"/>
</svg>
```

Wordmark: live text `DEADINK`, weight 350, tracking -0.065em. "DEADINK" is one letter shorter than the original, so it ends about 15 px earlier in the nav and about 70 px earlier in the footer. Keep the size. Do not stretch it.

## 3. HERO SKY AND CLOUD SHADER

### CSS sky (the base layer, always present)

The gradient measured down a clean column, plus three soft glows. Rendered against the reference it averages 4.6 out of 255 difference per pixel.

```css
.sky {
  background: linear-gradient(180deg,
    #013cad 0, #0741af 60px, #0c44b1 120px, #1349b3 200px, #1950b7 280px, #2357bb 360px,
    #3a69c5 440px, #517bce 520px, #688ed7 600px, #8ca9e2 720px, #b1c4ec 840px,
    #d4dff3 960px, #edf0f9 1040px);
}
.sky-glow { position: absolute; background: radial-gradient(closest-side,
    rgb(255 255 255 / var(--a)) 0, rgb(255 255 255 / calc(var(--a) * .80)) 22%,
    rgb(255 255 255 / calc(var(--a) * .607)) 33.3%, rgb(255 255 255 / calc(var(--a) * .325)) 50%,
    rgb(255 255 255 / calc(var(--a) * .135)) 66.7%, rgb(255 255 255 / calc(var(--a) * .044)) 83%,
    transparent 100%); }
```

| Glow | left | top | width | height | rotate | `--a` |
|---|---|---|---|---|---|---|
| Left | -199px | -70px | 528px | 810px | -15deg | 0.27 |
| Top | 525px | -294px | 510px | 798px | 41deg | 0.267 |
| Right | 1174px | 527px | 378px | 354px | 0 | 0.42 |

The sky ends on `#edf0f9`, which is the next section's background, so there is no seam.

### CloudShader (the moving layer)

The user supplied Aceternity's `CloudShader`. Keep `components/ui/cloud-shader.tsx` and its exports unchanged. Wrap it.

**Where its look differs from the reference.** The reference has no clouds, only blurred glows. The shader always draws:
- At least one crisp, puffy cloud (`count` is clamped to 1 to 6), with grey self-shadow
- Thin cirrus streaks and a haze band
- A warm sun glow at the upper right that no prop turns off
- A straight top-to-bottom blend, while the reference stays dark until about y 360 and then lightens

With its default props the difference from the reference sky averages 82 out of 255. At full strength its white clouds also hide the white headline. So it MUST NOT be used bare. Blurred and faint, as below, it averages 12 to 15 depending on the moment.

| Prop | Value |
|---|---|
| `speed` | 1 |
| `count` | 3 |
| `skyTopColor` | `#0039a4` |
| `skyBottomColor` | `#8ca9e2` |
| `cloudColor` | `#edf0f9` |

```tsx
// Inside .sky, above the glows and below the portrait. Parent: relative, overflow-hidden.
<div aria-hidden className="absolute inset-0 opacity-30
  [mask-image:linear-gradient(180deg,#000_0,#000_45%,transparent_92%)]">
  <div className="absolute -left-12 -top-12 h-[284px] w-[384px] origin-top-left scale-[4] blur-[8px]">
    <CloudShader className="h-full min-h-0" speed={1} count={3}
      skyTopColor="#0039a4" skyBottomColor="#8ca9e2" cloudColor="#edf0f9" />
  </div>
</div>
```

It is drawn at a quarter of the size and scaled up. The blur hides the lower resolution and the GPU shades about 7% of the pixels. The mask fades it out before the section below. `min-h-0` cancels the component's `min-h-80`. At widths other than 1440, set the inner box to `(hero width + 96) / 4` by `(hero height + 96) / 4`.

Mount rules, in a wrapper `HeroSky`:
- Mount only when `(prefers-reduced-motion: no-preference)` matches. The component freezes time under reduced motion but keeps drawing every frame, so leaving it out is cheaper and shows the CSS sky.
- Mount only when a WebGL context can be created on a scratch canvas. Without WebGL the component leaves an empty canvas and the CSS sky shows through.
- Pause off-screen by unmounting: `IntersectionObserver`, `rootMargin: "200px"`. The component has no pause prop. Browsers already pause it in hidden tabs.
- Before unmounting, call `canvas.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext()`, because the component does not release its context.
- Mount after first paint, so the page never waits for it.

## 4. LANDING PAGE

Words in the "DeadInk" column are final. Keep the line breaks (`/`) at 1440 px. "Text style" names a token from section 2. Replacement lines were measured in both fonts and fit their slots.

### 4.1 Nav

| Slot | Ref | CSS | Text style | Original | DeadInk |
|---|---|---|---|---|---|
| Mark | 90.5, 92, 25, 22.5 | 40.7, 42.7, 33.3, 30 | white | Tree logo | DeadInk mark |
| Wordmark | 124.5, 97, 94, 16.5 | 86, 49.3, 125.3, 22 | 30.6 px, 350, white | MINDEASE | DEADINK |
| Link 1 | 462, 94.7, 56.2, 18 | 536, 46.2, 75, 24 | `ui`, white | AI Therapy | Counter (`/counter`) |
| Link 2 | 549, 94.7, 52.5, 18 | 652, 46.2, 70, 24 | `ui`, white | Resources | Books (`/books`) |
| Link 3 | 632.2, 94.7, 40.5, 18 | 763, 46.2, 54, 24 | `ui`, white | Contact | Audit (`/audit`) |
| Button | 927, 88, 105, 31 | 1156, 37.3, 140, 41.3 | `ghost`, label x 1173 | Get Started | Get Started (`/counter`) |
| Menu | 1085, 99, 10, 10 | 1366.7, 52, 13.3, 13.3 | Nine 2.7 px white dots, 5.3 px pitch | Icon | Opens a menu: Home, Counter, My Copy (`/copy`), Books, Audit |

The menu's click area MUST be 44 x 44. The nav scrolls away with the page.

### 4.2 Hero

| Slot | Ref | CSS | Text style | Original | DeadInk |
|---|---|---|---|---|---|
| Bullet 1 | 130, 168.8, 13, 13 | 93.3, 145, 17.3, 17.3 | Label x 127, `bullet`, white | Improve sleep | Find the edit |
| Bullet 2 | 90, 307.5, 13, 13 | 40, 330, 17.3, 17.3 | Label x 73.6, `bullet`, white | Build Confidence | Restore the entry |
| Bullet 3 | 128, 446.7, 13, 13 | 90.7, 515.6, 17.3, 17.3 | Label x 124, `bullet`, white | Manage stress | Refuse the forgery |
| Portrait | 240, 157.5, 397.5, 682.5 | 240, 130, 530, 910 | Image A, bottom edge est. | Woman, eyes closed | See section 5 |
| Subhead | 678.5, 212.3, 295.5, 102 | 824.7, 203.1, 394, 136 | `subhead`, white | Boost Emotional / Wellbeing Through / Healthier Daily Dabits (sic) | Every Receipt Carries / A Piece Of Everyone / Else's Record |
| Button | 680, 338.5, 116, 30 | 826.7, 371.3, 154.7, 40 | `white`, 600 | Talk To AI | Run An Audit (`/audit`) |
| Headline 1 left | 90, 504.3, 554.2, 105 | 40, 592.4, 739, 140 | `hero-1`, 400, white | FEEL BETTER | DELETE ONE |
| Headline picture | 652.5, 525.5, 214.5, 74.5 | 790, 620.7, 286, 99.3 | Image B | Yoga by a window | See section 5 |
| Picture arrow | 830.5, 550.5, 24.5, 24.5 | 1027.3, 654, 32.7, 32.7 | White square, ink arrow at -45 degrees | Icon | Link to `#how` |
| Headline 1 right | 873, 504.3, 234.8, 105 | 1084, 592.4, 313, 140 | `hero-1`, 400, white | HERE | HERE |
| Headline 2 | 401.2, 622.3, 697.5, 120 | 455, 749.8, 930, 160 | `hero-2`, 350, white, right-aligned so ink ends at x 1386 | GUIDED BY AI | IT COMES BACK |
| Paragraph | 90, 693.7, 140.2, 48 | 40, 844.9, 187, 64 | 16/21.33, `ink` | Take care of your mental / wellbeing with intelligent, / compassionate AI support. | Delete one deposit and / a stranger's receipt / brings it back. |
| Three circles | 90, 766, 66, 28 | 40, 941.3, 88, 37.3 | 37.3 px circles, 25.3 px pitch, 1 px white ring | Faces | Image C1 to C3, no faces |
| Count | 162.5, 764.4, 45, 16 | 136.7, 939.2, 60, 21.3 | 16 px, `ink` | 100K+ | 600 of 600 |
| Count label | 162, 781.6, 97.5, 13 | 136, 962.1, 130, 17.3 | `small`, `#57585a` | Satisfied Client | Edits found, simulated |

- "IT COMES BACK" is wider than the original. Its left edge moves from x 463 to about x 300. It still clears the paragraph, whose new text ends at x 205.
- The `h1` MUST be one element whose accessible name is "Delete one here. It comes back."
- Bullet: a 17.3 px ring with a 1 px white stroke around a soft white 13 px dot.
- Dashed arc through the bullets: circle centred at CSS (397.8, 338.7), radius 349.9. Stroke 1 px white at about 50%, dash about 5.3 on and 2.7 off. It fades out about 20 px beyond bullets 1 and 3.

### 4.3 Places row

Section id: `places`.

Five tiles of 200 x 56 at y 1106. Tiles 1, 3 and 5 are filled `#e4e8f1`. Tiles 2 and 4 are unfilled with a 1 px `#dedfe1` border. Icon square 40 px, inset 8 px. Label starts 64 px from the tile's left edge.

| Tile | Ref | CSS | Original | DeadInk | Icon idea |
|---|---|---|---|---|---|
| 1 | 90, 889.5, 150, 42 | 40, 1106, 200, 56 | Mindfultech | Credit societies | Bank building |
| 2 | 307, 889.5, 150, 42.8 | 329.3, 1106, 200, 57 | Wellcorp | Relief registers | Tent |
| 3 | 524.2, 889.5, 150, 42 | 619, 1106, 200, 56 | Healthvibe | Admission desks | Clipboard |
| 4 | 741.8, 889.5, 150.8, 42.8 | 909, 1106, 201, 57 | SaaSwellness | Chit funds | Coins |
| 5 | 960, 889.5, 150, 42 | 1200, 1106, 200, 56 | CompassAI | Auditors | Magnifier with a tick |

- The original label is 21.33 px (`name`). Use `bullet` (17.33 px) for all five, because "Admission desks" does not fit at 21.33 px.
- MUST add one line above the row that the reference does not have: x 40, y 1072, `small`, `#434444`: "Meant for places like these. None of them is a customer." Without it the row reads as a customer list.

### 4.4 Portrait and statement

| Slot | Ref | CSS | Text style | Original | DeadInk |
|---|---|---|---|---|---|
| Portrait | 90, 1006.5, 394.5, 385 | 40, 1262, 526, 513.3 | Image D | Woman, closed eyes | See section 5 |
| Stat card 1 | 126.5, 1119.5, 83, 65 | 88.7, 1412.7, 110.7, 86.7 | `GlassStat` | Mood Score / 87/100 / up 5pts from yesterday | Weekly saving / ₹500 / Kamala, made up |
| Stat card 2 | 338, 1106.5, 83, 65 | 370.7, 1395.3, 110.7, 86.7 | `GlassStat` | Streak / 14days / Personal Best (fire) | Entry / 17 / Changed in the books |
| Stat card 3 | 247.5, 1266.5, 83, 65 | 250, 1608.7, 110.7, 86.7 | `GlassStat` | Sleep Score / 92/100 / Deep Sleep 2h 10m | Original / ₹5,000 / Back from 1 receipt |
| Thumbnail 1 | 625, 1104, 138, 61 | 753.3, 1392, 184, 81.3 | Image E | Hands, wooden faces | See section 5 |
| Thumbnail 2 | 769, 1104, 138, 61 | 945.3, 1392, 184, 81.3 | Image F | Woman, beige jacket | See section 5 |
| Statement | 625.5, 1175, 423.8, 118.8 | 754, 1486.7, 565, 158.4 | `statement`, 400 | Empowering Individuals To / Thrive At Leading / Progressive Organizations | It Was Her Word Against / The Books. Until / A Stranger's Receipt |
| Inline button | 919, 1225, 116, 30 | 1145.3, 1553.3, 154.7, 40 | `ink`, 600, `shadow-ink-button` | Start Free | Try It Now (`/counter`) |

- Statement colours: "It Was Her Word Against / The Books." in `#000c13`; "Until / A Stranger's Receipt" in `#434444`.
- Stat card text: title 10.67 px white, number 21.33 px white, note 9.33 px `#d6d9db`. Title sits 39 px from the card's left edge, beside the icon square.
- MUST add a caption under the portrait: x 40, y 1787, `small`, `#434444`: "Kamala is a made-up example. The picture shows nobody real." If image D is a licensed photo of a real model, use "Kamala is a made-up example. The picture is a model."

### 4.5 Tools heading

| Slot | Ref | CSS | Text style | Original | DeadInk |
|---|---|---|---|---|---|
| Heading | 360, 1538.9, 480, 110 | 400, 1971.9, 640, 146.7 | `h2`, `heading`, centred | Science Backed Tools / For Lasting Wellbeing | Standard Maths / For Honest Books |
| Paragraph | 388.5, 1664.6, 422.2, 35 | 438, 2139.5, 563, 46.7 | `body`, `muted-2`, centred | Every feature is designed with evidence-based psychology, delivered through / elegant AI experiences that respect your time and privacy. | Each receipt holds six blocks, blended from the locked records before it. It is the / same family of maths that lets a scratched CD keep playing. |

Section id: `how`.

### 4.6 Six bento cards

Titles use `card`. Paragraphs use `body`, except card 1 (22.67 px line height) and card 4 (20.67 px).

| Card | Ref | CSS | Fill | Title at (x, y top) | Paragraph at (x, y top) | Arrow tab at |
|---|---|---|---|---|---|---|
| 1 | 90, 1775, 331.5, 460.5 | 40, 2286.7, 442, 614 | `royal` | 139, 2372.9 | 138.7, 2766.6 | 414, 2306.7 |
| 2 | 434.2, 1775, 331.5, 460.5 | 499, 2286.7, 442, 614 | Image H | Centred on x 720, 2736 | Centred on x 720, 2785 | 873, 2848.7 |
| 3 | 778.5, 1775, 331.5, 460.5 | 958, 2286.7, 442, 614 | `royal` | 998, 2651.6 | 998, 2700.9 | 1332, 2848.7 |
| 4 | 90, 2248, 331.5, 460.5 | 40, 2917.3, 442, 614 | `stone` | 80, 3256.7 | 80, 3305.2 | 414, 3479.3 |
| 5 | 434.2, 2248, 331.5, 460.5 | 499, 2917.3, 442, 614 | `royal` | 539, 3219 | 539, 3271.5 | 873, 3479.3 |
| 6 | 778.5, 2248, 331.5, 460.5 | 958, 2917.3, 442, 614 | `stone` | 998, 2957 | 998, 3006 | 1332, 2937.3 |

Card pictures:

| Card | Ref | CSS | Image |
|---|---|---|---|
| 1 | 164, 1887.5, 182.5, 235.3 | 138.7, 2436.7, 243.3, 313.7 | G |
| 2 | 434.2, 1775, 331.5, 460.5 | 499, 2286.7, 442, 614 | H, full card, fading to `#024380` over the bottom 40% |
| 3 | 897.5, 1805, 182.5, 235.3 | 1116.7, 2326.7, 243.3, 313.7 | I |
| 4 left | 120, 2280.5, 145.5, 191.8 | 80, 2960.7, 194, 255.7 | J |
| 4 right | 276, 2280.5, 145.5, 191.8 | 288, 2960.7, 194, 255.7 | K, touches the card's right edge |
| 5 | 464.2, 2277.8, 271.5, 166 | 539, 2957, 362, 221.3 | L |
| 6 | 778.5, 2512.5, 331.5, 166 | 958, 3270, 442, 221.3 | M, touches both card edges |

Colours: on `royal`, title white and paragraph `on-royal`. On `stone`, title `heading` and paragraph `body`. On card 2, both white.

| Card | Original title and text | DeadInk title | DeadInk text | Links to |
|---|---|---|---|---|
| 1 | AI Therapy. Evidence-based conversational AI / trained on CBT, mindfulness, and / positive psychology frameworks. | Your Receipt | It shows your own payment. / On paper it holds six blocks. / A phone keeps the locked book. | `/counter` |
| 2 | Mood Tracking. Log and visualize emotional patterns / with beautiful charts to surface / insights about your wellbeing. | Blended Blocks | Each block blends the locked / records before yours. It does not / show anyone else's details. | `/receipt` |
| 3 | Wellness Plans. AI-generated personal plans adapting / in real time to your progress, goals, / and daily rhythms. | One Scan | Put the office's records into the / equations on one receipt. If they don't / balance, something was changed. | `/audit` |
| 4 | Meditation. Guided sessions with breathing exercises, / body scans, and soundscapes curated by / certified therapists. | Which Entry | It shows which entry changed and what / it used to say. A fingerprint alone / cannot give the entry back. | `/audit` |
| 5 | Sleep Improvement. Track sleep quality, build bedtime / rituals, and receive AI-powered / recommendations for deeper rest. | Full Rebuild | Everything wiped? One saved phone copy / brings back every entry up to its time. / With paper alone, below 30% is risky. | `/books` |
| 6 | Daily Journaling. Structured prompts, free writing, / and sentiment analysis to build / reflective self-awareness. | Forgery Refused | A garbled false receipt, among / three, was never accepted in 300 / simulated tests. | `/audit` |

### 4.7 Audit band

| Slot | Ref | CSS | Text style | Original | DeadInk |
|---|---|---|---|---|---|
| Mark | 257, 3033, 51.5, 46.5 | 262.7, 3964, 68.7, 62 | White | Tree logo | DeadInk mark |
| Heading | 125.2, 3109.3, 315, 110 | 87, 4065.7, 420, 146.7 | `h2`, white, centred on x 296.7 | AI Therapist / Who is Always | One Receipt / Finds The Edit |
| Paragraph | 154.5, 3234.7, 257.2, 52.5 | 126, 4232.9, 343, 70 | `body`, `on-royal`, centred on x 297 | Aria, our AI therapist, is trained on over 10,000 / hours of evidence-based therapeutic frameworks / CBT, ACT, and mindfulness | The auditor scans a receipt from anyone who / paid in after Kamala, and sees what / changed. Kamala is a made-up example. |
| Button | 211.5, 3313.5, 142.5, 30 | 202, 4338, 190, 40 | `white`, 400 | Start Free Seasons (sic) | Open The Audit (`/audit`) |
| Picture | 510, 2809.5, 600, 747 | 600, 3666, 800, 996 | Image N | Profile in light streaks | See section 5 |
| Audit panel | 585, 2902.5, 450, 561 | 700, 3790, 600, 748 | `GlassPanel`, 26.7 px padding | Chat | Audit panel |
| Panel mark | 605, 2922.5, 24, 24 | 726.7, 3816.7, 32, 32 | Dark square, white mark 15 px | Tree logo | DeadInk mark |
| Panel name | 635, 2922, 97.5, 12.8 | 766.7, 3816, 130, 17 | 12.67 px, white | Aria | Audit |
| Panel role | 635, 2938.5, 97.5, 9 | 766.7, 3838, 130, 12 | 8 px in the reference, use `nano`, `#b0aca9` | AI Therapist | Made-up example |
| Badge | 945, 2922.5, 70, 24.5 | 1180, 3816.7, 93.3, 32.7 | 10.67 px white on `rgb(255 255 255 / 0.1)`, 8 px dot `#1fe03a` | Online Now | Works offline |
| Message 1, left | 605, 2994, 239.5, 53 | 726.7, 3912, 319.3, 70.7 | `small`, 19.33 px lines, `#ccced3` | I noticed you've had a tough week. How are you / feeling right now? | Scan any receipt. It is checked against the / office's books. |
| Message 2, right | 864.5, 3085, 150.5, 53 | 1072.7, 4033.3, 200.7, 70.7 | Same | Honestly a bit overwhelmed. / Work stress is high | Here is mine. I paid in / after Kamala. |
| Message 3, left | 605, 3176, 239.5, 67.5 | 726.7, 4154.7, 319.3, 90 | Same | That makes complete sense. Lets try a grounding / exercise together. can you name 3 things yours / gratful for today? (sic) | Entry 17 was changed. Original amount: ₹5,000. |
| Message 4, right | 794.5, 3281.5, 220.5, 53 | 979.3, 4295.3, 294, 70.7 | Same | I noticed you've had a tough week. How are / you feeling right now? | The office's own screen / looked normal. |
| Input bar | 605, 3403, 410, 40.5 | 726.7, 4457.3, 546.7, 54 | `small`, white, text x 759; 1 px border `rgb(255 255 255 / 0.26)` | Share what's on your mind | Scan or load a receipt or copy |
| Input button 1 | 920, 3415.5, 40, 16 | 1146.7, 4474, 53.3, 21.3 | 9.33 px, white on `#1a1414` | Voice | Camera |
| Input button 2 | 964, 3415.5, 38.5, 16 | 1205.3, 4474, 51.3, 21.3 | Same | Send | Load |

- Bubble fill: `rgb(100 116 139 / 0.33)` (est.; measured `#2e323b` where the panel is black). Padding 16 px. Square corners.
- Message 3 MUST read exactly "Entry 17 was changed. Original amount: ₹5,000." It wraps to two lines. Keep the 90 px bubble.
- Times sit 9 px below each bubble, aligned to its outer edge, 9.33 px, `#c5c5c5`. Use 9:00 AM, 9:02 AM, 9:16 AM, 9:16 AM.
- The panel is a picture of the feature. The input bar is one link to `/audit`, not a working form. Reading order for screen readers is top to bottom.

### 4.8 Data panel

Section id: `results`. Photo: CSS 40, 4736.7, 1360, 912.7 (ref 90, 3612.5, 1020, 684.5), image O.

| Slot | Ref | CSS | Text style | Original | DeadInk |
|---|---|---|---|---|---|
| Heading | 162, 3680.3, 450, 110 | 136, 4827.1, 600, 146.7 | `h2`, white | Understand Yourself / With Beautiful Data | What Happened In / Simulated Tests |
| Paragraph | 793.5, 3680.5, 238.5, 52.5 | 978, 4827.4, 318, 70 | `body`, white | Track patterns across mood, stress, and sleep / over time. Our AI surfaces actionable insights / so you know exactly where to focus. | Every figure here is simulated, using / made-up records of realistic size. / No customer has used DeadInk yet. |
| Chart card | 161.5, 3840, 580, 299 | 135.3, 5040, 773.3, 398.7 | White | Weekly Mood Trend | Rebuild After A Full Wipe |
| Meter card | 753, 3840, 285, 130 | 924, 5040, 380, 173.3 | White | Stress Score | Paper Receipts Needed After A Full Wipe |
| Bar card | 753, 3982, 285, 157.3 | 924, 5229.3, 380, 209.7 | White | Journal Activity | Simulated Tests Run |
| Tile 1 | 161.5, 4151, 211, 78.5 | 135.3, 5454.7, 281.3, 104.7 | `StatTile`, `royal` | Avg Sleep / 7.8h / +0.6h | 1 entry secretly edited among 400 / 600 of 600 / Found and restored from 1 receipt |
| Tile 2 | 383.5, 4151, 211, 78.5 | 431.3, 5454.7, 281.3, 104.7 | `StatTile`, `stat-sky` | Meditations / 12 / This week | 5 entries deleted / 150 of 150 / All restored from 1 receipt |
| Tile 3 | 605.2, 4151, 211, 78.5 | 727, 5454.7, 281.3, 104.7 | `StatTile`, `stat-blue` | Mood Avg / 80% / +8% | 20 entries deleted / 150 of 150 / All restored from 4 receipts |
| Tile 4 | 827, 4151, 211, 78.5 | 1022.7, 5454.7, 281.3, 104.7 | `StatTile`, `stat-green` | Streak / 14 days / Best: 22 | Garbled false receipt, valid signature / 300 of 300 / Not accepted, one false among 3 receipts |

Tile text: label `micro` `muted` at 5475; number `card` size at 5496.6; note `nano` `muted-2` at 5527. All start 19.4 px from the tile's left edge.

**Chart card**
- Title `ui` at (162, 5067.2), subtitle `caption` `muted` at (162, 5093.9): "Share of the register restored, by share of paper receipts collected". On phones: "% restored, by % of paper receipts".
- Pill at CSS 782, 5066.7, 100, 24 (ref 646.5, 3860, 75, 18), radius 6 px, `#e9faef`, 10.67 px 600. Text: "Simulated". The original says "12% this week" with an up arrow.
- Plot: x 198 to 877, y 5136.7 to 5305.5. Seven vertical and five horizontal dashed 1 px gridlines, about `#ececf2`. Lines 2.7 px wide. Fill under the lines fades from `rgb(85 125 243 / 0.18)` to 0.
- Axis labels 10.67 px `#565656`. In the reference the y labels sit about 23 px below their gridlines. Align them to the gridlines.
- Original light line at the seven ticks: y 5162, 5174, 5153.5, 5167, 5157, 5147, 5152. Dark line: 5184, 5190.5, 5170.5, 5179, 5157, 5150, 5162. Shape reference only. MUST NOT copy these as data.
- **Data.** Ticks: 0, 10, 20, 30, 40, 50, 60 (% of receipts). Built: `scripts/recovery-sweep.ts` measured the shipped engine at every tick and wrote `src/data/recovery.json`. Both lines are drawn from it. The points below apply only if that file is missing.
- Default: draw those three points as 8 px dots with labels and no line between them. Shade the area left of 30% in `#f5f5ff` and label it "Below 30%, don't promise recovery".
- Tests E6 and E7 in `docs/TEST_PLAN.md` record mean and worst at 30% and 20%. When the shipped engine has run them, replace these points with those results.
- If the engine also produces a full sweep file (section 11), draw both lines from it and keep the reference's look.
- Legend at (162, 5388): "Typical run" in `chart-1`, "Worst run" in `chart-2`. The reference's second legend dash is purple while its line is light blue. Use matching colours.

**Meter card**
- Title `small` at (946.7, 5064.4). Subtitle `micro` at 5089: "Simulated. Below 30%, don't promise recovery".
- Number 40 px `royal` at y 5117 (cap top): "30%". The original says 28.
- Right note, 10.67 px, right edge x 1279, y 5128: "20% rebuilt only 43% in one run". The original says "14pts vs last week".
- Bar CSS 946.7, 5164, 334.7, 7.3 (ref 770, 3933, 251, 5.5), track `#e5e5e5`, `royal` fill 30% wide. End labels 9.33 px: "0%" and "100%". The original says Low and High.

**Bar card**
- Title `small` at (946.7, 5253). Subtitle `micro` at 5278: "None gave a wrong answer".
- Bars stand on y 5382.7. The original has seven bars, 43.3 wide, pitch 48.6, heights 28.7, 50, 39.3, 64, 46, 70.7, 53.3, with the sixth in `royal`.
- DeadInk has five: 62.6 wide, 5.3 gaps, same 334.7 total. Height = tests / 600 x 70.7.

| Bar | Label (10.67 px) | Tests | Height | Fill |
|---|---|---|---|---|
| 1 | 1 edited | 600 | 70.7 | `royal` |
| 2 | 5 gone | 150 | 17.7 | `bar` |
| 3 | 20 gone | 150 | 17.7 | `bar` |
| 4 | Untouched | 600 | 70.7 | `bar` |
| 5 | Forged | 300 | 35.3 | `bar` |

Print each test count above its bar in `muted`, because the pale bars are hard to see on white.

### 4.9 Hard questions (testimonial slot)

Section id: `questions`.

| Slot | Ref | CSS | Text style | Original | DeadInk |
|---|---|---|---|---|---|
| Heading | 346.5, 4372.8, 507, 110 | 382, 5750.4, 676, 146.7 | `h2`, `heading`, centred | Trusted By Thousands / Who Found Their Calm | Hard Questions, / Honest Answers |
| Paragraph | 409.5, 4498.2, 380.2, 52.5 | 466, 5917.6, 507, 70 | `body`, `body` colour, centred | Join thousands of people who have discovered a calmer, more balanced / way to live. From reducing daily stress to improving focus and overall / well-being, our approach helps individuals | DeadInk has no customers yet, so there are no reviews to show. / These are the hard questions, with the answers we can stand behind. |
| Card 1 | 90, 4615.5, 335, 300.5 | 40, 6074, 446.7, 400.7 | Image P, no border | 4.5/5, Sarah Chen, Head of Growth Data Stream | See below |
| Card 2 | 432.5, 4615.5, 335, 300.5 | 496.7, 6074, 446.7, 400.7 | `QuestionCard` | 5/5, Sarah Chen, VP of Sales , Nexus Corp | See below |
| Card 3 | 775, 4615.5, 335, 300.5 | 953.3, 6074, 446.7, 400.7 | `QuestionCard` | 5/5, Marcus Williams, Founder, Helios SaaS | See below |

Inside each card, offsets from its top-left:

| Part | Position | Style |
|---|---|---|
| Top-left marks | 23.3, 30.7 | Original: five stars, `star`, 12 px, 17.3 px pitch. DeadInk: **six 11 px squares**, same colour and pitch, one per block in a receipt. MUST NOT be stars or look like a rating. |
| Top-right text | Right inset 24, y 26 | `count`, `#434343`, white on card 1 |
| Quote | 22.7, 80.5, width 400 | `body`, `quote` |
| Thumbnail | 22.7, 322.7, 55.3 square | Image Q |
| Name | 89.3, 325 | `name`, `#0a0a0a`, white on card 1 |
| Role | 89.3, 358 | `small`, `#434343`, `#d8d8d7` on card 1 |

| Card | Top right | Quote | Name slot | Role slot |
|---|---|---|---|---|
| 1 | 1 of 3 | None, as in the reference | Why no AI? | A missing deposit has to be proved, not predicted. |
| 2 | 2 of 3 | Do that too. But a crooked office controls its own backup. It doesn't control ten thousand pockets. | Why not just make a backup? | Hard question 2 |
| 3 | 3 of 3 | This works on paper, offline, with no network to trust. It also gives the original entry back. | Why not blockchain? | Hard question 3 |

Original quote on cards 2 and 3: "Tranquil changed how I relate to anxiety. The AI feels genuinely empathetic — not robotic. After 8 weeks my stress levels dropped measurably and I sleep 90 minutes more each night."

In the HTML the question MUST come before its answer. Use CSS order to keep the visual layout.

### 4.10 Night call to action

| Slot | Ref | CSS | Text style | Original | DeadInk |
|---|---|---|---|---|---|
| Panel | 90, 5066, 1020, 393.5 | 40, 6674.7, 1360, 524.7 | Image R | Flowers at night | See section 5 |
| Heading | 360, 5154.3, 480, 110 | 400, 6792.4, 640, 146.7 | `h2`, white, centred | Your mental health / deserves daily care | Wipe the whole book. / Then bring it back. |
| Paragraph | 442.5, 5279.6, 315.8, 35 | 510, 6959.5, 421, 46.7 | `body`, `on-night`, centred | Join 48,000+ people who've transformed their wellbeing / with Tranquil. Start free today no credit card required. | Press ATTACK, then load a phone copy saved before it. / Every name and amount is made up. |
| Button 1 | 478, 5341, 115.5, 31 | 557.3, 7041.3, 154, 41.3 | `ghost` | Start Free | Start Here (`/counter`) |
| Button 2 | 606, 5341, 115.5, 31 | 728, 7041.3, 154, 41.3 | `white`, 400 | Talk To AI | Attack Books (`/books`) |

Panel colours, for a CSS stand-in: `linear-gradient(180deg, #01307e 0, #012b73 25%, #0e2b4f 60%, #0a0e1e 92%, #030a1c 100%)`, with the left edge warmer in the middle (`#2c4363` at 55%).

### 4.11 Footer

| Slot | Ref | CSS | Text style | Original | DeadInk |
|---|---|---|---|---|---|
| Mark | 91.5, 5590.5, 109.5, 99 | 42, 7374, 146, 132 | `ink` | Tree logo | DeadInk mark |
| Wordmark | 237.5, 5611, 406.5, 71 | 236.7, 7401.3, 542, 94.7 | `wordmark`, 350, `ink`, text box x 224.7 | MINDEASE | DEADINK |
| Column 1 | 676, 5586.2, 67.5, 154.5 | 821.3, 7368.3, 90, 206 | Head 12 px 600 `#0a0a0a`; links `small` `#363839`, 30.1 px pitch, first link y 7399 | PRODUCT: Features, AI Therapy, Mood Tracking, Meditation, Sleep, Journal | PRODUCT: Counter, My Copy (`/copy`), Receipt, Books, Audit |
| Column 2 | 857.2, 5586.2, 86.2, 132 | 1063, 7368.3, 115, 176 | Same | COMPANY: About, Blog, Careers, Press, Contact | LEARN: How it works (`#how`), Test results (`#results`), Hard questions (`#questions`), Who it is meant for (`#places`) |
| Column 3 | 1038, 5586.2, 72, 132 | 1304, 7368.3, 96, 176 | Same, plain text | SUPPORT: Help Center, Privacy Policy, Terms of Service, HIPAA, Security | NOTES: Simulated data, No customers, Works offline, No server, No AI |
| Rule | 90, 5752.5, 1020, 1 | 40, 7590, 1360, 1.3 | `rule` | Line | Line |
| Bottom left | 90, 5772.8, 195, 12 | 40, 7617.1, 260, 16 | 10.67 px, `#363839` | © 2025 TranquilAI, Inc. All rights reserved. | DeadInk, a hackathon project. All results are simulated. |
| Bottom right | 1018.5, 5772.8, 91.5, 12 | 1278, 7617.1, 122, 16 | 10.67 px, 7.3 px dot `#00e06f` | All systems operational | Works offline |

A source-code link MAY be added to column 2 when its address exists. The address is UNKNOWN.

### 4.12 Lines changed for the phone copy

Decided on 30 December 2026. Geometry, line breaks and slot sizes stay as they are. Only lines that the phone copy makes wrong or incomplete change. Widths were measured in Segoe UI and fit their slots. The tables above already show the new text.

| Slot | Old | New |
|---|---|---|
| 4.6 card 1, text | It shows your own payment. / Its QR code also holds six / small blocks. | It shows your own payment. / On paper it holds six blocks. / A phone keeps the locked book. |
| 4.6 card 5, text | Everything wiped? With 30% of receipts, / simulated tests brought back about 99% / on average, 86% in the worst run. | Everything wiped? One saved phone copy / brings back every entry up to its time. / With paper alone, below 30% is risky. |
| 4.7 input bar | Scan or load a receipt | Scan or load a receipt or copy |
| 4.8 chart subtitle | Share of the register restored, by share of receipts collected | Share of the register restored, by share of paper receipts collected |
| 4.8 chart subtitle, phone | % restored, by % of receipts | % restored, by % of paper receipts |
| 4.8 meter title | Receipts Needed After A Full Wipe | Paper Receipts Needed After A Full Wipe |
| 4.10 paragraph, line 1 | Press ATTACK, then collect ten receipts we tested beforehand. | Press ATTACK, then load a phone copy saved before it. |
| 4.11 column 1 | Counter, Receipt, Books, Audit | Counter, My Copy (`/copy`), Receipt, Books, Audit. The column has room for six links |

Unchanged on purpose: the hero, statement, tools and audit-band lines speak about what one paper receipt does, and stay true. "Works offline" and "No server" stay true, because email is optional. The answer about "ten thousand pockets" stays true.

## 5. PICTURE SLOTS

**Built:** every slot is filled with CC0 pictures. Sources and changes are in `docs/IMAGE_CREDITS.md`. Slot A is delivered wider than listed: 650 x 910 at CSS x 120, so its left side can fade out.

No slot may use the reference's own photographs. Each needs a licensed or generated picture that matches this brief. Supply files at twice the CSS size, as AVIF or WebP with a JPEG fallback. Until a picture exists, fill the slot with the gradient of its two listed colours. Never show a broken image.

| Id | CSS size | Crop and subject | Light | Colours |
|---|---|---|---|---|
| A | 530 x 910, transparent cut-out | Head and shoulders, three-quarter view facing right, chin raised, hair moving, face centred near CSS (440, 330). Blurs from the neck down and fades to transparent by y 1000. An adult looking up from holding a paper slip suits the product. | Hard warm sun from the right | Skin and dark hair; clothing plain blue `#7497db` or darker (section 8) |
| B | 286 x 99 | Wide strip: raised hand holding a paper receipt in front of a large window | Bright backlight, dark sides | Dark brown edges `#1c1008`, pale blue centre `#a9c3d6` |
| C1 to C3 | 37 px circles | Macro of receipt paper, QR squares, ink. No faces. | Flat | `#ffffff`, `#000c13`, `#ff5400` |
| D | 526 x 513 | Centred bust, front view, eyes closed or calm, dark top. A vegetable seller matches Kamala's story. Lower quarter dissolves into a warm blur. | Low warm sun on the face | Sky `#72929f`, hair `#7a3216`, base `#d39b5b` |
| E | 184 x 81 | Two hands holding a row of paper receipts | Soft studio | `#8b918d`, white |
| F | 184 x 81 | One neutral adult, head and shoulders, or a shop counter | Soft studio | Beige `#c9b79c` |
| G | 243 x 314 | Close-up portrait or still life: receipt among old machine parts and flowers | Hard sun, deep green shadow | `#152e2e`, cream `#d8d2bd` |
| H | 442 x 614 | One person seated outdoors, looking left, hills and water behind | Overcast evening | `#939eb0` top, `#554b23` middle, `#024380` bottom |
| I | 243 x 314 | Flat lay from above: receipts and stamps among white flowers | Dappled sun | `#dfdeca`, greens |
| J | 194 x 256 | Person from behind, centred, by water | Soft green daylight | `#5f8a6a` |
| K | 194 x 256 | Person in profile facing left, looking down at a paper slip | Golden backlight from top left | `#231b01`, `#d9b04a` |
| L | 362 x 221 | Face from above, eyes closed, flowers | Warm late sun | `#d79b6c`, greens |
| M | 442 x 221 | Person from above on grass, writing in a ledger | Hard midday sun | `#7d8250`, black clothing |
| N | 800 x 996 | Dark head in profile facing right, streaks of light behind. An ink cloud with sparks also works. The middle must be near black so the panel text stays readable. | Glowing rim | `#061261`, `#fcedd8`, `#0c0c3c`, orange `#fabc83` |
| O | 1360 x 913 | Blurred flowers and a dark shape under a blue evening sky, thin lightning at top left | Dusk | `#3466a0` top, `#1d1941` centre, `#151f15` bottom |
| P | 447 x 401 | One still person on a chair, blurred crowd passing | Cold daylight | `#5ebce0` top, `#25667b` middle, `#1e1b0c` bottom |
| Q | 55 px square, 3 of them | Card 1: crop of P. Card 2: figure on a sunlit hill. Card 3: paper in the wind on a grey field. | As P | `#212403`, `#2d3412` |
| R | 1360 x 525 | Out-of-focus cosmos flowers, right half brighter | Night | `#01469b` to `#030a1c`, pinks |

- People in pictures MUST NOT be named, quoted or presented as customers.
- `docs/IMAGE_CREDITS.md` lists the source and licence of each picture. CC0 does not include model releases, so people in pictures MUST stay unnamed.
- Decorative pictures use `alt=""`. Slot D uses alt text "Illustration of Kamala, a made-up example".

## 6. APP SHELL (derived)

| Part | Desktop, 1024 px and up | Phone, 390 px |
|---|---|---|
| Header | 113 px high, `royal`, same nav items as section 4.1, current route underlined with a 1 px line 4 px below the text | 72 px high, mark, wordmark, nine-dot menu |
| Page | `paper` background, 40 px gutters, 64 px top padding | 16 px gutters, 32 px top padding |
| Title | `h2`, sentence as written in section 7 | 40/44 px |
| Grid | 12 px to 17 px gaps, square panels, no shadow | One column, 16 px gaps |
| Buttons | 48 px high, at least 155 px wide, may grow with the label | Full width, 48 px high |
| Inputs | 48 px high, white, 1 px `#767676`, 16 px text, label above in `small` `body` | Same. 16 px text stops iOS zooming in. |
| Phone menu | Not used | Full-screen `royal` sheet, five links at 32/40 px, close button 44 x 44 |

One line MUST appear at the bottom of every app route except `/copy`, `small`, `muted`: "Simulated records. In this demo the auditor kit is kept in this browser." When the auditor's lock (second stage) is built, change it to match the claims then allowed in `docs/SECURITY.md`.

## 7. APP SCREENS (derived)

Flows are defined in `docs/PROCESS_FLOW.md`, verdict codes in `docs/TRD.md`. This section defines layout and on-screen text. Amounts use Indian grouping (`en-IN`): ₹5,000 and ₹1,00,000. Text in quotes is final. `{braces}` are live values from the engine. MUST NOT hard-code a result the engine did not produce.

"Start again" (demo reset) MUST appear on `/books` and `/audit` as an underlined text button at the right end of the title row. Dialog: "Start again?" "This clears the books, the copies, the receipts and the auditor kit on this device." Buttons "Start again" (`danger`) and "Cancel" (`outline`, focused first).

### 7.1 `/counter`: take a deposit, show the moving code

Title: "Make A Deposit". Intro: "You are a member paying in. You leave with the whole book on your phone, locked, and can print a receipt if you want paper."

- **Desktop:** two columns. Left, white panel 552 px, 40 px padding, as high as its content: fields "Member number" (numeric, required), "Amount in rupees" (numeric, required), "Label" (optional, 13 bytes, help text "Use a made-up name."), button `ink` "Issue receipt". Right, `royal` panel, centred column, 24 px gaps.
- **Right panel after a deposit, top to bottom:**
  1. "Receipt {n} issued." (`card`, white)
  2. White card, at most 520 px wide, 24 px padding: member, label, date and time (`small`, `muted`); amount at 40/48 px; the moving code (section 7.6).
  3. "Film this with your phone. It carries all {count} entries, locked, and this one copy can bring them all back." (`body`)
  4. "Point your normal camera at it to open the page that saves it, or open My Copy." (`small`, `on-royal`)
  5. Buttons in a 2 x 2 grid: "Save file", "Share", "Save GIF" (`ghost`), "Print receipt" (`white`, opens `/receipt#…` in a new tab). While a GIF is made its button reads "Making GIF {p}%".
  6. "File {size}, GIF about {size}. Sharing by email stores the locked copy with the mail provider." (`small`)
- **The still code MUST NOT appear on this route.** It exists only behind "Print receipt".
- **Demo aids**, `stone` strip under both columns, headed "For the demo", note "Made-up people who pay in after you. The book has {count} entries." Three `outline` buttons: "Add five customers", "Add 10,000 entries", "Add 100,000 entries". While running: "Adding {p}%", all three disabled. Note below: "The large sets show a book of real size. They get no paper receipts." A button that would pass 120,000 entries is disabled.
- **Phone, 390 px:** form first, then the `royal` panel, then the strip. Panel padding 16 px and card padding 16 px, so the moving code is at most 294 px wide. Buttons one per row, full width.

| State | What the screen shows |
|---|---|
| Empty | Right panel: mark, "Your receipt will appear here." |
| Loading | Button label "Issuing", arrow box becomes a spinner, fields locked. Show only past 200 ms. |
| Success | As above |
| Share not supported | "This browser cannot share files. The copy was saved instead: attach it to an email or a message." |
| GIF saved | "For email, send the file instead. Some mail apps shrink or freeze GIFs." |
| Error, GIF | "The GIF could not be made. Save the file instead." |
| Error, amount | 1 px `danger` border and text under the field: "Enter an amount above ₹0 and up to ₹1,00,00,000." |
| Error, member number | "Enter a member number." |
| Error, engine | Panel with a 4 px `danger` left edge: "The receipt could not be made. Nothing was saved." Button "Try again" |
| Error, bulk entries | "The entries could not be added. Nothing was changed." |
| Disabled after ATTACK | Form replaced by "The office database is gone." and "The copies are not. They are on people's phones." Button "Rebuild it at the audit" to `/audit`. After a rebuild: "The books are back, but this office's keys were wiped." Button "Start again" |
| Book full (120,000 entries) | "This book is full. Start a new one." |

### 7.2 `/receipt`: one paper receipt, for printing

Opened by "Print receipt" or by scanning a printed code. The only route with the still code. A white paper slip, centred on `paper`. It is the only thing that matters on this route. It is drawn from the data after `#` in the link.

| Part | Screen | Print, 80 mm paper | Print, 58 mm paper |
|---|---|---|---|
| Slip width | 390 px on desktop, 358 px on a 390 px phone | 80 mm | 58 mm |
| QR code with quiet zone | 356 px (4 CSS px per module) | 66.8 mm (0.75 mm per module) | 44.5 mm (0.50 mm per module) |

Order, top to bottom: mark and wordmark, "Receipt {n}", member number, label, date and time, amount at 48 px, QR code, "Checked at the audit.", "Simulated record".

**QR rules for the still code. These override every other style rule in this file. The moving code has its own rules in 7.6.**
- `docs/TRD.md` fixes the code: version 16, level M, 81 x 81 modules, 89 x 89 with the quiet zone.
- Dark modules `#000000` on `#ffffff`. No tint, gradient, opacity, blur, shadow, rounding, logo or overlay. No dark mode.
- Quiet zone: 4 modules of `#ffffff` on all four sides. No text, border or tear line inside it.
- Each module is a whole number of device pixels, and at least 3 CSS px: `module = floor(availableWidth x devicePixelRatio / 89)` device pixels. Centre the leftover space. The code itself has 0 side padding inside a 358 px slip.
- At 320 px wide the code is 267 px (3 CSS px per module).
- Draw as SVG with `shape-rendering: crispEdges`, or canvas with `image-rendering: pixelated`. Never scale a bitmap by a fraction.
- Never animate the still code. Page animations MUST NOT cover it.
- Scanning on real phones is **untested**. If tests S1 or S2 in `docs/TEST_PLAN.md` fail, enlarge the code first. The layout has room for a level L code (73 modules) or two stacked codes.

Buttons under the slip: "Save image" (`ink`), "Show full screen" (`outline`), "Print" (`outline`), and the paper width, 80 mm or 58 mm. Full screen is a white page with only the code and a 44 px close button. It SHOULD request a screen wake lock where supported.

"Save image" MUST produce a PNG of the slip at 3x, because `/audit` can load saved receipts.

```css
@media print {
  @page { size: 80mm 200mm; margin: 0; }      /* 58 mm paper: size 58mm 170mm */
  body { background: #fff; }
  .no-print { display: none !important; }
  .receipt-slip { width: 80mm; padding: 4mm 0; box-shadow: none; }
  .receipt-qr { width: 66.8mm; height: 66.8mm; margin-inline: auto; print-color-adjust: exact; }
}
```

| State | What the screen shows |
|---|---|
| Empty, no data in the link | "No receipt here yet." Button "Make a deposit" to `/counter` |
| Loading | White square of the code's final size with "Drawing the code". No layout shift. |
| Success | The slip |
| Error, damaged link | "This receipt could not be read." "Scan the code again, holding the phone still." |

### 7.3 `/books`: the office ledger

Title: "The Books". Subtitle, `body`: "You are the crooked manager. Change or delete any entry, then check it at the audit."

- **Desktop table:** white panel, full width. Head row 48 px, `small` 600. Rows 56 px, 1 px `rule` between them. Columns: Entry (right-aligned), Member, Label, Date, Amount (right-aligned, tabular figures), Actions.
- **Actions per row:** "Edit" and "Delete", `small`, underlined, 44 px tall click areas.
- **Toolbar right:** `danger` button "ATTACK". Outside dialogs it is the only red button in the app.
- **Phone:** each row becomes a white card: entry and amount on the first line, member, label and date on the second, two actions below. ATTACK sits in a bar fixed to the bottom, 16 px gutters.
- More than 50 entries: 50 per page, "Page {p} of {pages}". Default sort: newest first. MUST stay usable with 100,000 entries.

Edit happens in the row: the amount becomes an input with "Save" and "Cancel". Focus moves into it. Escape cancels.

| State | What the screen shows |
|---|---|
| Empty | "The books are empty." Buttons "Make a deposit" and "Start again" |
| Loading | Eight 56 px bars in `tile`. No shimmer. |
| Edited row | Looks like any other row. No badge, colour or old amount: on the office's own screen everything looks normal. |
| Deleted row | The row is gone. Later rows keep their entry numbers. |
| Status after either | One neutral line under the table: "Saved." with a link "Check it at the audit" |
| Confirm ATTACK | Dialog: "Wipe the office database?" "This erases all {n} simulated entries. Phone copies, paper receipts and the auditor kit are kept elsewhere and are not touched." Buttons "Wipe everything" (`danger`) and "Cancel" (`outline`, focused first) |
| Attacked | Panel in the section 4.10 night colours: "0 entries left." "Phone copies, paper receipts and the auditor kit are kept elsewhere." Buttons "Bring it back" to `/audit` (`white`) and "Start again" (`ghost`) |
| Error, storage | "This browser is not saving data. A reload will lose the demo." The app keeps working in memory. |

### 7.4 `/audit`: check the books

Title: "Check The Books". Intro: "You are the outside auditor. Members bring you their phone copies and paper receipts."

The scan panel takes everything in one place: paper receipts, the moving code, still images, GIFs and copy files.

- **Desktop:** two columns, 552 px and the rest, 17 px gap, **min-height** 560 px (a fixed height overflowed by 35 px at 1024 px). Left: `#0f0d0e` scan panel, white text, a 320 px square viewfinder with a 1 px 50% white border, then `white` button "Load images or files". Camera-off hint: "Point it at a phone's moving code or a paper receipt." While a moving code is read, the panel shows the bar and count of 7.5. Right: result panel, white, 40 px padding.
- **Phone:** scan panel first with a full-width square viewfinder, then the result. When a result arrives, scroll it into view and move focus to its heading.
- `GlassPanel` MAY frame the scan panel when image N is behind it. Text there MUST still pass section 8.
- **Demo aids**, `outline` buttons in a `stone` strip under both columns, headed "For the demo":
  - "Take one phone copy": "Stands in for one customer's phone. It holds the whole book." It gives the newest Copy. First in the strip.
  - "Take one paper receipt": "Finds a change. It cannot rebuild a wiped book alone." It gives the newest Receipt not yet loaded.
  - "Collect ten receipts": "Paper only. This set was chosen in advance because it is known to work." Disabled above 60 entries, with "Ten paper receipts rebuild up to 60 entries. This book has more, so use a phone copy."
  - "Signed, but false" and "Bad signature": "Try a forged receipt. Both should be refused."
  - Four columns from 1440 px, two from 768 px, one on phones.
- **Loaded items:** a wrapped row of 48 px tiles under the scan panel, each with a remove button: "{n}" for a Receipt, "Copy of {count}" for a Copy. Counter: "{k} items loaded". Text button "Clear all".

Result panel, top to bottom: status line (`small`, `muted`), heading (48/52.8 px, 32/36 px on phones), one sentence, line saying what covers the entry, actions, three outlined tiles.

| State or verdict | Heading | Sentence | Actions and tiles |
|---|---|---|---|
| Empty | "Scan a copy or a receipt." | "One phone copy brings back everything saved in it. One paper receipt finds a change." | None |
| Camera asking | "Allow the camera to scan." | "Or load images or files instead." | "Load images or files" |
| Camera denied | "The camera is blocked." | "Load images or files, or allow the camera in your browser settings." | "Load images or files", "Try the camera again" |
| No camera | "No camera found." | "Load images or files instead." | "Load images or files" |
| Scanning | Keep the last result | Viewfinder text: "Hold the whole code inside the square." After 8 s: "Move closer, or add light." | None |
| Loading | "Checking the books." | "{done} of {n} entries checked." | 4 px progress bar, `royal` on `bar` |
| `BALANCED` | "The books balance. {n} entries checked." | "Entries after number {n} are not covered." | Tiles: checked against ({evidence}), entries checked, changes found 0 |
| `CHANGED`, edited | "Entry 31 was changed." then in `royal` "Original: ₹5,000." | "Member {m}. The books now say ₹500." | "Restore the entry" (`ink`), "Print differences" (`outline`). Tiles: Member, Books say, Receipt says |
| `CHANGED`, missing | "Entry 31 was deleted." then in `royal` "Original: ₹5,000." | "Member {m}. It is missing from the books." | Same. After restoring: "Entry 31 is back in the books." |
| `CHANGED`, several | "{k} entries were changed." | "Each one is listed with its original." | List, first 200 rows, then "And {m} more. All of them are restored together.": entry, member, books say, original. "Restore all", "Print differences" |
| `REBUILT`, complete | "{n} of {n} entries rebuilt from {evidence}." | "Every entry up to number {n} is back." | Progress bar, "Put the register back" (`ink`), then the list of restored entries, first 200 rows |
| `REBUILT`, partial | "{x} of {n} entries rebuilt from {evidence}." | "{n - x} entries are still missing. One paper receipt can work out about six missing entries. Add one phone copy, or more receipts." | "Put back these {x}" (`outline`). Dialog: "Put back only part of the register?" |
| `NEED_MORE_RECEIPTS` | "Something was changed." | "Add a phone copy or another receipt to find out what." | None. "Found so far:" and a list, if there are findings |
| `CONTRADICTION` | "These contradict each other. Refused." | "At least one is false. Nothing was restored." | 4 px `danger` left edge. "Remove one from the list, or clear them all." "Clear all" |
| Any rejected item | Keep the last result | Status line, `danger`: the text for its reason in `docs/PROCESS_FLOW.md`, "Rejected items" | None |
| Nothing readable in the file | Keep the last result | "Nothing was found in this file. Load another one." | None |
| Part of a Copy | Keep the last result | "That was only part of a copy. Film the moving code, or load the whole GIF or file." | None |

- `{evidence}`: "1 phone copy", "10 receipts", "1 phone copy and 3 receipts".
- Line under every finding: "{receipts} and {copies} cover this entry." With one: "1 receipt covers this entry." or "1 phone copy covers this entry." MUST NOT say "proved".
- "Entry 31", "₹5,000" and "₹500" are the demo's expected values. Show whatever the engine returns.
- "Restore the entry", "Restore all" and "Put the register back" MUST ask for confirmation before writing to the books.
- "Print differences" and the 58 mm and 80 mm print layouts belong to the second stage (`docs/MVP.md`). Hide the button until it works.
- `TWO_VERSIONS`: heading "The office signed two histories.", sentence "Receipts up to {after} and receipts from {before} on disagree. Nothing was restored.", then a table of entry, older amount, newer amount. Same red edge as `CONTRADICTION`.
- Longer headings wrap to two lines at 48 px. Do not shrink them.
- Colour never carries the result alone. Each heading states it in words.
- The result region uses `aria-live="polite"`. Contradiction and camera errors use `role="alert"`.

### 7.5 `/copy`: the customer's phone

Title: "My Copy". Intro: "Keep the whole locked book on your phone. You cannot read it, but an auditor can use it to bring everything back." This route shows no line about the auditor kit, because it stands for the customer's own phone.

**Collecting.** Desktop: scan panel left (as on `/audit`), white panel right, 17 px gap. Phone: scan panel first, full width, then the white panel.

| Part | Text |
|---|---|
| White panel heading, 48/52.8 px (32/36 on phones) | "Film the moving code." If opened from a frame: "Almost there." |
| White panel text | "Start the camera and hold it on the counter's screen until the bar is full. You can start at any moment, and missed pictures do not matter." "Nothing is sent over the internet." |
| Scan panel hint, camera off | "Point it at the moving code on the counter." |
| Camera on, nothing yet | "Hold the whole code inside the square." After 8 s: "Move closer, or add light." |
| Collecting | "Keep the moving code inside the square." 4 px bar, white on `rgb(255 255 255 / 0.25)`, then "{have} of {need} pieces" (`small`) |
| Button | "Load images or files" (`white`): Copy files, GIFs, images |

The camera MUST start only after "Start the camera" is pressed. The bar moves only when a new frame counts; repeats do not move it.

**Saved.** Desktop: two equal columns. Phone: one.

- White panel: heading "{count} entries saved. They are locked.", "Made {date and time}. Later entries are not in it.", "Save it as a file too. Phones sometimes clear what a browser keeps.", then "Save file", "Share", "Save GIF" (`outline`) with the size line of 7.1, then the underlined text button "Remove from this browser".
- `royal` panel: "After an attack, this copy alone brings back all {count} entries." and "Show it to the auditor" (`white`). Pressed: heading "Let the auditor film this.", the moving code, "Hide the code" (`ghost`).

| Error | Text, `danger`, under the white panel's text |
|---|---|
| Nothing readable in the file | "Nothing was found in this file. Try another one." |
| Another QR code | "This code is not from DeadInk." |
| One frame only, or a GIF cut short | "That was only part of a copy. Film the moving code, or load the whole GIF or file." |
| Paper receipt | "This is a paper receipt. Film the moving code to keep the whole book." |
| Camera blocked or missing | As on `/audit` |

MUST NOT say that the copy is genuine: the phone cannot check it.

### 7.6 The moving code (Animated code)

Used on `/counter` and `/copy`. Behaviour: `docs/COPY_SPEC.md`, "ANIMATED CODE". Text takes the colour of the panel around it.

| Part | Spec |
|---|---|
| Code | White square, as wide as its container, at most 480 px. Canvas drawn in whole device pixels, 4-module white border, `#000000` on `#ffffff`. No tint, rounding, logo, fade or change of size between frames |
| Module size | At least 3 CSS px where possible. On a narrow screen the chunk size gets smaller, not the modules |
| Row below | "Pause" or "Play" (text button, 44 px high), then speeds as radio buttons: "Slow", "Normal", "Fast" (5, 10, 15 frames per second) |
| Reduced motion | Starts at "Very slow" (2 frames per second), shown as a fourth choice |
| Count | "Picture {i}. A phone needs about {need}, in any order." While preparing: "Preparing the code." |
| Warning | "Warning: this code flashes quickly. If flashing patterns affect you, pause it and save the file instead." Always visible, `small`, directly under the controls. MUST NOT be a tooltip or behind a click |
| Name for screen readers | "Moving code with all {count} locked entries". The changing picture number MUST NOT be announced |

Playback stops in a hidden tab. No other movement MAY happen near the code.

## 8. ACCESSIBILITY

### Contrast failures in the reference

Targets: 4.5:1 for text, 3:1 for text of 24 px and up (or 18.67 px bold) and for essential graphics.

| Item | Measured | Needs | Smallest change that fixes it |
|---|---|---|---|
| Headline 1, white on sky | 3.26 at the top, 2.36 at the bottom, 1.60 over the shirt | 3 | `.sky-aa` below, and darker clothing in image A |
| Headline 2, white on sky | 1.95 top, 1.46 bottom, 1.35 over the shirt | 3 | Same |
| Bullet 2, white on the left glow | 3.62 | 4.5 | Left glow `--a` from 0.27 to 0.16 (4.8) |
| Bullet 3, white on pale sky | 3.78 | 4.5 | `.sky-aa` with left glow `--a` 0.12 (4.6). Changing the glow alone is not enough. |
| Audit message 1 over the bright patch of photo N | 2.65 | 4.5 | Bubble fill `rgb(15 13 14 / 0.6)`, or keep image N dark there |
| White number on `#4183ff` | 3.55 | 3 for icons, passes | If a square ever holds text, use `#1f66f0` (4.98) |
| Tile 2 number `#0089c7` | 3.89 | 3 at 24 px, passes | None. Not for smaller text. |
| Tile 4 number `#00a63e` | 3.22 | 3 at 24 px, passes | None. Not for smaller text. |
| Green pill text | 2.97 | 4.5 | `#007a2e` (5.07) |
| Glass stat note on photo D | 3.94 | 4.5 | Text `#ffffff` (5.58) |
| Input text over a bright patch of photo N | 1.93 | 4.5 | Fill the bar with `rgb(15 13 14 / 0.6)` (7.7), or keep image N dark there |
| Data paragraph and heading over pink flowers | 3.07 | 4.5 and 3 | Keep image O at `#3466a0` or darker behind text |
| Light chart line on white | 2.0 | 3 | `#5a8fef` or direct labels. Direct labels are specified. |
| Pale bars on white | 1.15 | 3 | Counts printed above the bars, as specified |
| Orange stars | 3.22 | Decorative | None |
| 8 to 9.33 px text | Not a contrast rule | Readability | Landing page only. App routes start at 13.33 px. |

**Headline fix.** Keeping the white text and moving the pale part of the sky lower raises the typical contrast from 2.6 to 4.0 on line 1 and from 1.7 to 3.3 on line 2.

```css
.sky-aa {
  background: linear-gradient(180deg,
    #013cad 0, #0741af 60px, #0c44b1 120px, #1349b3 200px, #1950b7 280px, #2357bb 360px,
    #335fc0 440px, #426cc6 520px, #4f77cb 620px, #5a80cf 720px, #658ad4 820px,
    #7093da 905px, #a3b9e9 960px, #d2ddf3 1005px, #edf0f9 1040px);
}
/* Also: right glow --a: 0.12, left glow --a: 0.12, count label colour: var(--color-ink) */
```

- Default: `.sky`, because the user asked for a 100% match.
- `.sky-aa` MUST apply automatically under `@media (prefers-contrast: more)`.
- UNRESOLVED, for the user: make `.sky-aa` the default. This file recommends it. It is a one-class change in `HeroSky`.
- Whichever sky is used, the subhead (7.31:1) states the main claim in readable text.

### Focus, keyboard and size

- `:focus-visible`: 2 px outline, 3 px offset. `#0039a4` on `paper`, white and `stone`. White on `royal`, photos and dark panels.
- Never remove the outline. Square corners.
- All actions reachable by keyboard. Dialogs trap focus, close on Escape and return focus.
- Click areas at least 44 x 44 on touch screens. Landing-page buttons keep their 40 px look and extend the click area with a pseudo-element.
- First tab stop on every route: "Skip to content".

## 9. RESPONSIVE BEHAVIOUR

The reference shows only the desktop. Everything below 1440 px is derived.

| Item | 1440 | 1024 | 768 | 390 |
|---|---|---|---|---|
| Gutter | 40 | 32 | 24 | 16 |
| Hero height | 1040 | 860 | 820 | 780 |
| `hero-1` / `hero-2` | 140 / 164.9 | 98 / 115 | 72 / 85 | 56 / 50 |
| `h2` | 66.67 | 52 | 48 | 40 |
| `subhead` | 41.33 | 32 | 32 | 28 |
| `statement` | 48 | 36 | 36 | 32 |
| Nav | Full | Full | Mark, wordmark, menu | Mark, wordmark, menu |
| Bullets and arc | Shown | Shown | Hidden | Hidden |
| Portrait A | x 240 | Scaled 0.75 | Centred, 60% width | Centred, behind text, 80% width |
| Headline picture | Between the words | Between the words, height = cap height | Own line, 100% x 96 | Own line, 100% x 96 |
| Places row | 5 across | 5 across, 172 wide, icon 32, label 16 px | Wraps 3 + 2 | 1 column, 56 high |
| Portrait and statement | Side by side | Side by side, portrait 440 | Stacked | Stacked, portrait square |
| Inline button | In the sentence | In the sentence | Under the sentence | Under, full width |
| Bento | 3 columns | 3 columns, picture widths scale by 0.71 | 2 columns | 1 column, 520 high |
| Audit band | Side by side | Side by side, picture 560 | Stacked | Stacked, panel 16 px inside the picture |
| Data panel | As measured | Chart full width, two cards below, tiles 2 x 2 | Same | One column, chart 280 high |
| Question cards | 3 | 3, quote 14.67 px, name 16 px | 1 | 1, height by content |
| Footer | Wordmark left, 3 columns | Wordmark above, 3 columns | Same | Wordmark 72 px, columns 2 + 1 |

- Between breakpoints use `clamp()` for type, not jumps.
- The `/` line breaks in section 4 hold at 1440 px and up. Below that, let paragraphs wrap on their own.
- Phone hero order: nav, subhead, button, portrait, headline, paragraph, count.
- Below 390 px, `hero-1` is 48 px and `hero-2` is 42 px, so "IT COMES BACK" (about 278 px) fits the 288 px column at 320 px.
- "IT COMES BACK" at 50 px is 331 px wide and fits the 358 px phone column. "DELETE ONE" and "HERE" sit on separate lines on phones.
- No horizontal scrolling at 320 px and up, apart from a table wrapper on `/books` at 768 px.
- At 390 px body text stays 16 px. Landing text below 12 px rises to 12 px.
- `backdrop-filter` unsupported: panel becomes `rgb(15 13 14 / 0.88)`.

## 10. MOTION

**Proposal by this file's author.** The reference is a still image and shows no motion.

| Element | Motion | Time and easing |
|---|---|---|
| Hero clouds | Shader drift, `speed` 1 | Continuous |
| Hero text and picture | Fade in, rise 16 px, 60 ms apart | 500 ms, `cubic-bezier(.2,.7,.2,1)` |
| Sections | Same, once, when 20% visible | 500 ms |
| Arrow buttons | Arrow moves 3 px right on hover and focus | 160 ms ease-out |
| Bento cards | Picture scales to 1.03 on hover | 400 ms ease-out |
| Audit panel messages | Appear one by one, once | 300 ms each, 500 ms apart |
| Meter, bars, dots | Grow from zero, once | 700 ms ease-out |
| Rebuild count | Follows real engine progress. MUST NOT be faked with a timer. | Live |
| Moving code | 5, 10 or 15 frames per second, no transition between frames | Until paused or hidden |
| ATTACK | Rows clear from top to bottom | 600 ms in total |
| Dialogs | Fade | 150 ms |

Under `prefers-reduced-motion: reduce`: no shader, no movement, no count-up, no scroll effects. State changes appear at once. The moving code is the one exception, because it carries the data: it starts at 2 frames per second and can be paused. Content MUST be visible if JavaScript animation never runs.

## 11. DEPENDENCIES: WHAT THE TECHNICAL DESIGN MUST SUPPORT

Checked against `docs/TRD.md` on 29 December 2026. "Covered" means that file already provides it.

| # | Need | Status |
|---|---|---|
| 1 | A typed verdict for every state in 7.4, with entry number, original, current value and the numbers of Receipts and Copies that cover it | Covered |
| 2 | Per-receipt rejection reasons, without losing the last result | Covered |
| 3 | Progress events from `engine.worker.ts` | Covered |
| 4 | A code of 81 modules, at least 3 CSS px each | Covered |
| 5 | Image input that accepts the PNG saved from `/receipt` | Covered by image upload. Test S5 checks screenshots; add the saved PNG. |
| 6 | Bytes of a Copy straight after a deposit, its count, and the expected GIF size | `docs/COPY_SPEC.md`: `makeCopy`, `readCopyInfo`, `estimateGifBytes` |
| 7 | "Works offline" and "No server" are printed on the page | Installing for offline use is first in the cut order in `docs/MVP.md`. If the built app does not work with the network off after first load, remove "Works offline" from the badge and the footer. |
| 8 | Self-hosted fonts and pictures | Covered: `public/fonts/` and `public/images/` in `docs/TRD.md` |
| 9 | CloudShader may be mounted and unmounted, and its canvas reached to release the context | Covered: `HeroSky` in `docs/TRD.md` |
| 10 | Font credits: Selawik (Microsoft) and Noto Sans, both OFL | Needed in the README |
| 11 | Optional script: recovery sweep from 0 to 60% of receipts, mean and worst, written to a JSON file for the chart in 4.8 | Covered: `scripts/recovery-sweep.ts` in `docs/TRD.md`, optional |

## 12. WHERE 100% SIMILARITY IS IMPOSSIBLE OR UNWISE

| Item | Decision | Reason |
|---|---|---|
| Name, logo, photographs | Replaced | They belong to someone else |
| Testimonials, ratings, client logos, "100K+", "48,000+" | Replaced with labelled simulated results and hard questions | DeadInk has no customers |
| Typeface on phones and Macs | Selawik where Segoe UI is not installed | Segoe UI cannot be hosted. Drift up to 7 px per line. |
| Second headline line | Starts about 160 px further left | "IT COMES BACK" is longer |
| Mood chart lines | Three tested points until a real sweep exists | No invented data |
| Seven weekday bars | Five test bars | The source has five counted tests |
| Source-file lines softened | "Any customer can scan" became "the auditor scans"; "reveals nothing" was dropped | `docs/SECURITY.md` forbids both claims |
| Two added captions | Places row, Kamala | Without them the page misleads |
| Shader clouds | Blurred at 30% opacity | At full strength it does not look like the reference and hides the headline |
| Sky behind the headline | Matches by default, readable version ready | White on pale blue fails contrast |
| Typos ("Dabits", "Seasons", "gratful") and odd fonts | Not copied | Errors in the reference |

## 13. VALIDATION: PASS/FAIL CHECKLIST

Method: load the local fonts, set the viewport to 1600 px wide at device scale 1, turn on reduced motion, and take a full-page screenshot of `/`. Crop the 1440 px page starting at (80, 80). Compare each section with its file in `design-reference/`.

**Geometry**
- [ ] Each section starts within 4 px of its y in section 1.
- [ ] Each box in section 4 is within 2 px in x, y, width and height.
- [ ] Page corner radius 32 px, ring 4 px, matte `#a7aab1` at 1600 px.
- [ ] No rounded corners except the page, circles, dots and the 6 px pill.
- [ ] Bento cards are 442 x 614 with 17 px gaps. Question cards are 446.7 x 400.7 with 10 px gaps.

**Type**
- [ ] With Segoe UI installed, unchanged words ("HERE", "Get Started") overlay the crop within 2 px.
- [ ] With Segoe UI absent, text renders in Selawik and the ₹ sign shows correctly.
- [ ] Headline line 1 is weight 400 and line 2 is weight 350.
- [ ] Every line break in section 4 is kept at 1440 px.

**Colour**
- [ ] Royal cards and band are exactly `#0039a4`, grey cards `#e0e0e0`, paper `#edf0f9`, black buttons `#000c13`.
- [ ] Sky at (1080, 60), (1080, 360), (1080, 600), (20, 840) and (20, 1000) is within 8 per channel of `#0741af`, `#2357bb`, `#688ed7`, `#b1c4ec` and `#e1e7f6`, with the shader unmounted and `.sky` active.
- [ ] No visible seam between the hero and the places row.

**Shader**
- [ ] With WebGL off, the hero looks the same as with reduced motion on.
- [ ] With the hero scrolled away, no animation frames run for the shader.
- [ ] The headline stays readable at every moment of a 60 s recording.

**Honesty**
- [ ] No MINDEASE name, logo or photograph anywhere in the build or the published repository.
- [ ] No testimonial, rating, star, client logo, user count or named customer.
- [ ] "Simulated" appears beside or directly above every test result.
- [ ] Kamala is labelled made up everywhere she appears.
- [ ] The places row caption is present.
- [ ] No text breaks the claims list in `docs/SECURITY.md`.
- [ ] The audit panel says "Entry 17 was changed. Original amount: ₹5,000."

**App screens**
- [ ] Every state in 7.1 to 7.6 can be reached and matches its text.
- [ ] The moving code is collected by two real phones (S6) and played back to the auditor (S9). The print page and a printed receipt scan too (S1 to S4).
- [ ] No still code appears before "Print receipt" is pressed.
- [ ] The flashing warning and "Pause" are visible beside every moving code at 1440 and 390 px.
- [ ] The section 4.12 lines are in place and break as listed.
- [ ] After an edit, `/books` shows no sign of it.
- [ ] Every finding shows how many receipts and phone copies cover it.
- [ ] Both kinds of QR code are pure black on pure white with 4 clear modules on each side.
- [ ] With the camera denied, an audit still completes from saved images.
- [ ] ATTACK asks for confirmation, wipes all entries, and leads to the rebuild.
- [ ] Contradicting receipts are refused and the books stay unchanged.

**Responsive and access**
- [ ] No sideways scrolling at 1440, 1024, 768, 390 and 320 px.
- [ ] Every control shows a visible focus ring and works by keyboard alone.
- [ ] Reduced motion stops all movement.
- [ ] Text on app routes is at least 13.33 px and passes 4.5:1.

## CURRENT STATE

The landing page and the paper-only app screens are built. Sections 7.1, 7.4, 7.5 and 7.6 and the lines in 4.12 are built. They were looked at in Chromium at 1440 and 390 px, but not compared line by line with this file. If a text differs, `docs/PROCESS_FLOW.md` decides.

## NEXT ACTIONS

1. Get the user's decision on `.sky-aa` as the default (section 8).
2. Check 7.1 and 7.4 to 7.6 at 1440 and 390 px once built.
3. Run scan tests S1 to S11 on real phones.
