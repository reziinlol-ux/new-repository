// Player page: loads the game by id, plus theater mode and fullscreen with the top bar visible.
(async function () {
  const id = new URLSearchParams(location.search).get('id');
  const iframe = document.getElementById('game');
  const title = document.getElementById('title');
  const missing = document.getElementById('missing');
  const stage = document.getElementById('stage');

  let games = [];
  try {
    games = await (await fetch('games.json', { cache: 'no-cache' })).json();
  } catch (_) {}

  const game = games.find(g => g.id === id);
  if (!game) {
    missing.hidden = false;
    iframe.hidden = true;
    title.textContent = 'Spiel nicht gefunden';
    return;
  }
  document.title = game.title + ' – Spiele-Portal';
  title.textContent = game.title;
  iframe.src = game.iframe;

  // Kino-Modus: wide player, top bar stays visible (YouTube "theater" style)
  const theaterBtn = document.getElementById('theater');
  const setTheater = (on) => {
    document.body.classList.toggle('theater', on);
    theaterBtn.textContent = on ? '✕ Kino' : '🎬 Kino';
    try { localStorage.setItem('theater', on ? '1' : '0'); } catch (_) {}
  };
  theaterBtn.addEventListener('click', () => setTheater(!document.body.classList.contains('theater')));
  setTheater(localStorage.getItem('theater') === '1');

  // Vollbild: the stage goes fullscreen, so the overlay stays with the game.
  // The top bar is kept inside the fullscreen element, so it stays visible above the game.
  const fsBtn = document.getElementById('fullscreen');
  const fsTarget = document.documentElement;
  fsBtn.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await fsTarget.requestFullscreen();
    } catch (_) {}
  });
  document.addEventListener('fullscreenchange', () => {
    document.body.classList.toggle('fs', !!document.fullscreenElement);
    fsBtn.textContent = document.fullscreenElement ? '✕ Vollbild' : '⛶ Vollbild';
  });

  // Screen rotation / orientation changes can alter the layout on iPad
  window.addEventListener('orientationchange', () => setTimeout(() => window.dispatchEvent(new Event('resize')), 300));
  void stage;
})();
