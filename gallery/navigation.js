const slides = [...document.querySelectorAll('.slide')];
const catalogue = document.querySelector('.works');
const works = [...catalogue.children];
const search = document.querySelector('#search');
const empty = document.querySelector('#empty');
const guide = document.querySelector('#guide');
const guideButton = document.querySelector('#guide-open');
const position = document.querySelector('.position');

// Keep the selection on this history entry when returning from a player.
const state = { slide: 0, filter: 'all', view: 'grid', query: '', ...history.state };
function save() {
  history.replaceState(state, '');
}

function showSlide(index) {
  state.slide = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => { slide.hidden = i !== state.slide; });
  position.querySelector('b').textContent = String(state.slide + 1).padStart(2, '0');
  position.style.setProperty('--offset', state.slide * 100 + '%');
}

document.querySelector('#previous').onclick = () => { showSlide(state.slide - 1); save(); };
document.querySelector('#next').onclick = () => { showSlide(state.slide + 1); save(); };

function normalize(text) {
  return text.toLowerCase().replace(/[\s+＋·/()（）]/g, '').replaceAll('mayday', '五月天');
}

// Include full titles when the card shows an abbreviated medley name.
const searchText = new Map(works.map(work => [
  work, normalize(work.textContent + work.querySelector('a').title)
]));

function filterWorks() {
  const query = normalize(state.query);
  let count = 0;
  for (const work of works) {
    const matches = state.filter === 'all' || work.dataset.type === state.filter;
    work.hidden = !matches || !searchText.get(work).includes(query);
    if (!work.hidden) count++;
  }
  empty.hidden = count !== 0;
  document.querySelector('#play-all').disabled = count === 0;
  document.querySelector('#results').textContent = '找到 ' + count + ' 部作品';
  for (const button of document.querySelectorAll('[data-filter]')) {
    button.setAttribute('aria-pressed', button.dataset.filter === state.filter);
  }
}

function setView(view) {
  state.view = view;
  catalogue.dataset.view = view;
  for (const button of document.querySelectorAll('button[data-view]')) {
    button.setAttribute('aria-pressed', button.dataset.view === view);
  }
}

for (const button of document.querySelectorAll('[data-filter]')) {
  button.onclick = () => {
    state.filter = button.dataset.filter;
    filterWorks();
    save();
  };
}
for (const button of document.querySelectorAll('button[data-view]')) {
  button.onclick = () => { setView(button.dataset.view); save(); };
}
search.oninput = () => {
  state.query = search.value;
  filterWorks();
  save();
};
empty.querySelector('button').onclick = () => {
  search.value = state.query = '';
  state.filter = 'all';
  filterWorks();
  save();
  search.focus();
};
document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey &&
      !document.querySelector('dialog[open]') && event.target !== search) {
    event.preventDefault();
    search.focus();
  }
});

guideButton.onclick = () => guide.showModal();
guide.addEventListener('click', event => {
  if (event.target === guide && !guide.matches(':hover')) guide.close();
});

search.value = state.query;
showSlide(state.slide);
setView(state.view);
filterWorks();
for (const control of document.querySelectorAll('.pager, .tools, .filters, #guide-open')) {
  control.hidden = false;
}
