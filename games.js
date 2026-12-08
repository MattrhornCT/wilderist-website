/* Wilderist — the games.
 *
 * Every game on the site comes from this list: its card on "The Work", its own page (with its own link,
 * e.g. /#cube-conquest), and the quick links on the home page (games with `featured: true`).
 * To add a game: copy an entry, change the text and images, and put the images in assets/. Order here is the
 * order on the site. Text fields may contain simple HTML (<b>, <br>, <i>).
 *
 * Fields
 *   id        short name used in the page's link (letters, numbers, dashes)
 *   title     name; titleHtml (optional) is used for the big page heading, e.g. with a <br>
 *   kind      'digital' or 'tabletop' (the filter buttons on The Work)
 *   category  small label on the card, e.g. 'Digital · Browser'
 *   status    'Playable now', 'In development', ...;  tone: 'sage' (green, out now) or 'amber' (in progress)
 *   featured  true = linked from the home page
 *   art       card picture: { logo: 'assets/x.webp', bg: 'css background' } or { cover: 'assets/x.webp', bg: '#hex' }
 *   blurb     one or two sentences for the card
 *   stats     up to 3 [label, value] pairs for the card. A value of { air: 3, of: 7 } draws the air meter.
 *   play      optional { url, label, note }: the main button ("Play in browser")
 *   kicker, lede   line above the page heading, and the intro paragraph under it
 *   blocks    the rest of the game's page, in order. Types:
 *     { type: 'shot', image, alt, url, address, button, note }   screenshot in a browser frame that links out
 *     { type: 'features', title, items: [[heading, text], ...] }
 *     { type: 'cover', image, alt, title, text }                 cover image beside a paragraph
 *     { type: 'lines', title, lines: [html, ...], footnote }
 *     { type: 'pillars', title, items: ['Exploration', ...] }
 *     { type: 'stats', stats: [[label, value], ...], title, text }
 *     { type: 'cta', title, text, buttons: [{ label, page }|{ label, url }] }   page: 'contact', 'work', a game id...
 */
