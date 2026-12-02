// Catalog page: loads games.json and renders the grid with search.
(async function () {
  const grid = document.getElementById('grid');
  const search = document.getElementById('search');
  const count = document.getElementById('count');
  const empty = document.getElementById('empty');

  let games = [];
  try {
    const res = await fetch('games.json', { cache: 'no-cache' });
    games = await res.json();
  } catch (err) {
    console.error('games.json konnte nicht geladen werden', err);
  }

  function render(list) {
    grid.innerHTML = '';
    for (const g of list) {
      const a = document.createElement('a');
      a.className = 'card';
      a.href = 'play.html?id=' + encodeURIComponent(g.id);
      const img = document.createElement('img');
      img.loading = 'lazy';
      img.alt = '';
      img.src = g.thumbnail || '';
      const span = document.createElement('span');
      span.textContent = g.title;
      a.append(img, span);
      grid.append(a);
    }
    count.textContent = list.length + ' Spiele';
    empty.hidden = list.length > 0;
  }

  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    render(q ? games.filter(g => g.title.toLowerCase().includes(q)) : games);
  });

  render(games);
})();
