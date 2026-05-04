---
name: NAJDA
description: Maritime safety wearables, in the calm voice of an instrument that watches.
colors:
  open-ocean-navy: "#0a1628"
  bridge-console-navy: "#112240"
  sextant-steel: "#1e3a5f"
  abyssal-black: "#050d1a"
  rescue-beacon-amber: "#f5a25d"
  sunrise-amber: "#ffb874"
  foam-crest: "#f8faff"
  salt-mist: "#eef2f7"
  horizon-mist: "#c5d0e0"
  fog-light: "#8a9bb5"
  iridium-teal: "#00b4d8"
  shallow-reef: "#caf0f8"
  sos-red: "#ff3b3b"
  hi-vis-yellow: "#ffe14a"
  vital-green: "#06d6a0"
  warning-red: "#e63946"
typography:
  display:
    fontFamily: "Sora, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "clamp(3rem, 7.5vw, 6rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Sora, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 4.5vw, 3.5rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Sora, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3vw, 2.5rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "normal"
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.84rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.18em"
  mono:
    fontFamily: "JetBrains Mono, 'IBM Plex Mono', ui-monospace, Menlo, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0"
  brand:
    fontFamily: "'NAJDA Display', Sora, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.34em"
rounded:
  hairline: "2px"
  base: "4px"
  surface: "6px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  gutter: "clamp(1rem, 4vw, 2.5rem)"
components:
  button-primary:
    backgroundColor: "{colors.rescue-beacon-amber}"
    textColor: "{colors.open-ocean-navy}"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    padding: "0.95rem 1.6rem"
  button-primary-hover:
    backgroundColor: "{colors.sunrise-amber}"
    textColor: "{colors.open-ocean-navy}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.foam-crest}"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    padding: "0.95rem 1.6rem"
  button-outline-hover:
    textColor: "{colors.foam-crest}"
  button-sm:
    backgroundColor: "{colors.rescue-beacon-amber}"
    textColor: "{colors.open-ocean-navy}"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    padding: "0.7rem 1.2rem"
  card-product:
    backgroundColor: "{colors.bridge-console-navy}"
    textColor: "{colors.horizon-mist}"
    rounded: "{rounded.surface}"
    padding: "1.75rem"
  input:
    backgroundColor: "{colors.abyssal-black}"
    textColor: "{colors.foam-crest}"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    padding: "0.85rem 1rem"
  badge:
    backgroundColor: "{colors.abyssal-black}"
    textColor: "{colors.rescue-beacon-amber}"
    typography: "{typography.label}"
    rounded: "{rounded.hairline}"
    padding: "0.35rem 0.7rem"
  chip-use-case:
    backgroundColor: "transparent"
    textColor: "{colors.horizon-mist}"
    typography: "{typography.body}"
    rounded: "{rounded.hairline}"
    padding: "0.35rem 0.8rem"
  nav-cta:
    backgroundColor: "{colors.rescue-beacon-amber}"
    textColor: "{colors.open-ocean-navy}"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    padding: "0.65rem 1.35rem"
---

# Design System: NAJDA

## 1. Overview

**Creative North Star: "The Quiet Vigil"**

NAJDA looks like an instrument that watches without speaking. The aesthetic is the bridge of a working vessel at dusk: deep navy fields lit only by the reading light of a single warm filament. Every surface is calm; the one warm color in the palette belongs to the product itself, the rescue beacon, and is rationed accordingly. The system operates on the conviction that a safety brand should never raise the visitor's pulse.

The visual language is dark, but it is not a dark-mode product theme. The darkness is environmental, the world the wearer is in: the sea at night, the deck before sunrise, the cabin before a dive. Surfaces are flat with hairline 1px navy borders; depth comes from tonal layering of three navy tints (`open-ocean-navy`, `bridge-console-navy`, `abyssal-black`), not from drop shadows. Type is set in Sora for headlines and Inter for body, with JetBrains Mono reserved for telemetry, coordinates, and timestamps. Numbers are tabular; specs lead.

The system explicitly rejects four neighborhoods, all named in PRODUCT.md: the crypto/Web3 neon-on-black trap, the rugged outdoor-orange + chunky sans macho trap, the white-and-flat-blue medical sterile trap, and any Egypt-tourism cliche (pyramids, papyrus, hieroglyphic ornament). Cairo is in the engineering, not in costume.

**Key Characteristics:**
- Restrained color: tinted navy neutrals plus one warm accent rationed below ~10% of any surface.
- Flat by default: no drop shadows on resting elements, depth via three tonal navy steps and 1px hairlines.
- Specs over slogans: every claim wears its number, set in tabular Inter or JetBrains Mono.
- Calm motion: 120-400ms ease-out transitions only, no choreography, full `prefers-reduced-motion` support.
- Small radii (2-6px), thin borders, generous gutters (clamp(1rem, 4vw, 2.5rem)).

## 2. Colors: The Bridge-Watch Palette

A dark navy field with one warm beacon. The amber is the product on the wrist; everything else is the world it operates in.

### Primary

- **Rescue Beacon Amber** (`#f5a25d`, oklch(76% 0.105 56)): the single warm accent. Reserved for primary CTAs, focus rings, the bracelet halo, eyebrow underlines, and the in-product status amber. Never decorative. Never used for paragraph text.

### Secondary

- **Iridium Signal Teal** (`#00b4d8`): data-viz only. Map traces, signal strength bars, telemetry deltas. Removed from brand surfaces and not used as an accent on marketing pages. Pale variant `Shallow Reef` (`#caf0f8`) for subtle hover highlights inside data-viz contexts.

### Tertiary (state)

- **SOS Red** (`#ff3b3b`): emergency state in the product surface. Forbidden on marketing pages.
- **Hi-Vis Yellow** (`#ffe14a`): in-product warning. Forbidden on marketing pages.
- **Vital Green** (`#06d6a0`): success state in product surfaces (account saved, order placed).
- **Warning Red** (`#e63946`): form validation errors only.

### Neutral

- **Open Ocean Navy** (`#0a1628`): primary background, the world.
- **Bridge Console Navy** (`#112240`): card and panel surfaces, slightly lifted bands.
- **Sextant Steel** (`#1e3a5f`): hairlines, dividers, 1px borders (used at 40% alpha as `border` and 65% alpha as `border-strong`).
- **Abyssal Black** (`#050d1a`): inset surfaces, the ticker bar, input field backgrounds.
- **Foam Crest** (`#f8faff`): primary text on navy. Tinted toward the brand hue, never `#fff`.
- **Salt Mist** (`#eef2f7`): rare alternate canvas for inverted surfaces.
- **Horizon Mist** (`#c5d0e0`): default body copy on navy.
- **Fog Light** (`#8a9bb5`): metadata, eyebrow labels, axis labels, placeholder text.

### Named Rules

**The One Warm Voice Rule.** Amber appears on roughly one element per viewport, and never twice next to itself except in deliberate stat groups. If you can count three amber elements in one screen and one of them is decorative, remove it. The amber's authority comes from its rarity.

**The Marketing-Without-Sirens Rule.** SOS red, hi-vis yellow, and the in-product status colors do not appear on marketing pages. The brand surfaces are calm; the product surfaces alone get to be loud. A safety brand that markets in red looks panicked, not protective.

**The Tinted Neutral Rule.** No neutral is `#000` or `#fff`. Every navy and every white carries a chroma trace toward the brand hue (the white is `#f8faff`, drifting cool into the navy field). Pure black and pure white look digital; tinted neutrals look engineered.

## 3. Typography

**Display Font:** Sora (Google Fonts), with `system-ui, -apple-system, 'Segoe UI', sans-serif` as fallback.
**Body Font:** Inter (Google Fonts), with `system-ui, -apple-system, sans-serif` as fallback.
**Mono Font:** JetBrains Mono (Google Fonts), with `'IBM Plex Mono', ui-monospace, 'SF Mono', Menlo, monospace` as fallback.
**Brand Font:** NAJDA Display (self-hosted .otf), used **only** in the wordmark lockup. Never in body copy, never in headlines.

**Character.** Sora's geometric, slightly rounded sans gives the headline voice a quiet engineering posture (closer to Garmin Marine and Apple's accessibility marketing than to outdoor-adventure brands). Inter sits underneath as a workhorse body face with strong tabular numerals. JetBrains Mono carries telemetry: coordinates, timestamps, tracker IDs. The pairing reads as "instrument-grade, not industrial."

