// Catalog page: loads games.json and renders the grid with search.
(async function () {
  const grid = document.getElementById('grid');
  const search = document.getElementById('search');
  const count = document.getElementById('count');
  const empty = document.getElementById('empty');

  const PAGE = 120;
  let games = [];
  let filtered = [];
  let shown = 0;

  const more = document.createElement('button');
  more.id = 'more';
  more.className = 'more';
  more.textContent = 'Mehr laden';
  more.hidden = true;
  more.addEventListener('click', () => appendPage());
  grid.after(more);

  try {
    const res = await fetch('games.json', { cache: 'no-cache' });
    games = await res.json();
  } catch (err) {
    console.error('games.json konnte nicht geladen werden', err);
  }

  function appendPage() {
    const slice = filtered.slice(shown, shown + PAGE);
    shown += slice.length;
    addCards(slice);
    more.hidden = shown >= filtered.length;
  }

  function render(list) {
    grid.innerHTML = '';
    filtered = list;
    shown = 0;
    count.textContent = list.length + ' Spiele';
    empty.hidden = list.length > 0;
    appendPage();
  }

  function addCards(list) {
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
  }

  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const q = search.value.trim().toLowerCase();
      render(q ? games.filter(g => g.title.toLowerCase().includes(q)) : games);
    }, 150);
  });

  render(games);
})();
