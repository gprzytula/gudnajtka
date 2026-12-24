// Small line drawings for the postcard stamps and the note envelope: shape lists in the format of
// the case pictures (docs/CASE-FORMAT.md), drawn by drawShapes() in app.js. viewBox 0 0 64 64.
const ink = (d, sw) => (sw ? { t: 'path', c: 'ink', d, sw } : { t: 'path', c: 'ink', d });
const wash = (d) => ({ t: 'path', c: 'wash', d });
const dot = (c, cx, cy, r) => ({ t: 'circle', c, cx, cy, r });

export const STAMPS = Object.freeze({
  // a torii gate in the water, in front of the sun
  jp: [dot('wash', 32, 27, 17), ink('M8 17 Q32 24 56 17', 3), ink('M14 27 L50 27'), ink('M32 21 L32 27'),
    ink('M21 21 L18 51', 2.4), ink('M43 21 L46 51', 2.4), ink('M8 54 Q14 51 20 54 T32 54 T44 54 T56 54'), ink('M18 59 Q23 57 28 59 T38 59 T48 59', 1.2)],
  // a stork on its nest
  pl: [wash('M14 50 Q32 44 50 50 L46 57 Q32 61 18 57 Z'), ink('M13 50 Q32 45 51 50 M16 54 Q32 50 48 54 M20 58 Q32 55 44 58'),
    wash('M16 34 Q22 24 34 27 Q41 29 39 35 Q35 42 25 40 Q19 39 16 34 Z'), ink('M39 34 Q35 42 25 40 Q19 39 14 33 Q24 32 30 27'),
    { t: 'path', c: 'ink2', d: 'M14 33 Q22 33 28 36 Q22 41 14 33 Z' }, ink('M30 27 Q39 26 38 16 Q39 10 44 12 Q46 14 44 17 Q46 28 39 34'),
    dot('glow', 42, 14, 1.1), ink('M46 14 L58 18', 2.2), ink('M29 41 L29 48 M34 40 L34 48', 1.4)],
  // a hanok house under the moon
  kr: [dot('glow', 49, 12, 4), wash('M7 32 Q18 29 24 18 L40 18 Q46 29 57 32 Z'), ink('M6 32 Q18 29 24 18 L40 18 Q46 29 58 32 Z', 2.2), ink('M21 18 L43 18', 3),
    ink('M28 20 L25 31 M32 20 L32 31 M36 20 L39 31', 1.1), ink('M14 33 L14 51 M50 33 L50 51 M26 33 L26 51 M38 33 L38 51'), wash('M26 34 L38 34 L38 51 L26 51 Z'),
    ink('M32 34 L32 51 M26 40 L38 40 M26 46 L38 46', 1), ink('M9 52 L55 52', 2.6), ink('M14 57 L50 57', 1.2)],
  // the Golden Gate Bridge
  us: [dot('wash', 32, 20, 9), ink('M18 10 L18 52 M22 10 L22 52 M42 10 L42 52 M46 10 L46 52'), ink('M18 16 L22 16 M18 26 L22 26 M42 16 L46 16 M42 26 L46 26', 1.4),
    ink('M4 34 Q14 28 20 11 Q32 54 44 11 Q50 28 60 34', 1.4), ink('M4 41 L60 41', 2.6), ink('M27 28 L27 40 M32 33 L32 40 M37 28 L37 40 M12 28 L12 40 M52 28 L52 40', 1),
    ink('M6 56 Q12 53 18 56 T30 56 T42 56 T54 56', 1.4)],
  // the Matterhorn above a small hut with a light
  ch: [wash('M6 52 L24 28 L33 8 L40 24 L58 52 Z'), ink('M6 52 L24 28 L33 8 L40 24 L58 52', 2.2), ink('M27 21 L31 26 L34 21 L37 27 L41 25', 1.4), ink('M33 8 L35 21', 1.1),
    ink('M4 52 L60 52'), { t: 'path', c: 'ink2', d: 'M13 46 L21 39 L29 46 L27 46 L27 53 L15 53 Z' }, { t: 'rect', c: 'glow', x: 19, y: 47, w: 4, h: 3.5 },
    dot('glow', 50, 12, 1.4), dot('glow', 14, 18, 1), dot('glow', 56, 24, 1)],
  // a chedi, the bell-shaped tower of a Thai temple
  th: [wash('M22 41 Q23 27 30 24 L34 24 Q41 27 42 41 Z'), ink('M22 41 Q23 27 30 24 L34 24 Q41 27 42 41'), ink('M32 5 L30 23 M32 5 L34 23'), ink('M29 23 L35 23 M30 18 L34 18 M31 13 L33 13', 1.4),
    ink('M19 42 L45 42', 2.6), ink('M16 47 L48 47', 2.6), ink('M12 53 L52 53', 2.6), ink('M8 58 L56 58', 1.4), dot('glow', 32, 4, 1.6),
    ink('M29 41 L29 35 Q32 31 35 35 L35 41', 1.4)]
});

export const ENVELOPE = Object.freeze([wash('M8 16 L56 16 L56 50 L8 50 Z'), ink('M8 16 L56 16 L56 50 L8 50 Z'), ink('M8 17 L32 36 L56 17'), ink('M8 50 L25 31 M56 50 L39 31', 1.1),
  { t: 'path', c: 'glow', d: 'M32 42 Q23 35 27 31 Q30 29 32 32 Q34 29 37 31 Q41 35 32 42 Z' }]);