window.WILDERIST_GAMES = [
  {
    id: 'cube-conquest',
    title: 'Cube Conquest',
    kind: 'digital',
    category: 'Digital · Browser',
    status: 'Playable now', tone: 'sage',
    featured: true,
    art: { logo: 'assets/cube-conquest-logo.webp', bg: 'url(assets/cube-conquest-pattern.webp) 0 0/180px 180px repeat,#0d1520' },
    blurb: 'A bite-sized tic-tac-toe strategy game you can play right now in your browser. Claim the cube face by face, and hold your ground for just one more turn.',
    stats: [['Session', '~5 min'], ['Price', 'Free'], ['Install', 'None']],
    play: { url: 'https://wilderistentertainment.itch.io/cube-conquest', label: 'Play in browser' },
    kicker: 'Playable now · Digital',
    lede: 'A bite-sized tic-tac-toe strategy game you can play right now in your browser. Claim the cube face by face, and hold your ground for just one more turn.',
    blocks: [
      { type: 'shot', image: 'assets/cube-conquest-itch.webp', alt: 'Cube Conquest on itch.io',
        url: 'https://wilderistentertainment.itch.io/cube-conquest', address: 'wilderistentertainment.itch.io/cube-conquest',
        button: 'Play the demo in your browser', note: 'Opens on itch.io · Free · No install' },
      { type: 'features', title: "What's inside", items: [
        ['Claim the cube', 'Stake territory face by face and fight for every contested side.'],
        ['Quick sessions', 'Rounds you can finish in a few minutes — a break or a binge.'],
        ['Free demo in browser', 'No download, no account. Click play and you are in a match.'],
        ['One more turn', 'Tight, readable decisions that keep pulling you back.']
      ] }
    ]
  },
  {
    id: 'help-i-cant-breathe',
    title: "Help! I Can't Breathe",
    titleHtml: "Help! I Can't<br>Breathe",
    kind: 'tabletop',
    category: 'Tabletop',
    status: 'In development', tone: 'amber',
    featured: true,
    art: { cover: 'assets/hicb-cover.webp', bg: '#65707d' },
    blurb: 'A procedurally generated board game of exploration and resource management. The deeper you go, the less air you have to get back. Every table tells a different story.',
    stats: [['Since', '2017'], ['Iteration', '8th'], ['Air', { air: 3, of: 7 }]],
    kicker: 'In active development · Tabletop',
    lede: "The deeper you go, the less air you have to get back — and there's always one more reason to keep going down.",
    blocks: [
      { type: 'cover', image: 'assets/hicb-cover.webp', alt: "Help! I Can't Breathe — first edition cover", title: 'The premise',
        text: "You're a Spelunker, and the cave doesn't end where your lamp does. Every step down is a step further from the surface — and from the air that gets you back to it. You weren't the first to descend; others are somewhere in the dark, and some of them never came up. And the cave itself doesn't hold still. The way back is never quite the way you came." },
      { type: 'lines', title: 'What drives you', lines: [
        'Some come to <b>map it.</b>', 'Some come to <b>claim it.</b>', 'Some come to <b>take what others have built.</b>'
      ], footnote: 'No one comes back the same.' },
      { type: 'pillars', title: 'Design pillars', items: ['Exploration', 'Deckbuilding', 'Area control', 'Player interaction'] },
      { type: 'stats', stats: [['In dev since', '2017'], ['Major iteration', '8th'], ['Air', { air: 3, of: 7 }]], title: 'In development',
        text: "Built, broken, and rebuilt — eight times over, since 2017. Every iteration kept what earned its place at the table and threw out what didn't. It ships when it's ready, and not before." },
      { type: 'cta', title: 'Follow it into the dark.',
        text: "Devlogs, playtests, and the occasional glimpse of what's down there. Come along while it finds its way to the table.",
        buttons: [{ label: 'Follow its development', page: 'contact' }, { label: 'Join the Discord', url: 'https://discord.gg/KzQuPYqVHC' }] }
    ]
  }
];