### Hierarchy

- **Display** (Sora 700, `clamp(3rem, 7.5vw, 6rem)`, line-height 1.05, letter-spacing -0.02em): hero headlines on `/` and `/about`. One per page, never on product surfaces.
- **Headline** (Sora 700, `clamp(2.25rem, 4.5vw, 3.5rem)`, line-height 1.05): section headers (`<h1>`).
- **Title** (Sora 700, `clamp(1.75rem, 3vw, 2.5rem)`, line-height 1.1): subsection headers (`<h2>`).
- **Subtitle** (Sora 600, `clamp(1.25rem, 1.8vw, 1.5rem)`, letter-spacing -0.01em): card titles, feature headers (`<h3>`).
- **Body** (Inter 400, 1rem, line-height 1.65): paragraph copy. Cap line length at 60-65ch (the FAQ answer block uses 60ch).
- **Body Large** (Inter 400, 1.125rem, line-height 1.6): hero subheads, lead paragraphs.
- **Label / Eyebrow** (Inter 600, 0.84rem, letter-spacing 0.18em, UPPERCASE): metadata above headlines, paired with a 1.5rem amber rule via `::before`. The eyebrow rule replaces decoration in restrained sections.
- **Form Label** (Inter 600, 0.72rem, letter-spacing 0.14em, UPPERCASE): input labels.
- **Mono Telemetry** (JetBrains Mono 500, 0.875rem): coordinates, timestamps, the live ticker, currency codes.
- **Tabular Numerics** (`.tabular` helper, `font-variant-numeric: tabular-nums lining-nums`): all prices, all spec numbers, all data fields. Numbers must align vertically across rows.

