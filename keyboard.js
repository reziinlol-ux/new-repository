// Keyboard emulator overlay.
// Buttons (WASD + custom keys) fire keyboard events. Keys are stored per game in localStorage.
//
// Limitation: browsers block scripts from touching cross-origin iframes. Most games are
// cross-origin, so the overlay can only reach them through:
//   1. window.postMessage({ type: 'key', key, code, down }) – for games/wrappers that listen for it
//   2. the same-origin iframe document, if the game is hosted on this site
//   3. the parent page's own keydown listeners
// Real keystrokes still reach the game when the iframe has focus.

(function () {
  const WASD = [
    { key: 'w', code: 'KeyW' },
    { key: 'a', code: 'KeyA' },
    { key: 's', code: 'KeyS' },
    { key: 'd', code: 'KeyD' },
  ];

  const KEY_CODES = {};
  function codeFor(ch) {
    const up = ch.toUpperCase();
    if (/^[A-Z]$/.test(up)) return 'Key' + up;
    if (/^[0-9]$/.test(up)) return 'Digit' + up;
    if (up === ' ') return 'Space';
    return up;
  }

  const storageKey = 'kb-extra:' + (new URLSearchParams(location.search).get('id') || 'default');
  let extra = [];
  try { extra = JSON.parse(localStorage.getItem(storageKey)) || []; } catch (_) { extra = []; }

  const game = () => document.getElementById('game');

  function dispatch(key, code, down) {
    const type = down ? 'keydown' : 'keyup';
    const init = { key, code, bubbles: true, cancelable: true };
    // 1. postMessage for cooperating games
    try { game().contentWindow.postMessage({ type: 'key', key, code, down }, '*'); } catch (_) {}
    // 2. same-origin iframe document, if accessible
    try {
      const doc = game().contentDocument;
      if (doc) {
        doc.dispatchEvent(new KeyboardEvent(type, init));
        (doc.activeElement || doc.body).dispatchEvent(new KeyboardEvent(type, init));
      }
    } catch (_) {}
    // 3. parent page listeners
    document.dispatchEvent(new KeyboardEvent(type, init));
  }

  function press(key, code) {
    dispatch(key, code, true);
    setTimeout(() => dispatch(key, code, false), 60);
  }

  function flash(btn) {
    btn.classList.add('active');
    setTimeout(() => btn.classList.remove('active'), 120);
  }

  function makeKey(label, key, code, removable) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'key';
    btn.dataset.key = key;
    btn.dataset.code = code;
    btn.textContent = label;
    btn.addEventListener('pointerdown', () => { flash(btn); press(key, code); });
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
    for (const ch of extra) {
      extraWrap.append(makeKey(ch.toUpperCase(), ch, codeFor(ch), true));
    }
  }

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(extra)); } catch (_) {}
  }

  // WASD buttons
  document.querySelectorAll('.wasd .key').forEach(btn => {
    btn.addEventListener('pointerdown', () => { flash(btn); press(btn.dataset.key, btn.dataset.code); });
  });

  // Add custom letter
  document.getElementById('kb-add').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('kb-input');
    const ch = input.value.trim().slice(0, 1).toLowerCase();
    input.value = '';
    if (!ch || extra.includes(ch) || WASD.some(k => k.key === ch)) return;
    extra.push(ch);
    save();
    renderExtra();
  });

  // Physical keyboard also highlights and fires the matching button
  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT')) return;
    const k = e.key.toLowerCase();
    const btn = document.querySelector('.kb-overlay .key[data-key="' + CSS.escape(k) + '"]');
    if (btn && !document.getElementById('kb').hidden) flash(btn);
  });

  // Toggle / minimize
  const kb = document.getElementById('kb');
  const toggle = document.getElementById('toggle-kb');
  const setOpen = (open) => {
    kb.hidden = !open;
    try { localStorage.setItem('kb-open', open ? '1' : '0'); } catch (_) {}
  };
  toggle.addEventListener('click', () => setOpen(kb.hidden));
  document.getElementById('kb-min').addEventListener('click', () => setOpen(false));
  setOpen(localStorage.getItem('kb-open') !== '0');

  renderExtra();
  window.__kbPress = press; // handy for debugging in the console
})();
