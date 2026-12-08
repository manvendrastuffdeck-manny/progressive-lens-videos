// iPad prototype: package cards (left) + Corridor/Lens toggle (right) drive the 6 s videos in the right column.
(() => {
  const PKGS = {
    '1x': { name: 'Lenskart Anti-Glare' }, '2x': { name: 'Lenskart BLU' }, '3x': { name: 'Lenskart Premium BLU Thin' },
    '5x': { name: 'Owndays Japan iShield BLU+' }, '7x': { name: 'Owndays Japan BLU+ Thin' }, '10x': { name: 'Rodenstock AI Adaptive' },
  };
  const VIEWS = ['corridor', 'lens'];
  const VER = 'v2-green';                                   // bump when videos are re-rendered (busts the browser cache)
  const $ = (s, r = document) => r.querySelector(s);
  const stack = $('#vstack'), seg = $('#seg'), pname = $('#pname');
  let pkg = '1x', view = 'corridor';

  // videos are stacked; the active one is faded in and restarted. Only the active one loads at first,
  // then the rest load one at a time, so a slow link isn't split 12 ways
  const vids = {};
  for (const p of Object.keys(PKGS)) for (const v of VIEWS) {
    const el = document.createElement('video');
    el.src = `../videos/${p}-${v}.mp4?v=${VER}`; el.poster = `../videos/${p}-${v}-poster.jpg?v=${VER}`;
    el.muted = true; el.playsInline = true; el.preload = 'none'; el.loop = true;   // both views are seamless 6 s loops (GIF / Lottie ready)
    el.setAttribute('aria-hidden', 'true');
    stack.appendChild(el); vids[`${p}-${v}`] = el;
  }
  let warming = false;
  function warmNext() {
    if (warming) return;
    const other = `${pkg}-${view === 'corridor' ? 'lens' : 'corridor'}`;
    const next = [other, ...Object.keys(vids)].map(k => vids[k]).find(el => el.preload !== 'auto');
    if (!next) return;
    warming = true; next.preload = 'auto';
    const done = () => { next.removeEventListener('canplaythrough', done); next.removeEventListener('error', done); warming = false; warmNext(); };
    next.addEventListener('canplaythrough', done); next.addEventListener('error', done); next.load();
  }

  function render(restart = true) {
    const key = `${pkg}-${view}`;
    for (const [k, el] of Object.entries(vids)) {
      const on = k === key;
      el.classList.toggle('on', on);
      if (on) {
        el.preload = 'auto';
        if (restart && el.readyState > 0) el.currentTime = 0;
        el.play().catch(() => {});
        if (el.readyState >= 4) warmNext(); else el.addEventListener('canplaythrough', warmNext, { once: true });
      }
      else setTimeout(() => { if (!el.classList.contains('on')) el.pause(); }, 260);   // let the fade-out finish
    }
    for (const b of seg.querySelectorAll('button')) b.setAttribute('aria-selected', String(b.dataset.view === view));
    seg.dataset.view = view;
    for (const c of document.querySelectorAll('.card[data-pkg]')) {
      const on = c.dataset.pkg === pkg; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on));
    }
    pname.textContent = PKGS[pkg].name;
    history.replaceState(null, '', `#${pkg}-${view}`);
  }

  for (const c of document.querySelectorAll('.card[data-pkg]')) c.addEventListener('click', () => {
    if (c.dataset.pkg === pkg && view === 'corridor') return render(true);
    c.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    pkg = c.dataset.pkg; view = 'corridor'; render(true);       // a new package always starts on its corridor view
  });
  for (const b of seg.querySelectorAll('button')) b.addEventListener('click', () => { view = b.dataset.view; render(true); });  // re-click replays
  stack.addEventListener('click', () => render(true));
  // the package row is one horizontal scroller: let a plain mouse wheel scroll it sideways too
  const rail = $('#rail');
  rail.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { rail.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

  // fit the 1080x810 iPad into the window
  const ipad = $('#ipad'), stage = $('#stage');
  function fit() {
    const k = Math.min(1.25, (innerWidth - 32) / 1080, (innerHeight - 56) / 810);
    ipad.style.transform = `scale(${k})`; ipad.style.marginRight = `${1080 * (k - 1)}px`; ipad.style.marginBottom = `${810 * (k - 1)}px`;
    stage.style.paddingLeft = '0';
  }
  addEventListener('resize', fit); fit();

  const h = location.hash.slice(1).split('-');             // #2x-lens deep link (handy for review)
  if (PKGS[h[0]] && VIEWS.includes(h[1])) { pkg = h[0]; view = h[1]; }
  render(true);
  window.__proto = { get state() { return { pkg, view }; }, vids };
})();
