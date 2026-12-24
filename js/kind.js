// "A kind word for good night": a free note for the wife and one for the husband after every finished
// night. Pure logic, no DOM, no randomness.

export const WHO = Object.freeze(['wife', 'husband']);
/** Values of the setting "A kind word for good night". */
export const CHOICES = Object.freeze(['both', 'wife', 'husband', 'off']);

export const byId = (data, id) => data.find(n => n.id === id) || null;

/** Who gets a note, by the setting. */
export const readers = (S) => (S.settings.kind === 'both' ? [...WHO] : WHO.filter(w => w === S.settings.kind));

/** The next note: the first one never read, or, when all are read, the one read longest ago. */
export function next(S, data, to) {
  const mine = data.filter(n => n.to === to);
  const fresh = mine.find(n => !S.kind.got.includes(n.id));
  if (fresh) return fresh.id;
  return S.kind.got.find(id => mine.some(n => n.id === id)) || null;
}

/** Lays out the notes of a finished night (key = "case/night"). Asking again on the same night changes nothing.
 *  A note nobody opened is not lost: it comes back the next night. */
export function prepare(S, data, key) {
  const t = S.kind.tonight;
  if (t && t.key === key && WHO.every(w => byId(data, t[w]))) return;
  S.kind.tonight = { key, wife: next(S, data, 'wife'), husband: next(S, data, 'husband'), open: [] };
}

export const isOpen = (S, to) => !!S.kind.tonight && S.kind.tonight.open.includes(to);

/** Opens tonight's note and keeps it among the notes already read. Returns the note, or null. */
export function open(S, data, to) {
  const t = S.kind.tonight;
  const n = t && WHO.includes(to) ? byId(data, t[to]) : null;
  if (!n) return null;
  if (!t.open.includes(to)) {
    t.open.push(to);
    S.kind.got = S.kind.got.filter(id => id !== n.id).concat(n.id);
  }
  return n;
}

/** Notes already read, newest first. */
export function kept(S, data, to) {
  return S.kind.got.map(id => byId(data, id)).filter(n => n && n.to === to).reverse();
}

/** Problems of one note as a list of short texts; empty means fine. */
export function validate(n) {
  if (!n || typeof n !== 'object') return ['not an object'];
  const out = [];
  if (!WHO.includes(n.to)) out.push('to must be wife or husband');
  if (typeof n.id !== 'string' || !/^[wh]\d{2,3}$/.test(n.id) || (n.to && n.id[0] !== n.to[0])) out.push('id must look like w01 (wife) or h01 (husband)');
  for (const lang of ['en', 'pl']) {
    if (typeof n[lang] !== 'string' || !n[lang].trim()) { out.push('missing ' + lang); continue; }
    const c = n[lang].trim().split(/\s+/).length;
    if (c < 12 || c > 45) out.push(`${lang} has ${c} words, expected 12-45`);
  }
  return out;
}
