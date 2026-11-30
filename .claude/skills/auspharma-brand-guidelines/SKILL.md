---
name: auspharma-brand-guidelines
description: Use for anything carrying the AUSPHARMA brand on the website: logo and name usage, brand colours, therapy-area colours, typography (Inter), imagery, tone of voice, OG images and favicons. Source of truth is the approved website mockups and the Rx therapy colour guide in docs/design/. For AUSPHARMA, use this skill, not example-skills:brand-guidelines (that one is Anthropic's brand).
---

# AUSPHARMA Brand Guidelines

**Sources (in `docs/design/`):**
- `mockup-home.jpg`, `mockup-category.jpg`, `mockup-product.jpg`: approved website
  designs, extracted from `website-designs.pptx`.
- `therapy-colour-guide.docx`: Rx range therapy colours (Pantone is master).
- Fonts: `assets/fonts/Inter-Variable.ttf` and `Inter-Italic-Variable.ttf` (SIL OFL 1.1, `OFL.txt`).

Colour values below were sampled from the mockups, then adjusted only where needed
to pass WCAG AA. Check any new pair with:

```bash
node .claude/skills/auspharma-brand-guidelines/contrast.mjs "<text hex>" "<background hex>"
```

## 1. Name

| Use | Form |
|---|---|
| Brand in all copy, headings, metadata and the wordmark | **AUSPHARMA** (always all caps, one word) |
| Legal entity (footer, product pages, "Marketed by", CoA, legal pages) | **Auspharma Private Limited** |
| Domain | auspharma.in (canonical host: confirm `www.auspharma.in` vs apex) |

Decided by AUSPHARMA (Nov 2026): use **AUSPHARMA** everywhere in copy; the mockups' "AUS Pharma" is retired.
Never write "AUS Pharma", "Aus Pharma", "AusPharma", "Auspharma" (except in the legal name) or "AUS-Pharma" in UI copy.

Strapline (from mockups): **"Quality generics you can verify"**.

## 1a. Business model: say it accurately

AUSPHARMA **markets** medicines that are **manufactured by WHO-GMP certified
manufacturing partners**. It does not run its own plant. Every claim must match that:

| Write | Never write |
|---|---|
| "Made by WHO-GMP certified manufacturing partners" | "Made at our WHO GMP plant" (mockup wording, must change) |
| "Manufactured by: {partner name, address}. Marketed by: Auspharma Private Limited" | "Manufactured by AUSPHARMA" |
| "Each partner's WHO-GMP certificate is available to view" | "WHO-GMP certified company" (AUSPHARMA itself is not the certified site) |

- Show the **specific manufacturer** and its **WHO-GMP certificate** (PDF, issuing
  authority, validity date) on each product page, from the admin database.
- A certificate past its validity date must not be presented as current. Flag it in
  the admin and hide the "certified" label until it's renewed.
- Inspiration reference: `docs/design/reference/eurocross-notes.md`.

## 2. Logo

- **Official logo: the bold italic "AUSPHARMA" wordmark** (supplied `docs/design/auspharma-logo.pdf`,
  vector). Web copy: `public/brand/auspharma-logo.svg`; component `components/brand/Logo.tsx`
  (inline SVG, `currentColor`: white on dark teal header/footer, ink on light backgrounds).
- Favicon `app/icon.svg`: the wordmark's own "A" (cropped from the same path, not redrawn), white on a
  `brand-600` rounded square. Legible at 16 px.
- Rules: keep clear space of at least the cap height on every side. Minimum width 96 px on screen.
  Never stretch, outline, add effects, re-type it in another font, or recolour it outside ink, white or
  brand teal. Don't place it on a busy photo.

## 2a. Division: +aquris

- **+aquris** is a division of AUSPHARMA, and **all AUSPHARMA products belong to it** (confirmed Nov
  2026), including `AUS…`/`ACE…` item codes, not only "AQURIS …" names. Logo: `docs/design/aquris-logo.pdf` → `public/brand/aquris-logo.svg`, component
  `components/brand/AqurisLogo.tsx` (`currentColor`). The **"+a" mark on the cartons** comes from it.
- Products carry `division = "aquris"`; their QR page shows the +aquris logo with
  "A division of AUSPHARMA", and catalogue cards show the small logo.
- Always pair it with the AUSPHARMA master brand; never use +aquris alone as the company name.
  Spell it in lowercase with the plus: "+aquris".

## 3. Brand colours (website)

| Token | Hex | Use |
|---|---|---|
| `brand-900` | `#06403C` | Footer |
| `brand-800` | `#08524C` | Header and nav bar, dark side cards ("Quality you can verify"), "Seek medical help" panel |
| `brand-700` | `#076B63` | **Teal text on mint** (small text), pressed states |
| `brand-600` | `#087F75` | Primary teal: section headings, links, selected category, step dots, badges, primary buttons |
| `brand-100` | `#DFF6EF` | Mint: Verify card, info boxes, chips, Rx notice |
| `brand-50`  | `#F3F8F6` | Alternate section background |
| `cta`       | `#FFB84D` | Amber call-to-action ("Search Now", "Verify Your Medicine"). Text on it: `brand-800` or `ink` |
| `verify-600`| `#0877AD` | CoA / batch-verification blue: "View Certificate" button |
| `verify-50` | `#E1F3FF` | "Verify the quality" banner background |
| `hero-from` / `hero-to` | `#144764` → `#12677D` | Home hero gradient (navy to teal), white text |
| `ink`       | `#173330` | Headings, product titles, body emphasis |
| `ink-soft`  | `#586D6B` | Body and secondary text (mockup `#617775` darkened to pass AA on `brand-50`) |
| `line`      | `#DFE5EA` | Card borders and dividers (decorative only, not for meaningful UI) |

Contrast-checked pairs (all ≥ 4.5:1): white on `brand-600/800/900`, hero gradient and
`verify-600`; `ink`/`brand-800` on `cta`; `brand-700` and `ink-soft` on `brand-100`;
`ink-soft` on `brand-50` and white.
**Do not** put `brand-600` small text on `brand-100` (4.31:1); use `brand-700`.

Proportion: mostly white/`brand-50` surfaces, teal for structure, **amber only for
the single most important action** on a screen, verify-blue only for CoA/batch features.

## 4. Therapy-area colours

From the Rx therapy colour guide. On the website they mark **category identity only**:
category icons, a thin label pill, the pack-panel illustration. They never replace
the brand teal for buttons, links or headings. Same therapy, same colour, everywhere.

| Therapy | Panel (pack) | Web text-safe variant (white text) | Tint | Status |
|---|---|---|---|---|
| Cardiology | `#C8102E` | same | `#FABBCB` | Decided |
| Diabetes | `#0077B6` | same | `#99D6EA` | Decided |
| Anti-infectives | `#44883E` | **`#3D7A37`** (pack green fails AA with white text) | `#ADDC91` | Proposed |
| Pain, fever & inflammation | `#B94700` | same | `#FDBE87` | Proposed |
| Respiratory & anti-allergy | `#007F75` | same | `#7CE0D3` | Proposed |
| Gastro | `#8B008B` (dark magenta, exact code from AUSPHARMA, 30 Nov 2026; was 226 C `#D0006F`) | same | `#F1A7DC` | Proposed |
| CNS / Neuro | `#6A2C91` | same | `#C5B4E3` | Proposed |
| Dermatology | `#1D252D` (Pantone 433 C, charcoal) | same | `#E5BEAE` (Pantone 7520 C, skin beige) | Proposed |
| Bone health | `#00205B` (Pantone 281 C, from the Bone Plus packs) | same | `#C3D7EE` | Website only, not in the colour guide |

- Text on tints: always `ink` (all ≥ 7:1).
- Hex values are screen conversions; **Pantone is the master** for print. Don't
  "correct" pack photos to these hexes.
- `TODO(brand):` five therapies are "Proposed". Store them in one config
  (`lib/therapies.ts`) so approval changes are a one-line edit.
- Mockup navigation categories ("Cardiovascular & Chronic Disease", "Pain Relief &
  Anti-Inflammatory", "Anti-Infectives & Antibiotics", "Gastrointestinal Medicines",
  "Respiratory & Allergy Medicines") don't map 1:1 to the colour guide (Diabetes and
  CNS have no nav item yet). `TODO(brand):` confirm the final category list.

