// Letter wheel: tap letters or drag across them. Pointer events only.
const R = 36;            // ring radius, % of the wheel
const SIZE = 22;         // letter size, % of the wheel
const NS = 'http://www.w3.org/2000/svg';

export function createWheel(host, { letters, onChange, onSubmit }) {
  const chars = letters.toUpperCase().split('');
  const n = chars.length;
  let order = chars.map((_, i) => i);   // order[slot] = letter index
  let path = [];                         // letter indexes chosen, in order
  let dragging = false, dragAdded = 0;

  const el = document.createElement('div');
  el.className = 'wheel';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Letter wheel. Select letters to build a word, then use the Enter button.');
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  const line = document.createElementNS(NS, 'polyline');
  line.setAttribute('class', 'trail');
  svg.appendChild(line);
  el.appendChild(svg);

  const btns = chars.map((ch, i) => {
    const b = document.createElement('div');
    b.className = 'letter';
    b.textContent = ch;
    b.dataset.i = String(i);
    b.style.animationDelay = (120 + i * 70) + 'ms';
    b.setAttribute('role', 'button');
    b.setAttribute('aria-label', 'Letter ' + ch);
    b.tabIndex = 0;
    b.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); add(i); }
    });
    el.appendChild(b);
    return b;
  });

  const slotPos = (slot) => {
    const a = (slot / n) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(a), y: Math.sin(a) };
  };
  const ringPoint = (idx) => {
    const { x, y } = slotPos(order.indexOf(idx));
    return [50 + R * x, 50 + R * y];
  };

  function layout() {
    const k = (R / SIZE) * 100;
    order.forEach((idx, slot) => {
      const { x, y } = slotPos(slot);
      btns[idx].style.translate = (x * k).toFixed(2) + '% ' + (y * k).toFixed(2) + '%';
    });
    drawTrail();
  }
  function drawTrail() {
    line.setAttribute('points', path.length > 1 ? path.map(i => ringPoint(i).join(',')).join(' ') : '');
  }
  function word() { return path.map(i => chars[i]).join(''); }
  function changed() {
    btns.forEach((b, i) => b.classList.toggle('on', path.includes(i)));
    drawTrail();
    if (onChange) onChange(word());
  }
  function add(i) { if (!path.includes(i)) { path.push(i); changed(); } }
  function clear() { path = []; changed(); }

  function hit(e) {
    const t = document.elementFromPoint(e.clientX, e.clientY);
    return t && t.classList && t.classList.contains('letter') && el.contains(t) ? t : null;
  }

  el.addEventListener('pointerdown', (e) => {
    const t = hit(e);
    if (!t) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* not critical */ }
    dragging = true; dragAdded = 0;
    add(+t.dataset.i);
  });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const t = hit(e);
    if (!t) return;
    const i = +t.dataset.i;
    if (path.includes(i)) {
      // sliding back onto the previous letter undoes the last one
      if (path.length > 1 && path[path.length - 2] === i) { path.pop(); changed(); }
      return;
    }
    add(i); dragAdded++;
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    if (dragAdded > 0 && onSubmit) onSubmit(word(), true);   // true: sent by lifting the finger
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', () => { dragging = false; });

  host.appendChild(el);
  layout();

  return {
    el,
    word,
    clear,
    shuffle() {
      const before = order.join();
      for (let tries = 0; tries < 5 && order.join() === before; tries++) {
        for (let i = n - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [order[i], order[j]] = [order[j], order[i]];
        }
      }
      layout();
    },
    // flags: array of booleans per letter (true = used by the chosen word), or null to clear
    mark(flags) {
      btns.forEach((b, i) => {
        b.classList.toggle('lit', !!flags && flags[i]);
        b.classList.toggle('faint', !!flags && !flags[i]);
      });
    },
    destroy() { el.remove(); }
  };
}
