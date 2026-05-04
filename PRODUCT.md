# Product

## Register

brand

## Users

NAJDA's primary audience is **recreational individuals at sea**: divers, snorkelers, open-water swimmers, and small-boat owners shopping for themselves or their families. Most are MENA-region first (Egypt, Gulf, Mediterranean tourist economies). Some are global English-speaking divers and offshore travelers. They land on the site after seeing the product mentioned by another diver, on social media, or in press coverage. They are not safety-equipment specialists; they want to understand quickly what NAJDA does and why it is worth $150 plus a small monthly fee.

Secondary audiences (in priority order):

1. Press, investors, and partner organizations who use the site as credibility evidence.
2. Commercial fleet operators (fishing crews, dive-tour operators) who may evaluate NAJDA for crew use after the consumer launch.

The home page must speak to the recreational individual first. Everything else flows from that.

## Product Purpose

NAJDA designs intelligent wearables for maritime safety. The flagship product, the NAJDA Smart Bracelet, broadcasts location, vital signs, and one-touch SOS over the Iridium satellite network every six seconds, anywhere on Earth. A Smart Life Jacket is in development.

Engineered in Cairo, tested in the Red Sea. The company exists to change a specific news cycle: the divers, snorkelers, and small-boat crews who go missing every season because rescue services receive position-only beacons hours too late. NAJDA's bet is that broadcasting vitals plus location continuously turns "we found a body" into "we reached them in time."

For the website specifically, success six months after public launch (July 2026) is **preorder revenue**. Visitors land, understand what NAJDA is in five seconds, and convert to a $150 preorder. Brand authority and press coverage are downstream of getting that conversion right.

A secondary product surface (account, checkout, admin) lives behind login. PRODUCT.md treats brand as the primary register; product-surface decisions defer to functional clarity over visual expression.

## Brand Personality

**Calm. Technical. Protective.**

The brand sits in the caregiver-meets-engineering archetype: quiet authority, not alarm-bell marketing. Specs are visible because the product is real. Voice is direct, factual, and a little understated, closer to Apple's accessibility marketing or Garmin Marine than to outdoor-adventure brands.

Emotional goals, in order:

1. **Trust.** The visitor must believe this is engineered, certified, and ship-ready.
2. **Calm.** Safety products that look stressful out-stress the visitor. We want the opposite.
3. **Devotion.** The brand cares about the wearer the same way the wearer's family does.

## Anti-references

NAJDA must explicitly NOT look like any of these.

- **Crypto / Web3 tech aesthetic.** No gradient text, no neon glow, no glassmorphism-as-decoration, no dark-with-electric-accents. We are not a 2-week DAO project.
- **Outdoor-gear-macho.** No adventure stock photography, no rugged-orange + chunky sans, no mountain-silhouette hero treatment. Our users are calm tourists and divers, not bearded mountaineers.
- **Medical-device-sterile.** No white-background, flat-blue, clinical-icon hospital aesthetic. We do not look like an ICU monitor.
- **Egypt-tourism-cliche.** No pyramids, no pharaohs, no papyrus textures, no hieroglyphic accents. Our Cairo origin is in the engineering, not in costume. The Red Sea is referenced as a testing ground, not as a tourist postcard.

## Design Principles

1. **Specs over slogans.** Visible numbers (50m IP68, sub-3m GPS, 6-second uplink, 72-hour battery) reassure the visitor faster than any tagline. When in doubt, show the spec.
2. **Calm under pressure.** This is a safety brand. Aggressive scrolljacking, animated counters, blinking alerts, and "ENROLL NOW" pressure all undermine the product's promise. Confidence is a whisper, not a shout.
3. **One product, championed.** The bracelet is the hero. The life jacket is "after." Treat secondary products as roadmap context, not equal sibling. Champion the bracelet so well that visitors do not scroll asking "what is this?"
4. **The data is the proof.** Every claim should be backed by something visible: a number, a certification, a verifiable fact. Vague trust language ("trusted by mariners worldwide") undercuts a product whose entire identity is "we count seconds."
5. **Cairo-engineered, not Cairo-decorated.** Reference the engineering origin matter-of-factly (Cairo, Red Sea, July 2026). Do not turn the geographic story into the visual identity. The site should read as serious engineering that happens to come from MENA, not as MENA-themed engineering.

## Accessibility & Inclusion

Target: **WCAG 2.1 AA** for all public-facing pages (`/`, `/products`, `/products/*`, `/about`, `/contact`, `/auth`, `/checkout`).

Specifically:

- 4.5:1 text contrast minimum, 3:1 for large text.
- Full keyboard navigability with visible focus rings.
- `prefers-reduced-motion` support. The site already disables WebGL auto-rotate, halo breathe, and float animations when set.
- Form fields paired with explicit `<label>` and `aria-describedby` for errors.
- Alt text on every meaningful image; decorative SVGs marked `aria-hidden`.

Not required yet but should not be precluded:

- WCAG AAA contrast. Some surfaces already pass it. Do not actively design against it.
- Right-to-left layout support. An Arabic translation pass is plausible post-launch.

Reduced-motion is non-negotiable. The audience includes elderly divers and motion-sensitive users; the brand's "calm" promise extends to motion behavior.