Print specification for packs: `docs/design/therapy-colour-guide-cyber-oak.docx` (ITC Cyber Oak
board, 29 Oct 2026): mono cartons UV with double-hit white underlay, outer cartons conventional
(no white, so panels print darker; tints are knocked out). Eight colours is the limit that stays
distinct on brown board.

### 4a. Pack artwork and mock-ups (rules from AUSPHARMA)

- **Brand name a little smaller than the generic name.** The generic name is the largest text on the
  front; the "+aquris™ Brand" line sits just below it at about 21:24 of the generic size (the
  manufacturers' spec boxes use generic 24 pt, brand 21 pt). Apply this to every carton, foil and
  mock-up we make or review. (AUSPHARMA, 28 Nov 2026)
- Strength box shows the active ingredients only (no preservatives), with lowercase units ("40 mg + 25 mg").
- Use "™ – Trademark under Registration", not ®, unless the registration is confirmed. Registration
  status: `docs/design/trademark-status.md` (from the IP India word-mark report). "AQURIS" on its own is
  not yet registered, so the division mark stays "+aquris™".
- **Website mock-ups** (AUSPHARMA, 28 Nov 2026):
  - Take the look from the pack shots already live on auspharma.in: kraft board, full-height therapy
    panel on the right with the white WHO-GMP seal at the top and the "+a" in the tint colour at the
    bottom corner (kept on the panel), Rx box, generic name, brand line, strength | pack box bottom left,
    brand set vertically on the side and across the top flap.
  - Take the wording from the product's previous artwork. Put ® right after the last word of the registered mark
    (e.g. "aquris Omzole D®", "aquris Hytremom®", "aquris Azithcin 250®"); no mark where the artwork has none.
  - Write "aquris" in lowercase and the product name in sentence case ("aquris Azithcin 250",
    "aquris Omzole D"), never in capitals (AUSPHARMA, 28 Nov 2026). The word marks are registered as
    "AQURIS OMZOLE" etc., and a change of case keeps the same mark, but the ® must sit on the full
    registered mark, never straight after "aquris" (AQURIS alone is not yet registered).
  - **Outer cartons never carry the colour patch** (AUSPHARMA, 28 Nov 2026): kraft only, black WHO-GMP
    seal, "+a" in the full therapy colour on the board, as on the live ACEELO outer. Today: ACEELO,
    ACEELO PS, ACEELO MR, ACEELO SP, Omzole D (`panel.outer` in the spec).
  - **Mono cartons, tube cartons and syrup stickers keep the patch** (white seal and "+a" tint on it).
    Today: Azithcin (mono), Hytremom (tube carton), Parasyp 250 (bottle sticker), plus the live monos.
  - Generator: `scripts/make-mockup.py <spec.json> <outdir>`; specs in `scripts/mockup-specs/`.

## 5. Typography

**Inter only** (variable font, supplied). Load with `next/font/local`:

```ts
import localFont from "next/font/local";
export const inter = localFont({
  src: [
    { path: "../assets/fonts/Inter-Variable.ttf", style: "normal" },
    { path: "../assets/fonts/Inter-Italic-Variable.ttf", style: "italic" },
  ],
  variable: "--font-inter",
  display: "swap",
});
```

| Role | Style (from mockups) |
|---|---|
| Hero H1 | 48–56px, weight 500–600, white, tight leading |
| Section H2 ("From Plant To Pack") | 28–32px, weight 500, `brand-600` |
| Card / product title | 18–20px, weight 600, `ink` |
| Eyebrow ("AUSPHARMA · QUALITY GENERICS", "STEP 1") | 12–13px, weight 600–700, uppercase, letter-spacing ~0.06em |
| Body | 15–16px, weight 400, `ink-soft`, line-height 1.6 |
| Field label ("COMPOSITION", "PACK SIZE") | 11–12px, weight 600, uppercase, `ink-soft` |

Mockup H2s use Title Case ("Browse By Category"). `TODO(brand):` confirm; the design
system's default is sentence case.

## 6. Signature UI patterns (from the mockups)

- **Verify card:** mint card with item + batch selectors and an amber button. It is
  the brand's core promise; keep it prominent on home and product pages.
- **Plant-to-pack steps:** dot-and-line timeline, 4 steps.
- **Category browser:** left list of therapy pills, right panel of product cards.
- **Product card:** pack image on a light tile, pack size + `OTC`/`RX` outline badge,
  title, composition, "View Details >".
- **Verify the quality banner** (product page): `verify-50` background, ribbon-seal
  illustration, `verify-600` "View Certificate" button.
- **Quality side card:** `brand-800` card with tick list + amber button.
- Rounded corners ~12px on cards, ~8px on inputs and buttons; soft shadows; generous whitespace.

## 7. Imagery

- Pack renders: front-facing strip or carton on a light tile, consistent angle and
  lighting across products. Use real approved pack artwork; never mock up a pack
  for a product that doesn't exist.
- Photography (when used): the WHO GMP plant, QC lab and real staff (with consent),
  bright and clean. No stock images of pills spilling, syringes or distressed patients.
- Icons: thin-stroke line icons (lucide), `brand-600`.

## 7a. Brand-level conflicts with compliance (resolve before build)

The mockups include elements `pharma-content-compliance` flags. Don't build them
as drawn until AUSPHARMA's regulatory team decides:

- **Public "Uses", "How to take", "Side effects", "Safety advice", "Starts in / Lasts"
  on Rx (Schedule H) products.** Public promotion risk. Show the approved package
  insert instead; the QR page shows label data + insert.
- **"Generally safe" chip.** Uses "safe"; rephrase (e.g. "Use caution").
- **"Delivery Address" + "Login" in the header, "Search Medicines".** Implies an
  online pharmacy. Drop delivery/login unless AUSPHARMA really sells online (which
  has its own licensing). Keep search as "Search products".
- **"Heart protection", "Cardiovascular risk" use chips.** Therapeutic claims.

## 8. Voice

- Plain, calm, factual, in Indian English spelling (colour, organisation, licence).
- Promise **verifiability**, not superiority: "Check the test report for your batch",
  not "India's best generics".
- Short sentences. Explain technical terms once (e.g. "Certificate of Analysis (CoA)").
- All copy also passes `pharma-content-compliance` §3.
