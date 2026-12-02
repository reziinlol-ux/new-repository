// Player page: looks up the game by id from games.json and loads its iframe.
(async function () {
  const id = new URLSearchParams(location.search).get('id');
  const iframe = document.getElementById('game');
  const title = document.getElementById('title');
  const missing = document.getElementById('missing');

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
})();
