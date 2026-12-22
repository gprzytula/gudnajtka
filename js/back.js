// Android Back button. The browser history mirrors how deep the player is: 0 on the title screen, one more
// for each level above it (a screen, an open card or sheet). Back then closes the top level, and leaves the
// app only from the title screen. No DOM here: `win` is window (or a stand-in in tests).

/** depth(): the current number of levels. closeTop(): close the top level, so that depth() gets smaller. */
export function createBack(win, { depth, closeTop }) {
  let moving = false;   // our own history.go() is on its way
  const at = () => (win.history.state && win.history.state.depth) || 0;

  /** Call after anything opens or closes: brings the history in line with depth(). */
  function sync() {
    if (moving) return;   // the popstate event of the move calls sync again
    const want = depth();
    if (at() > want) { moving = true; win.history.go(want - at()); return; }
    while (at() < want) win.history.pushState({ depth: at() + 1 }, '');
  }

  win.addEventListener('popstate', () => {
    if (moving) { moving = false; sync(); return; }
    for (let d = depth(); d > at(); d = depth()) {
      closeTop();
      if (depth() >= d) break;   // nothing closed: do not loop forever
    }
    sync();
  });
  return { sync };
}