### Named Rules

**The Brand-Font-In-Lockup-Only Rule.** `'NAJDA Display'` exists for one job: the wordmark. It never sets a paragraph, a headline, a button, or a form label. Anything else is Sora or Inter.

**The Spec-Number Rule.** Any number that represents a product fact (50m IP68, 6s uplink, 72h battery, $150) is set in Inter or JetBrains Mono with tabular numerals enabled. Decimal-aligned numbers across rows reinforce the "engineered, not marketed" claim from PRODUCT.md.

**The Eyebrow Discipline Rule.** Eyebrow labels are paired with a 1.5rem × 1px amber rule. The rule is the only ornament; no chevrons, no all-caps shadow, no decorative bullets. Letter-spacing 0.18em.

## 4. Elevation

NAJDA is flat by default. Surfaces do not float. Depth is conveyed entirely by tonal layering of three navy tints (open-ocean → bridge-console → abyssal-black, ~10% lightness apart in OKLCH) and by 1px hairline borders at varying alpha. There is no general drop-shadow vocabulary; cards, features, hero panels, and product surfaces all sit at z-index 0 with no shadow.

The one exception is the **floating-menu shadow** used by overlay surfaces that intentionally hover above page content: the currency dropdown and the cart drawer. These use a single ambient shadow `0 16px 48px rgba(0,0,0,0.5)` against the navy field, and only in this context.

A second non-shadow elevation cue is the **amber halo** at `0 0 60px rgba(245,162,93,0.06)` (defined as `--glow`). This is reserved for the bracelet hero stage on `/`, where it reads as the warm reading light around the device. It does not appear on cards, buttons, or icons.

