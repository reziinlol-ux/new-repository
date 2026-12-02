// Keyboard + mouse emulator overlay.
// Keys (WASD + custom letters) and mouse clicks are stored per game in localStorage.
//
// Limitation: browsers block scripts from touching cross-origin iframes. Most games are
// cross-origin, so the overlay reaches them through:
//   1. window.postMessage({ type: 'key'|'mouse', ... }) – for games/wrappers that listen for it
//   2. the same-origin iframe document, if the game is hosted on this site
//   3. the parent page's own listeners
// Real keystrokes and clicks still reach the game when the iframe has focus / is clicked directly.

(function () {
  const WASD = ['w', 'a', 's', 'd'];
  const storageKey = 'kb-extra:' + (new URLSearchParams(location.search).get('id') || 'default');
  const game = () => document.getElementById('game');

  function codeFor(ch) {
    const up = ch.toUpperCase();
    if (/^[A-Z]$/.test(up)) return 'Key' + up;
    if (/^[0-9]$/.test(up)) return 'Digit' + up;
    if (up === ' ') return 'Space';
    return up;
  }

  let extra = [];
  try { extra = JSON.parse(localStorage.getItem(storageKey)) || []; } catch (_) {}
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(extra)); } catch (_) {} };

  // ---------- keys ----------
  function dispatchKey(key, code, down) {
    const type = down ? 'keydown' : 'keyup';
    const init = { key, code, bubbles: true, cancelable: true };
    try { game().contentWindow.postMessage({ type: 'key', key, code, down }, '*'); } catch (_) {}
    try {
      const doc = game().contentDocument;
      if (doc) {
        doc.dispatchEvent(new KeyboardEvent(type, init));
        (doc.activeElement || doc.body).dispatchEvent(new KeyboardEvent(type, init));
      }
    } catch (_) {}
    document.dispatchEvent(new KeyboardEvent(type, init));
  }
  function press(key, code) {
    dispatchKey(key, code, true);
    setTimeout(() => dispatchKey(key, code, false), 60);
  }
  function flash(btn) {
    btn.classList.add('active');
    setTimeout(() => btn.classList.remove('active'), 120);
  }

  function makeKey(label, key, removable) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'key';
    btn.textContent = label;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); flash(btn); press(key, codeFor(key)); });
    if (removable) {
      const x = document.createElement('span');
      x.className = 'x';
      x.textContent = '✕';
      x.title = 'Entfernen';
      x.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        extra = extra.filter(k => k !== key);
        save();
        renderExtra();
      });
      btn.append(x);
    }
    return btn;
  }

  const extraWrap = document.getElementById('extra-keys');
  function renderExtra() {
    extraWrap.innerHTML = '';
    for (const ch of extra) extraWrap.append(makeKey(ch.toUpperCase(), ch, true));
  }

  document.querySelectorAll('.wasd .key').forEach(btn => {
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); flash(btn); press(btn.dataset.key, btn.dataset.code); });
  });

  document.getElementById('kb-add').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('kb-input');
    const ch = input.value.trim().slice(0, 1).toLowerCase();
    input.value = '';
    if (!ch || extra.includes(ch) || WASD.includes(ch)) return;
    extra.push(ch);
    save();
    renderExtra();
  });

  // Physical keyboard highlights the matching button
  document.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    const btn = document.querySelector('#tab-keys .key[data-key="' + CSS.escape(k) + '"]');
    if (btn && !document.getElementById('kb').hidden) flash(btn);
  });

  // ---------- mouse ----------
  const pad = document.getElementById('pad');
  const dot = document.getElementById('pad-dot');
  const autoCenter = document.getElementById('auto-center');
  let target = null; // {x, y} as fractions 0..1 of the game area

  function setTarget(fx, fy) {
    target = { x: fx, y: fy };
    dot.style.left = (fx * 100) + '%';
    dot.style.top = (fy * 100) + '%';
    dot.hidden = false;
  }
  pad.addEventListener('pointerdown', (e) => {
    const r = pad.getBoundingClientRect();
    setTarget((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    autoCenter.checked = false;
  });

  function clickPoint() {
    const f = game();
    const r = f.getBoundingClientRect();
    if (autoCenter.checked || !target) return { x: r.width / 2, y: r.height / 2 };
    return { x: target.x * r.width, y: target.y * r.height };
  }

  function dispatchMouse(type, x, y, button) {
    const f = game();
    const r = f.getBoundingClientRect();
    const clientX = r.left + x, clientY = r.top + y;
    try { f.contentWindow.postMessage({ type: 'mouse', action: type, x, y, button }, '*'); } catch (_) {}
    try {
      const doc = f.contentDocument;
      if (doc) {
        const el = doc.elementFromPoint(x, y) || doc.body;
        const opts = { bubbles: true, cancelable: true, clientX: x, clientY: y, button, buttons: type === 'mousedown' ? 1 : 0, view: f.contentWindow };
        el.dispatchEvent(new MouseEvent(type, opts));
      }
    } catch (_) {}
    document.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX, clientY, button, buttons: type === 'mousedown' ? 1 : 0 }));
  }

  function click(button, double) {
    const { x, y } = clickPoint();
    const times = double ? 2 : 1;
    for (let i = 0; i < times; i++) {
      dispatchMouse('mousedown', x, y, button);
      dispatchMouse('mouseup', x, y, button);
      dispatchMouse('click', x, y, button);
    }
    if (double) dispatchMouse('dblclick', x, y, button);
  }

  document.querySelectorAll('.mbtn[data-button]').forEach(btn => {
    btn.addEventListener('click', () => click(Number(btn.dataset.button), false));
  });
  document.getElementById('dbl').addEventListener('click', () => click(0, true));
  autoCenter.addEventListener('change', () => { if (autoCenter.checked) dot.hidden = true; });
  dot.hidden = true;

  // ---------- tabs ----------
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === tab));
      document.getElementById('tab-keys').hidden = tab.dataset.tab !== 'keys';
      document.getElementById('tab-mouse').hidden = tab.dataset.tab !== 'mouse';
    });
  });

  // ---------- open / minimize ----------
  const kb = document.getElementById('kb');
  const setOpen = (open) => {
    kb.hidden = !open;
    try { localStorage.setItem('kb-open', open ? '1' : '0'); } catch (_) {}
  };
  document.getElementById('toggle-kb').addEventListener('click', () => setOpen(kb.hidden));
  document.getElementById('kb-min').addEventListener('click', () => setOpen(false));
  setOpen(localStorage.getItem('kb-open') !== '0');

  renderExtra();
  window.__kbPress = press;
  window.__kbClick = click;
})();