// ---- Builds the cards, game pages and home links from the list above (runs before cave.js) ----
(function buildGames(){
  const G = window.WILDERIST_GAMES;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const lamp = (tone) => tone === 'sage' ? '<span class="cv-lamp cv-lamp--sage"></span>' : '<span class="cv-lamp cv-flicker"></span>';
  const toneCol = (tone) => tone === 'sage' ? '#9aab6b' : 'var(--accent)';
  const val = (v, big) => (v && typeof v === 'object' && v.air !== undefined)
    ? '<dd class="cv-air" aria-label="' + v.air + ' of ' + (v.of || 7) + '">' + Array.from({ length: v.of || 7 }, (_, i) => i < v.air ? '<i class="on"></i>' : '<i></i>').join('') + '</dd>'
    : '<dd' + (big ? ' style="font-size:40px"' : '') + '>' + v + '</dd>';
  const gauges = (stats, big) => '<dl class="cv-gauges"' + (big ? ' style="grid-template-columns:repeat(' + stats.length + ',minmax(0,1fr));margin:0"' : '') + '>' +
    stats.map(([l, v]) => '<div><dt class="cv-mono">' + l + '</dt>' + val(v, big) + '</div>').join('') + '</dl>';
  const ext = (url, label, cls) => '<a href="' + esc(url) + '" target="_blank" rel="noopener" class="' + cls + '">' + label + ' <span aria-hidden="true">↗</span></a>';
  const btn = (b, cls) => b.url ? ext(b.url, b.label, cls) : '<button data-on-click="go:' + esc(b.page) + '" class="' + cls + '">' + b.label + ' <span class="ar" aria-hidden="true">→</span></button>';

  // Cards on The Work
  const grid = document.querySelector('[data-games-grid]');
  if(grid) grid.innerHTML = G.map((g, i) => {
    const art = g.art.logo
      ? '<img src="' + esc(g.art.logo) + '" alt="' + esc(g.title) + '" loading="lazy" style="width:78%;height:auto">'
      : '<img src="' + esc(g.art.cover) + '" alt="' + esc(g.title) + ' cover" loading="lazy" style="width:100%;height:100%;object-fit:cover">';
    return '<article class="cv-slab' + (i % 2 ? ' cv-slab--b' : '') + ' cv-card" data-kind="' + esc(g.kind) + '">' +
      '<div class="cv-card__top"><span class="cv-mono" style="color:rgba(238,242,236,.55)">' + g.category + '</span>' +
      '<span class="cv-mono cv-card__status" style="color:' + toneCol(g.tone) + '">' + lamp(g.tone) + g.status + '</span></div>' +
      '<button data-on-click="go:' + esc(g.id) + '" class="cv-plate cv-plate--btn" aria-label="' + esc(g.title) + ': learn more" style="margin-bottom:22px;background:' + esc(g.art.bg || '#0d1520') + '">' + art + '</button>' +
      '<h3 class="cv-stencil cv-card__title">' + g.title + '</h3>' +
      '<p class="cv-card__blurb">' + g.blurb + '</p>' +
      (g.stats ? gauges(g.stats) : '') +
      '<div style="display:flex;flex-wrap:wrap;gap:12px">' + (g.play ? ext(g.play.url, g.play.label, 'cv-btn') : '') +
      '<button data-on-click="go:' + esc(g.id) + '" class="cv-ghost">Learn more <span aria-hidden="true">→</span></button></div>' +
      '</article>';
  }).join('');

  // Filter buttons (only when there's more than one kind)
  const filt = document.querySelector('[data-games-filter]');
  const kinds = [...new Set(G.map(g => g.kind))];
  if(filt && kinds.length > 1){
    const name = { digital: 'Digital', tabletop: 'Tabletop' };
    filt.innerHTML = ['all', ...kinds].map(k => '<button class="cv-mono' + (k === 'all' ? ' is-on' : '') + '" data-kind="' + k + '" aria-pressed="' + (k === 'all') + '">' + (k === 'all' ? 'All' : (name[k] || k)) + '</button>').join('');
    filt.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if(!b) return;
      const k = b.dataset.kind;
      filt.querySelectorAll('button').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      grid.querySelectorAll('.cv-card').forEach(c => { c.hidden = !(k === 'all' || c.dataset.kind === k); });
    });
  } else if(filt) filt.remove();

  // Home quick links
  const quick = document.querySelector('[data-games-quick]');
  if(quick) quick.insertAdjacentHTML('afterbegin', G.filter(g => g.featured).map(g =>
    '<button data-on-click="go:' + esc(g.id) + '">' + g.title + '</button><span aria-hidden="true">·</span>').join(''));

  // One page per game, inserted after The Work
  const block = (b) => {
    const k = (t, style) => t ? '<div class="cv-mono cv-kicker"' + (style ? ' style="' + style + '"' : '') + '>' + t + '</div>' : '';
    switch(b.type){
      case 'shot': return '<div class="cv-shot"><div class="cv-shot__bar cv-mono"><span class="cv-lamp cv-lamp--sage"></span><span class="cv-shot__url">' + b.address + '</span></div>' +
        '<a href="' + esc(b.url) + '" target="_blank" rel="noopener" class="cv-shot__view" aria-label="' + esc(b.button) + '"><img src="' + esc(b.image) + '" alt="' + esc(b.alt) + '" loading="lazy">' +
        '<span class="cv-shot__play"><span class="cv-btn" style="pointer-events:none">' + b.button + ' <span aria-hidden="true">↗</span></span>' +
        (b.note ? '<span class="cv-mono" style="color:var(--ink);text-shadow:0 2px 12px rgba(0,0,0,.9)">' + b.note + '</span>' : '') + '</span></a></div>';
      case 'features': return '<div class="cv-block">' + k(b.title) + '<div class="cv-feats">' + b.items.map(([h, t], i) =>
        '<div class="cv-slab' + (i % 2 ? ' cv-slab--b' : '') + ' cv-feat"><span class="cv-mono n">' + String(i + 1).padStart(2, '0') + '</span><h3 class="cv-stencil">' + h + '</h3><p>' + t + '</p></div>').join('') + '</div></div>';
      case 'cover': return '<div class="cv-split" style="margin-top:clamp(36px,6vw,56px)"><div class="cv-cover"><img src="' + esc(b.image) + '" alt="' + esc(b.alt || '') + '" loading="lazy"></div>' +
        '<div>' + k(b.title) + '<p class="cv-prose" style="color:var(--ink);font-size:clamp(16.5px,1.8vw,19px)">' + b.text + '</p></div></div>';
      case 'lines': return '<div class="cv-rule">' + k(b.title) + '<div class="cv-drives">' + b.lines.map(l => '<div>' + l + '</div>').join('') + '</div>' +
        (b.footnote ? '<p class="cv-mono" style="color:var(--muted);margin:18px 0 0">' + b.footnote + '</p>' : '') + '</div>';
      case 'pillars': return '<div class="cv-rule">' + k(b.title) + '<div class="cv-pillars">' + b.items.map((p, i) =>
        '<div><span class="cv-mono">' + String(i + 1).padStart(2, '0') + '</span><b class="cv-stencil">' + p + '</b></div>').join('') + '</div></div>';
      case 'stats': return '<div class="cv-rule cv-split cv-split--stats">' + gauges(b.stats, true) +
        '<div>' + k(b.title) + (b.text ? '<p class="cv-prose">' + b.text + '</p>' : '') + '</div></div>';
      case 'cta': return '<div class="cv-rule"><h3 class="cv-stencil" style="font-size:calc(clamp(30px,3.6vw,44px) * var(--hs,1));line-height:.95;margin:0 0 12px">' + b.title + '</h3>' +
        (b.text ? '<p class="cv-prose" style="max-width:32em;margin-bottom:24px">' + b.text + '</p>' : '') +
        '<div style="display:flex;flex-wrap:wrap;gap:14px">' + (b.buttons || []).map((x, i) => btn(x, i ? 'cv-ghost' : 'cv-btn')).join('') + '</div></div>';
    }
    return '';
  };
  const anchor = document.querySelector('[data-ref="workRef"]');
  if(anchor){
    const html = G.map((g, i) => {
      const next = G[(i + 1) % G.length];
      return '<section data-ref="page:' + esc(g.id) + '" class="wv-scene wv-scroll" aria-label="' + esc(g.title) + '">' +
        '<div class="cv-pad cv-page" style="max-width:1100px">' +
        '<button data-on-click="go:work" class="cv-back cv-mono">← All games</button>' +
        '<div class="cv-mono cv-kicker" style="color:' + (g.tone === 'sage' ? '#9aab6b' : 'inherit') + '">' + lamp(g.tone) + g.kicker + '</div>' +
        '<h2 class="cv-stencil cv-h2">' + (g.titleHtml || g.title) + '</h2>' +
        '<p class="cv-lede">' + g.lede + '</p>' +
        g.blocks.map(block).join('') +
        '<div class="cv-next">' + (g.play ? ext(g.play.url, g.play.label, 'cv-btn') : '') +
        (G.length > 1 ? '<button data-on-click="go:' + esc(next.id) + '" class="cv-ghost">Next game: ' + next.title + ' <span aria-hidden="true">→</span></button>' : '') +
        '</div></div></section>';
    }).join('');
    anchor.insertAdjacentHTML('afterend', html);
  }
})();