### Shadow Vocabulary

- **Floating menu** (`box-shadow: 0 16px 48px rgba(0, 0, 0, 0.5)`): currency dropdown, cart drawer overlay, and any other surface that intentionally hovers above page flow.
- **Amber halo** (`box-shadow: 0 0 60px rgba(245, 162, 93, 0.06)`): the bracelet hero stage only. Disabled when `prefers-reduced-motion`.
- **Focus ring** (`box-shadow: 0 0 0 3px rgba(245, 162, 93, 0.10)`): input focus state. Replaces the browser's default outline.

### Named Rules

**The Flat-By-Default Rule.** Cards, panels, hero blocks, and product surfaces use 1px hairline borders against tonal-stepped navy backgrounds, never drop shadows. If a designer reaches for `box-shadow` to lift a card, the card needs a different background tone or a stronger border instead.

**The Beacon-Halo Rule.** The amber `--glow` exists for one element: the bracelet 3D stage. Re-using it on cards, buttons, or icons turns the rescue beacon into decoration and breaks `The One Warm Voice Rule`.

## 5. Components

Every component sits inside the same calm system: hairline borders, small radii, restrained transitions in 120-240ms ease-out, and a single warm accent that earns its place.

### Buttons
- **Shape:** small radius, 4px (`{rounded.base}`). Buttons are sharp-edged for an instrument feel; never pill-shaped, never radius >= 8px.
- **Primary** (`.btn-primary`): rescue-beacon amber background, open-ocean-navy text, 1px solid amber border, 0.95rem 1.6rem padding, Inter 600 at 0.92rem, letter-spacing 0.01em, 0.5rem icon gap. Used for the single conversion CTA on a page (preorder, sign in, place order).
- **Primary Hover:** background steps to sunrise-amber `#ffb874`, border matches. Active: `transform: scale(0.99)`. Transition 120ms ease-in-out.
- **Outline** (`.btn-outline`): transparent background, foam-crest text, 1px solid `border-strong` (sextant-steel at 65% alpha). Same padding as primary. Hover: border and text both step to foam-crest. Used as the secondary CTA next to a primary.
- **Small** (`.btn-sm`, .`btn-teal` variant): 0.7rem 1.2rem padding, 0.84rem font-size, 4px radius. Used inside product cards for "Buy" and "Add" affordances.
- **Ghost** (`.btn-ghost`): transparent background, 1px `border-strong`, horizon-mist text. Hover: border and text step to amber or foam-crest depending on context.

### Product Card
- **Corner Style:** 6px radius (`{rounded.surface}`).
- **Background:** `var(--card-bg)` = `rgba(17, 34, 64, 0.6)` (bridge-console-navy at 60% alpha over the open-ocean-navy field).
- **Border:** 1px solid `border` (sextant-steel at 40% alpha). Hover steps to `border-strong` (65% alpha).
- **Internal Padding:** 1.75rem.
- **Hover behavior:** `transform: translateY(-4px)` and an amber underline reveals via `::after { height: 2px; background: var(--amber); transform: scaleX(0); transform-origin: left }` animating to `scaleX(1)` over 240ms ease-out. The bottom-edge underline is allowed because it is a full-width hover affordance, not a left-stripe accent.
- **Image area:** 16/9 aspect ratio, `bridge-console-navy` background, 1px bottom border at `border` alpha.

### Feature Card
- Same card recipe as Product Card: 6px radius, `card-bg` background, 1px `border`, 2rem 1.75rem padding, identical underline hover. The icon is 44×44 with a 1px `border-amber` (rescue-beacon-amber at 30% alpha) at 4px radius, and the icon glyph itself is amber.

