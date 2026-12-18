// The case picture ("Plate"): one layer of a drawing per finished page. Pure logic, no DOM.
// A plate file is { viewBox, layers: [[shape, ...], ...] } with exactly one layer per page.

export const CLASSES = Object.freeze(['ink', 'ink2', 'wash', 'glow']);
export const MAX_BYTES = 8 * 1024;

const NUMS = {
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  rect: ['x', 'y', 'w', 'h'],
  line: ['x1', 'y1', 'x2', 'y2']
};
const PATH_RE = /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s-]+$/;
const POINTS_RE = /^[0-9.,\s-]+$/;

/** Number of layers a case's plate needs: one per page. */
export function layerCount(caseData) {
  return caseData.nights.reduce((n, x) => n + x.pages.length, 0);
}

/** Problems with a plate file, as strings. An empty list means it is safe to draw. */
export function validatePlate(p, expectedLayers) {
  const errs = [];
  if (!p || typeof p !== 'object' || Array.isArray(p)) return ['plate is not an object'];
  if (typeof p.viewBox !== 'string' || !/^0 0 \d{2,4} \d{2,4}$/.test(p.viewBox)) errs.push('viewBox must look like "0 0 300 200"');
  if (!Array.isArray(p.layers)) return errs.concat('layers must be a list');
  if (p.layers.length !== expectedLayers) errs.push(`needs exactly ${expectedLayers} layers, has ${p.layers.length}`);
  p.layers.forEach((layer, li) => {
    if (!Array.isArray(layer) || !layer.length) { errs.push(`layer ${li + 1} is empty`); return; }
    layer.forEach((sh, si) => {
      const at = `layer ${li + 1} shape ${si + 1}`;
      if (!sh || typeof sh !== 'object' || Array.isArray(sh)) { errs.push(at + ' is not an object'); return; }
      if (!CLASSES.includes(sh.c)) errs.push(`${at}: c must be one of ${CLASSES.join(', ')}`);
      let allowed = ['t', 'c', 'sw'];
      if (sh.t === 'path') { allowed = allowed.concat('d'); if (typeof sh.d !== 'string' || !PATH_RE.test(sh.d)) errs.push(at + ': bad path data'); }
      else if (sh.t === 'polyline' || sh.t === 'polygon') { allowed = allowed.concat('points'); if (typeof sh.points !== 'string' || !POINTS_RE.test(sh.points)) errs.push(at + ': bad points'); }
      else if (NUMS[sh.t]) {
        allowed = allowed.concat(NUMS[sh.t]);
        for (const k of NUMS[sh.t]) if (typeof sh[k] !== 'number' || !isFinite(sh[k])) errs.push(`${at}: ${k} must be a number`);
      } else { errs.push(`${at}: unknown shape "${sh.t}"`); return; }
      for (const k of Object.keys(sh)) if (!allowed.includes(k)) errs.push(`${at}: attribute "${k}" is not allowed`);
      if ('sw' in sh && !(typeof sh.sw === 'number' && sh.sw > 0 && sh.sw <= 20)) errs.push(at + ': sw (stroke width) must be a number up to 20');
    });
  });
  return errs;
}

/** How many layers the player has earned: one per finished page, in reading order. */
export function piecesEarned(S, caseId, caseData) {
  let n = 0;
  caseData.nights.forEach((night, ni) => night.pages.forEach((_, pi) => { if (S.pageDone[`${caseId}/${ni}/${pi}`]) n++; }));
  return n;
}

/** What the Plate screen should animate: layers [from, to) that are earned but not yet shown. */
export function newPieces(S, caseId, caseData) {
  const to = piecesEarned(S, caseId, caseData);
  const from = Math.min(S.plates[caseId] || 0, to);
  return { from, to };
}

export function markShown(S, caseId, count) {
  if (count > (S.plates[caseId] || 0)) S.plates[caseId] = count;
}
