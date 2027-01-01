/**
 * TYPEFOUND — Interactive Anatomy of Type
 * 14 anatomical components mapped to the interactive SVG specimen diagram.
 */
window.TYPEFOUND_DATA = window.TYPEFOUND_DATA || {};

window.TYPEFOUND_DATA.ANATOMY = [
  {
    id: 'baseline',
    name: 'Baseline',
    category: 'Vertical Metric',
    definition: 'The imaginary horizontal line upon which most capital and lowercase letters rest. It serves as the primary visual anchor across a line of printed text.',
    highlightType: 'line',
    y: 230
  },
  {
    id: 'cap-height',
    name: 'Cap Height',
    category: 'Vertical Metric',
    definition: 'The height measured from the baseline to the top edge of flat uppercase letters such as H, E, or M. Slightly lower than ascender height in many Old Style serifs.',
    highlightType: 'line',
    y: 80
  },
  {
    id: 'x-height',
    name: 'X-Height',
    category: 'Vertical Metric',
    definition: 'The distance from the baseline to the top of the lowercase main body (measured on lowercase x). A generous x-height improves readability at small sizes.',
    highlightType: 'line',
    y: 138
  },
  {
    id: 'ascender',
    name: 'Ascender',
    category: 'Vertical Metric',
    definition: 'The upward stroke of a lowercase letter (b, d, f, h, k, l, t) extending above the x-height line toward the ascender line.',
    highlightType: 'rect',
    rect: { x: 185, y: 60, width: 34, height: 78 }
  },
  {
    id: 'descender',
    name: 'Descender',
    category: 'Vertical Metric',
    definition: 'The downward stroke or loop of a lowercase letter (g, j, p, q, y) dropping below the baseline toward the beard line.',
    highlightType: 'rect',
    rect: { x: 356, y: 230, width: 34, height: 68 }
  },
  {
    id: 'stem',
    name: 'Stem',
    category: 'Primary Stroke',
    definition: 'The primary vertical (or near-vertical) structural stroke forming the backbone of a letterform, such as the twin uprights of capital H.',
    highlightType: 'rect',
    rect: { x: 64, y: 78, width: 28, height: 152 }
  },
  {
    id: 'serif',
    name: 'Serif',
    category: 'Terminal Detail',
    definition: 'The small projecting stroke anchored to the end of a main stem. Bracketed serifs curve gracefully into the stem; hairline serifs meet it sharply.',
    highlightType: 'rect',
    rect: { x: 48, y: 222, width: 58, height: 18 }
  },
  {
    id: 'counter',
    name: 'Counter',
    category: 'Negative Space',
    definition: 'The enclosed negative white space trapped inside a letter’s bowl, as clearly visible inside lowercase o, p, b, or d.',
    highlightType: 'circle',
    cx: 288, cy: 184, r: 28
  },
  {
    id: 'aperture',
    name: 'Aperture',
    category: 'Negative Space',
    definition: 'The partially open gap connecting a letter’s internal white space to the exterior page, visible at the mouth of lowercase e, c, and s.',
    highlightType: 'circle',
    cx: 484, cy: 196, r: 22
  },
  {
    id: 'bowl',
    name: 'Bowl',
    category: 'Curved Stroke',
    definition: 'The curved, fully enclosed stroke that wraps around a counter in letters like b, d, p, o, and B.',
    highlightType: 'circle',
    cx: 288, cy: 184, r: 44
  },
  {
    id: 'shoulder',
    name: 'Shoulder',
    category: 'Curved Stroke',
    definition: 'The gracefully curving stroke arching downward from a stem into the right leg of lowercase h, m, or n.',
    highlightType: 'rect',
    rect: { x: 540, y: 132, width: 66, height: 50 }
  },
  {
    id: 'terminal',
    name: 'Terminal',
    category: 'Terminal Detail',
    definition: 'The finishing end of any stroke that lacks a conventional serif, frequently shaped as a tear, ball, beak, or crisp flat cut (such as the top of f).',
    highlightType: 'circle',
    cx: 690, cy: 84, r: 19
  },
  {
    id: 'crossbar',
    name: 'Crossbar',
    category: 'Primary Stroke',
    definition: 'The horizontal bar bridging two vertical or diagonal strokes, exemplified by the center beam of capital H or capital A.',
    highlightType: 'rect',
    rect: { x: 86, y: 146, width: 72, height: 22 }
  },
  {
    id: 'ligature',
    name: 'Ligature',
    category: 'Typographic Form',
    definition: 'A specially joined glyph fusing two or more colliding characters—most famously "fi" and "fl"—so the hook of f never clashes with the dot of i.',
    highlightType: 'rect',
    rect: { x: 644, y: 66, width: 88, height: 174 }
  }
];