### Inputs / Fields
- **Background:** abyssal-black (`#050d1a`), not the page navy. The deeper inset reads as a recessed control surface.
- **Border:** 1px solid `border-strong` at rest.
- **Radius:** 4px.
- **Padding:** 0.85rem 1rem.
- **Type:** Inter 400 at 0.95rem, foam-crest text, fog-light placeholder at 65% opacity.
- **Focus:** border steps to rescue-beacon-amber, plus an amber focus ring `0 0 0 3px rgba(245, 162, 93, 0.10)`. The default browser outline is removed only because the focus ring replaces it; never remove the outline without the ring.
- **Error:** border swaps to warning-red (`#e63946`), `.field-error` message in 0.78rem warning-red appears below.
- **Labels** above fields: Inter 600, 0.72rem, UPPERCASE, letter-spacing 0.14em, fog-light color. Required asterisk renders in amber.

### Navigation
- **Bar:** 72px tall (104px including ticker slot above it), `rgba(10, 22, 40, 0.85)` background with `backdrop-filter: blur(20px)`, 1px bottom hairline. The nav is the one place glassmorphism is allowed and the only `backdrop-filter` blur in the system, since the visitor's scroll-position context (the navy field below) genuinely informs the bar.
- **Logo:** stacked symbol (40px tall) above the wordmark, NAJDA Display 14px 700, letter-spacing 0.34em UPPERCASE, foam-crest.
- **Links:** Inter 500 at 14px, horizon-mist at rest, foam-crest on hover. Hover reveals a 1px amber underline that animates from 0 to 100% width over 240ms ease-out.
- **Nav CTA:** rescue-beacon amber pill, 0.65rem 1.35rem padding, 4px radius, Inter 600 at 13px.
- **Mobile:** hamburger toggles `.mobile-menu` slide-down, full-width navy panel with 2rem padding.

### Product Badge
- **Style:** abyssal-black background, rescue-beacon-amber text, 1px `border-amber` (amber at 30% alpha), 2px radius (`{rounded.hairline}`).
- **Type:** Inter 600 at 0.7rem, UPPERCASE, letter-spacing 0.14em.
- **Padding:** 0.35rem 0.7rem. Position: absolute top-left of the product image, 1rem inset.
- **Use:** "PREORDER," "SHIPPING JULY 2026," "FROM $150." Never used decoratively; one badge per card.

### Use-Case Tag (Chip)
- **Style:** transparent background, 1px `border-strong`, 2px radius, 0.35rem 0.8rem padding.
- **Type:** Inter 500 at 0.74rem, letter-spacing 0.02em, horizon-mist text.
- Static (non-interactive). Used to enumerate diving / snorkeling / boating contexts on product cards.

### Cart Icon
- 36×36 square, transparent background, 1px `border-strong`, 4px radius, horizon-mist icon. Hover: amber border and amber icon. Badge: 18px circle, rescue-beacon-amber on navy text, Inter 700 at 0.68rem, top-right offset -7px.

### Toast
- **Position:** fixed bottom-right (2rem inset). Max-width 380px.
- **Background:** bridge-console-navy.
- **Type:** Inter 400 at 0.9rem, foam-crest.
- **Radius:** 4px.
- **Variant cue:** the full-edge 1px border carries the variant color (amber default, vital-green success, warning-red error), paired with an 8px circular status dot positioned 1rem from the left edge via `::before`. This pattern, full hairline plus leading dot, is the canonical NAJDA approach for any callout that needs a state cue (toasts, errors, banners). Never use a colored side stripe.

### Currency Dropdown (Floating Menu)
- **Trigger:** transparent button with 1px `border-strong`, 4px radius, Inter 600 at 0.78rem. Currency code in foam-crest, `.cur-flag` country code in fog-light JetBrains Mono.
- **Panel:** 200px wide, bridge-console-navy background, 1px `border-strong`, 4px radius, ambient shadow `0 16px 48px rgba(0,0,0,0.5)`. Slide-down enter animation in 120ms ease-out. The shadow is allowed here per the **Floating-Menu** elevation rule.

## 6. Do's and Don'ts

### Do:

