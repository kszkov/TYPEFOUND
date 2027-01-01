# TYPEFOUND — The Typography Encyclopedia

**A Journal of Letterforms, Print & Typography · Vol. 01 — Issue No. 001**

TYPEFOUND is a static, interactive digital typography encyclopedia and vintage newspaper specimen archive crafted with **semantic HTML5, modern CSS, and vanilla JavaScript** — zero frameworks, zero build steps, and deployable directly to GitHub Pages (including repository subpaths).

---

## Features

- **Newspaper Front Page (Home):** Double-rule masthead, dynamic hero specimen switcher, archival copperplate engraving plates, editorial multi-column layout, featured specimens, classification index, historical highlights, and glossary previews.
- **Type Library:** Searchable, filterable catalogue of **36 real open-source typefaces** across six classifications (*Serif, Sans Serif, Slab Serif, Script, Display, Monospace*), with alphabetical and release-year sorting, a Random Typeface button, favorite toggling, and comparison selection.
- **Typeface Detail Plate:** Large specimen display, designer and foundry metadata, historical notes, weight previews, full uppercase/lowercase/numeral/punctuation sets, reading sample, and related typefaces.
- **Classifications:** Educational breakdown of all six major type families with definitions, characteristics, historical context, applications, and live specimens.
- **Type Laboratory:** Real-time interactive typesetting desk with font selector, weight, size, letter spacing, line height, alignment, italic/uppercase toggles, text decoration, ink/paper color pickers, specimen presets, randomize/reset actions, and **client-side PNG export** powered by HTML5 Canvas (zero external export library needed).
- **Font Comparison:** Side-by-side comparison for up to three typefaces sharing identical editable specimen copy.
- **History Timeline:** Twelve historically grounded milestones from early writing systems (c. 3200 BCE) through Bi Sheng, Gutenberg, Renaissance Romans, Baskerville, Bodoni, Slab Serifs, Bauhaus, Swiss Style, phototypesetting, digital fonts, and OpenType Variable Fonts.
- **Anatomy of Type:** Interactive SVG specimen diagram highlighting 14 components (*Baseline, Cap Height, X-Height, Ascender, Descender, Stem, Serif, Counter, Aperture, Bowl, Shoulder, Terminal, Crossbar, Ligature*).
- **Typography Glossary:** Searchable, category-filterable dictionary of **36 essential typography terms**.
- **Favorites Collection:** Persistent `localStorage` bookmarking with live count badges and empty state.
- **Global Accessibility & Utilities:** `/` global search modal, `Esc` to close, arrow-key navigation, Day Paper / Night Press theme toggle, mobile navigation drawer, and scroll-to-top button.

---

## Technology Stack

- **HTML5** (semantic landmarks, ARIA roles, accessible modals)
- **CSS3** (Custom Properties, Grid, Flexbox, `clamp()`, procedural SVG paper grain, dark theme, reduced-motion support)
- **Vanilla JavaScript (ES6+)** (classic script loading for seamless GitHub Pages subpath compatibility)
- **HTML5 Canvas API** (for clean client-side PNG specimen export)
- **Web Storage API (`localStorage`)** (with safe `try/catch` fallbacks)
- **Google Fonts** (live open-source font delivery)

---

## Project Structure

```text
TYPEFOUND/
├── index.html          # Semantic single-page multi-section structure
├── style.css           # Vintage newspaper design system & responsive rules
├── script.js           # Application state, rendering, shortcuts & PNG export
├── data/
│   ├── typefaces.js    # 36 documented open-source typefaces & 6 classifications
│   ├── glossary.js     # 36 typography terms & definitions
│   ├── history.js      # 12 historical typography milestones
│   └── anatomy.js      # 14 interactive SVG anatomy definitions
├── assets/
│   ├── images/         # Optimized archival engraving illustrations
│   └── icons/          # Reserved for optional favicon/icon assets
├── README.md
└── LICENSE
```

---

## How to Run Locally

Because TYPEFOUND uses classic `<script>` tags and relative paths with no build tools:

1. **Direct open:** Double-click `index.html` in any modern browser.
2. **Local server (recommended):**
   ```bash
   # Using Python 3
   python3 -m http.server 8000
   # Then open http://localhost:8000/
   ```

---

## Deploy to GitHub Pages

1. Create a new public GitHub repository (e.g., `typefound`).
2. Upload or push all files inside `TYPEFOUND/` to the root of the `main` branch.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, then click **Save**.
5. Your site will go live at `https://<your-username>.github.io/typefound/`. All internal asset and script paths are strictly relative, so subpath deployment works out of the box.

---

## Data, Font Sources & Known Limitations

- **Fonts:** All 36 specimen fonts are served via [Google Fonts](https://fonts.google.com/) under their respective open-source licenses (predominantly **SIL Open Font License 1.1**, and **Apache License 2.0** for Roboto Slab).
- **Publication Identity:** *Vol. 01 — Issue No. 001* and the newspaper masthead are fictional editorial framing for this digital archive, not claims about a historical print newspaper.
- **Historical Notes:** Release dates listed in the catalogue correspond to documented digital releases or verified specimen years. Where exact details differ across sources, approximate ranges (`c.`) or `Undocumented` labels are used.
- **Offline Font Export Note:** PNG export uses the browser's HTML5 Canvas API. If your device is offline or a remote Google Font fails to finish loading, the browser falls back gracefully to a local serif/sans/monospace system font.

---

## License

- **Application Code (`index.html`, `style.css`, `script.js`, `data/*.js`):** Distributed under the **MIT License** (see `LICENSE`).
- **Third-Party Typefaces:** Governed individually by their upstream open-source licenses (SIL OFL 1.1 or Apache 2.0) hosted on Google Fonts.
- **Archival Illustrations (`assets/images/*.jpg`):** Original illustrative engravings generated specifically for this TYPEFOUND publication.
