// Touch play (2.41). The pad drives the same paths as the keyboard: held buttons put their key
// in the held-key set (so circling and the soft drop keep the keyboard's repeat timing), and
// single presses call the same moves. Shown on a coarse pointer, on the first real touch, or
// with ?touch=1. Haptics are optional: Safari has no Vibration API and nothing depends on it.
export const HOLD = { left: 'ArrowLeft', right: 'ArrowRight', soft: 'KeyS' };

export function touchWanted(win = globalThis) {
  try {
    if (new URLSearchParams(win.location?.search || '').has('touch')) return true;
    return !!win.matchMedia?.('(pointer: coarse)').matches || (win.navigator?.maxTouchPoints | 0) > 0 && !!win.matchMedia?.('(hover: none)').matches;
  } catch { return false; }
}

export function buzz(ms = 10) {
  // Chromium grants touch activation on release, not press; vibrating earlier is blocked and
  // logged as an intervention (found by the 2.45 ship gate). Wait for real activation.
  try {
    if (!document.body.classList.contains('touch') || !navigator.vibrate) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    navigator.vibrate(ms);
  } catch { /* no haptics here */ }
}

// keys: the game's held-key Set. act(id): a single press. Returns a disposer.
export function mountTouchPad({ pad, keys, act, onTouch }) {
  if (!pad) return () => {};
  const held = new Map();
  const release = (id) => { const code = HOLD[id]; if (code) keys.delete(code); held.delete(id); };
  const down = (e) => {
    const b = e.target.closest?.('button[data-pad]');
    if (!b) return;
    e.preventDefault();
    const id = b.dataset.pad;
    try { b.setPointerCapture(e.pointerId); } catch { /* capture is a nicety */ }
    b.classList.add('pressed');
    buzz(8);
    if (HOLD[id]) { keys.add(HOLD[id]); held.set(id, e.pointerId); }
    else act(id);
  };
  const up = (e) => {
    const b = e.target.closest?.('button[data-pad]');
    if (b) b.classList.remove('pressed');
    for (const [id, pid] of held) if (pid === e.pointerId) release(id);
  };
  pad.addEventListener('pointerdown', down);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, up);
  // A long press must not open a context menu or select text over the pad.
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  const first = (e) => { if (e.pointerType === 'touch') { document.body.classList.add('touch'); onTouch?.(); } };
  window.addEventListener('pointerdown', first, { capture: true, passive: true });
  return () => { for (const id of [...held.keys()]) release(id); };
}

// A button that answers the finger itself. Browsers may swallow the synthesized click after
// another gesture (ghost-click suppression), so a touch release acts directly and the click
// that may follow it is ignored; mouse and keyboard still use click.
export function onPress(el, fn) {
  let touched = 0;
  el.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'touch') return;
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    touched = performance.now(); e.preventDefault(); fn(e);
  });
  el.addEventListener('click', (e) => { if (performance.now() - touched < 700) return; fn(e); });
}

// The same for a container's buttons (the shop): fn(e) gets an event whose target is the button.
export function onPressWithin(root, selector, fn) {
  let touched = 0;
  root.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'touch') return;
    const b = e.target.closest?.(selector);
    if (!b || !root.contains(b) || b.disabled) return;
    const r = b.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    touched = performance.now(); e.preventDefault(); fn({ target: b });
  });
  root.addEventListener('click', (e) => { if (performance.now() - touched < 700) return; fn(e); });
}

// One finger on the well: a short tap acts like a click; a drag looks around.
export function createTouchLook({ orbit, tap, slop = 12 }) {
  const touches = new Map();
  return {
    down(e) { touches.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false }); },
    move(e) {
      const t = touches.get(e.pointerId); if (!t) return false;
      const dx = e.clientX - t.x, dy = e.clientY - t.y;
      if (!t.moved && Math.hypot(e.clientX - t.sx, e.clientY - t.sy) < slop) return true;
      t.moved = true; t.x = e.clientX; t.y = e.clientY;
      if (touches.size === 1) orbit(dx, dy);
      return true;
    },
    up(e) {
      const t = touches.get(e.pointerId); touches.delete(e.pointerId);
      if (t && !t.moved) tap(e);
      return !!t;
    },
    cancel(e) { touches.delete(e.pointerId); },
  };
}

export function selfCheck() {
  const failed = [], keys = new Set(), acted = [], listeners = {};
  const pad = { addEventListener: (t, f) => { listeners[t] = f; } };
  const g = globalThis;
  const hadWindow = 'window' in g; if (!hadWindow) g.window = { addEventListener() {} };
  const hadDoc = 'document' in g; if (!hadDoc) g.document = { body: { classList: { contains: () => false, add() {} } } };
  try {
    mountTouchPad({ pad, keys, act: (id) => acted.push(id) });
    const ev = (id, pid = 1) => ({ target: { closest: () => ({ dataset: { pad: id }, classList: { add() {}, remove() {} }, setPointerCapture() {} }) }, pointerId: pid, preventDefault() {} });
    listeners.pointerdown(ev('left', 1));
    if (!keys.has('ArrowLeft')) failed.push('held left is not a held key');
    listeners.pointerup(ev('left', 1));
    if (keys.has('ArrowLeft')) failed.push('released left still held');
    listeners.pointerdown(ev('soft', 2)); listeners.pointercancel(ev('soft', 2));
    if (keys.has('KeyS')) failed.push('cancelled soft drop still held');
    listeners.pointerdown(ev('turn', 3));
    if (acted.join() !== 'turn' || keys.size) failed.push('single press');
    let moved = 0, tapped = 0;
    const look = createTouchLook({ orbit: () => moved++, tap: () => tapped++ });
    look.down({ pointerId: 1, clientX: 0, clientY: 0 }); look.move({ pointerId: 1, clientX: 5, clientY: 0 }); look.up({ pointerId: 1 });
    if (tapped !== 1 || moved) failed.push('short touch is not a tap');
    look.down({ pointerId: 2, clientX: 0, clientY: 0 }); look.move({ pointerId: 2, clientX: 40, clientY: 0 }); look.up({ pointerId: 2 });
    if (tapped !== 1 || moved !== 1) failed.push('drag did not look around');
  } finally { if (!hadWindow) delete g.window; if (!hadDoc) delete g.document; }
  return failed;
}