- **Do** ration the amber. One primary CTA, one focus ring, one badge, one halo on the bracelet hero. Counted in elements per viewport, amber sits at or under 10% of the surface.
- **Do** use 1px hairline borders against tonal-stepped navy backgrounds for all cards and panels. Three navy steps (open-ocean → bridge-console → abyssal-black) carry the depth a shadow would.
- **Do** set every product fact in tabular numerals (`.tabular` helper or `font-variant-numeric: tabular-nums lining-nums`). Numbers in NAJDA are evidence; misaligned digits read as marketing.
- **Do** pair eyebrow labels with the 1.5rem × 1px amber rule (`::before`). The rule is the only decoration the system gives an eyebrow.
- **Do** keep radii at 2-6px. Buttons 4px, badges 2px, cards 6px. The instrument feel breaks at 8px and above.
- **Do** support `prefers-reduced-motion`. The auto-rotate on the bracelet WebGL stage, the amber halo breathe, and any ambient float all disable when the user has reduced-motion set; this is non-negotiable per PRODUCT.md.
- **Do** keep transitions short (120-400ms) and ease-out. Use `var(--ease-out)` (`cubic-bezier(0.16, 1, 0.3, 1)`) for default; `var(--ease-in-out)` for color/border state.
- **Do** keep body line length at 60-65ch (the FAQ answer block at `max-width: 60ch` is the model).

### Don't:

- **Don't** use gradient text (`background-clip: text` over a gradient background). The brand never uses it. Per PRODUCT.md: "no gradient text" is an explicit anti-reference of the crypto/Web3 aesthetic.
- **Don't** use neon glow, electric cyan accents, or dark-with-electric-purple-gradients. These belong to the crypto/Web3 trap PRODUCT.md rejects.
- **Don't** reach for glassmorphism on cards. The only `backdrop-filter` blur in the system is the nav bar; everywhere else, blur as decoration is forbidden.
- **Don't** use rugged-orange + chunky display fonts, mountain silhouettes, or adventure stock photography. The user is a calm tourist or diver, not a bearded mountaineer (PRODUCT.md anti-reference: outdoor-gear-macho).
- **Don't** use a flat clinical white-blue palette, ICU-style icon strips, or hospital iconography. NAJDA is not a medical device (PRODUCT.md anti-reference: medical-device-sterile).
- **Don't** use pyramids, papyrus textures, hieroglyphic accents, or pharaonic ornament. Cairo is in the engineering, not in costume (PRODUCT.md anti-reference: Egypt-tourism-cliche).
- **Don't** use `border-left` or `border-right` greater than 1px as a colored accent on cards, list items, callouts, or alerts. The canonical NAJDA pattern for state cues is a full-edge 1px border in the variant color plus a leading 8px status dot or icon (see `.toast`).
- **Don't** use `#000` or `#fff`. Use `open-ocean-navy` (`#0a1628`) or `abyssal-black` (`#050d1a`) for darks; use `foam-crest` (`#f8faff`) or `salt-mist` (`#eef2f7`) for lights.
- **Don't** use SOS red, hi-vis yellow, or vital green on marketing pages. They belong to the in-product status surface only. A safety brand that markets in red looks panicked, not protective.
- **Don't** use the amber `--glow` halo on cards, buttons, or icons. It belongs to the bracelet hero stage exclusively; spreading it dilutes the rescue-beacon meaning.
- **Don't** use radii >= 8px or pill-shaped buttons. The instrument feel breaks.
- **Don't** use `'NAJDA Display'` outside the logo lockup. Headlines are Sora; body is Inter; nothing else uses the brand face.
- **Don't** add scrolljacking, animated counters, blinking elements, or "ENROLL NOW"-style pressure. PRODUCT.md's "Calm under pressure" principle reads as a hard prohibition on aggressive marketing motion.
- **Don't** lift cards with drop shadows. If a card needs more presence, step the background tone or strengthen the border alpha. The Flat-By-Default Rule is the depth language.
