// The case notebook: what the player already knows about a case. Pure, no DOM.

/** { clues: [{ night, page, line }], suspicions: [{ night, name }], suspects: [{ name, line }] }, nights and pages
 *  counted from 0. Only clues the player found, and only suspicions from nights before `night`. */
export function notes(S, c, night) {
  const clues = [], suspicions = [];
  c.nights.slice(0, night + 1).forEach((n, ni) => {
    n.pages.forEach((p, pi) => {
      if ((S.found[`${c.id}/${ni}/${pi}`] || []).includes(p.bonus.word.toUpperCase())) clues.push({ night: ni, page: pi, line: p.bonus.line });
    });
    const id = S.suspects[`${c.id}/${ni}`];
    if (!id || ni === night) return;
    const who = c.suspects.find(x => x.id === id);
    if (who || id === 'unsure') suspicions.push({ night: ni, name: who ? who.name : 'Not sure yet' });
  });
  return { clues, suspicions, suspects: c.suspects.map(x => ({ name: x.name, line: x.line })) };
}
