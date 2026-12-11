// Token Radar dashboard: renders the board the program derived from the
// sealed snapshot. No network: every number comes from window.RADAR, the
// data.js the program wrote beside this page. Views: board, detail (one
// protocol), live tokens (the comparables), and the method. URL params drive
// the three hand-in screenshots: ?view=detail&slug=<slug> and
// ?view=filtered&category=<name>&watchonly=1&sort=<key>.
(function () {
  'use strict';
  var R = window.RADAR;
  if (!R) { document.body.textContent = 'Token Radar: data.js did not load.'; return; }
  // The watchlist slugs ride in the data so the page can badge them and
  // filter to them without re-reading the snapshot.
  var watchSet = new Set(R.watchlist || []);
  function isWatch(r) { return watchSet.has(r.slug); }

  function $(id) { return document.getElementById(id); }
  function money(n) {
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function moneyFull(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function pct(v) {
    if (v === null || v === undefined) return '—';
    var s = (v > 0 ? '+' : '') + v.toFixed(1) + '%';
    return s;
  }
  function pctClass(v) { return v === null ? '' : (v > 0 ? 'pos' : v < 0 ? 'neg' : ''); }
  function ageText(days) {
    if (days === null || days === undefined) return '—';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    if (days >= 30) return Math.round(days / 30) + 'mo';
    return days + 'd';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ---- header stats -------------------------------------------------------
  $('asof').textContent = R.as_of;
  $('asof2').textContent = R.as_of;
  $('modelver').textContent = R.model_version;
  var top = R.rows[0];
  $('stats').innerHTML =
    '<div><dt>Protocols ranked</dt><dd>' + R.board_size + '</dd></div>' +
    '<div><dt>On the watchlist</dt><dd>' + R.watchlist_size + '</dd></div>' +
    '<div><dt>Early finds below the floor</dt><dd>' + R.early_size + '</dd></div>' +
    '<div><dt>Top implied value</dt><dd>' + money(top.implied_value_usd) + ' <small>' + esc(top.name) + '</small></dd></div>' +
    '<div><dt>Live comparables priced</dt><dd>' + R.live_size + '</dd></div>';

  // ---- filter controls ----------------------------------------------------
  var cats = [], chains = [];
  R.rows.forEach(function (r) {
    if (r.category && cats.indexOf(r.category) < 0) cats.push(r.category);
    r.chains.forEach(function (c) { if (chains.indexOf(c) < 0) chains.push(c); });
  });
  cats.sort(); chains.sort();
  cats.forEach(function (c) { $('cat').appendChild(new Option(c, c)); });
  chains.forEach(function (c) { $('chain').appendChild(new Option(c, c)); });

  function filtered() {
    var q = $('q').value.trim().toLowerCase();
    var cat = $('cat').value, chain = $('chain').value;
    var only = $('watchonly').checked, sort = $('sort').value;
    var list = R.rows.filter(function (r) {
      if (only && !isWatch(r)) return false;
      if (cat && r.category !== cat) return false;
      if (chain && r.chains.indexOf(chain) < 0) return false;
      if (q && (r.name.toLowerCase().indexOf(q) < 0 && r.slug.indexOf(q) < 0)) return false;
      return true;
    });
    var key = { value: 'implied_value_usd', tvl: 'tvl_usd', growth: 'change_7d', age: 'age_days' }[sort];
    list.sort(function (a, b) {
      var av = a[key], bv = b[key];
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      return bv - av || a.rank - b.rank;
    });
    return list;
  }

  // ---- pre-token / live toggle: the board separates the protocols that ----
  // ---- still wait on a launch from the ones whose token already trades. ----
  var mode = 'pre';
  var PRE_HEAD = '<tr><th>#</th><th>Protocol</th><th>Category</th><th>Chains</th>' +
    '<th class="num">TVL</th><th class="num">7d</th><th class="num">Age</th><th class="num">Implied value</th></tr>';
  var LIVE_HEAD = '<tr><th>#</th><th>Protocol</th><th>Category</th><th>Chains</th>' +
    '<th class="num">TVL</th><th class="num">Market cap</th><th class="num">Mcap / TVL</th></tr>';
  function setMode(m) {
    mode = m;
    $('modePre').classList.toggle('on', m === 'pre');
    $('modeLive').classList.toggle('on', m === 'live');
    $('watchonly').disabled = m === 'live';
    renderBoard();
  }
  $('modePre').addEventListener('click', function () { setMode('pre'); });
  $('modeLive').addEventListener('click', function () { setMode('live'); });

  function renderBoard() {
    if (mode === 'live') return renderLive();
    $('boardHead').innerHTML = PRE_HEAD;
    var list = filtered();
    $('count').textContent = list.length + ' of ' + R.board_size + ' protocols';
    $('rows').innerHTML = list.map(function (r) {
      return '<tr data-slug="' + esc(r.slug) + '"><td class="rank">' + r.rank + '</td>' +
        '<td><span class="pname">' + esc(r.name) + (isWatch(r) ? '<span class="wl">WATCHLIST</span>' : '') + '</span></td>' +
        '<td class="cat">' + esc(r.category || '—') + '</td>' +
        '<td class="chains">' + esc(r.chains.slice(0, 2).join(', ')) + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : '') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num ' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + ageText(r.age_days) + '</td>' +
        '<td class="num big">' + money(r.implied_value_usd) + '</td></tr>';
    }).join('');
  }

  // ---- live-token table: the market's own values, never a model's. --------
  function renderLive() {
    $('boardHead').innerHTML = LIVE_HEAD;
    var q = $('q').value.trim().toLowerCase();
    var cat = $('cat').value, chain = $('chain').value;
    var sort = $('sort').value;
    var list = R.live.filter(function (l) {
      if (cat && l.category !== cat) return false;
      if (chain && l.chains.indexOf(chain) < 0) return false;
      if (q && (l.name.toLowerCase().indexOf(q) < 0 && l.slug.indexOf(q) < 0)) return false;
      return true;
    });
    list.sort(function (a, b) {
      if (sort === 'tvl') return b.tvl_usd - a.tvl_usd;
      if (sort === 'growth') return (b.change_7d || -Infinity) - (a.change_7d || -Infinity);
      return (b.mcap_usd || 0) - (a.mcap_usd || 0);
    });
    $('count').textContent = list.length + ' of ' + R.live_size + ' live-token protocols';
    $('rows').innerHTML = list.map(function (l, i) {
      return '<tr><td class="rank">' + (i + 1) + '</td>' +
        '<td><span class="pname">' + esc(l.name) + '</span></td>' +
        '<td class="cat">' + esc(l.category || '—') + '</td>' +
        '<td class="chains">' + esc(l.chains.slice(0, 2).join(', ')) + (l.chains.length > 2 ? ' +' + (l.chains.length - 2) : '') + '</td>' +
        '<td class="num">' + money(l.tvl_usd) + '</td>' +
        '<td class="num">' + money(l.mcap_usd || 0) + '</td>' +
        '<td class="num">' + (l.mcap_per_tvl === null ? '—' : l.mcap_per_tvl.toFixed(3)) + '</td></tr>';
    }).join('');
  }

  // ---- detail view ----------------------------------------------------------
  function comparables(r) {
    return R.live.filter(function (l) { return l.category === r.category; })
      .sort(function (a, b) { return (b.mcap_usd || 0) - (a.mcap_usd || 0); })
      .slice(0, 5);
  }
  function splitStep(s) {
    var m = s.match(/^(.*?) Cost: (.*?)\. Time: (.*?)\.$/);
    if (!m) return { text: s, cost: '', time: '' };
    return { text: m[1], cost: m[2], time: m[3] };
  }
  function openDetail(slug) {
    var r = null;
    R.rows.forEach(function (x) { if (x.slug === slug) r = x; });
    if (!r) return false;
    var base = r.tvl_usd * r.category_multiple;
    var comps = comparables(r);
    var compRows = comps.length ? comps.map(function (l) {
      return '<tr><td>' + esc(l.name) + '</td><td class="num">' + money(l.tvl_usd) + '</td>' +
        '<td class="num">' + money(l.mcap_usd || 0) + '</td>' +
        '<td class="num">' + (l.mcap_per_tvl === null ? '—' : l.mcap_per_tvl.toFixed(3)) + '</td></tr>';
    }).join('') : '<tr><td colspan="4">No live-token protocol in this category — the overall median prices it.</td></tr>';
    var multNote = r.category_comps >= 3
      ? ' (' + esc(r.category || 'Uncategorised') + ', median of ' + r.category_comps + ' live comparables)'
      : ' (' + esc(r.category || 'Uncategorised') + ' has only ' + r.category_comps + ' live name' + (r.category_comps === 1 ? '' : 's') + ', so the overall median is used)';
    $('detail').innerHTML =
      '<div class="detail-head"><h2>' + esc(r.name) + '</h2><span class="cat">' + esc(r.category || 'Uncategorised') +
      ' &middot; ' + esc(r.chains.join(', ')) + (isWatch(r) ? ' &middot; <b style="color:var(--accent)">WATCHLIST</b>' : '') + '</span></div>' +
      '<dl class="kv">' +
      '<div><dt>Rank</dt><dd>#' + r.rank + ' <small>of ' + R.board_size + ' pre-token protocols</small></dd></div>' +
      '<div><dt>Implied value</dt><dd>' + moneyFull(r.implied_value_usd) + '<small>what a launch would be worth, by this model</small></dd></div>' +
      '<div><dt>TVL</dt><dd>' + moneyFull(r.tvl_usd) + '<small>DefiLlama, ' + esc(R.as_of) + '</small></dd></div>' +
      '<div><dt>7-day TVL change</dt><dd class="' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</dd></div>' +
      '<div><dt>Age without a token</dt><dd>' + ageText(r.age_days) + '<small>listed ' + esc(r.listed_at || 'unknown') + '</small></dd></div>' +
      '<div><dt>Status</dt><dd style="font-size:15px">Records no token<small>no market cap, CoinGecko id or symbol on record</small></dd></div>' +
      '</dl>' +
      '<div class="modelbox"><h3>How the number is made</h3><table><thead><tr><th>Step</th><th class="num">Value</th></tr></thead><tbody>' +
      '<tr><td>TVL &times; category multiple ' + r.category_multiple.toFixed(3) + multNote + '</td><td class="num">' + moneyFull(base) + '</td></tr>' +
      '<tr><td>&times; growth multiplier ' + r.growth_multiplier.toFixed(4) + ' (7d ' + pct(r.change_7d) + ')</td><td class="num">&times;' + r.growth_multiplier.toFixed(3) + '</td></tr>' +
      '<tr><td>&times; maturity multiplier ' + r.maturity_multiplier.toFixed(4) + ' (' + ageText(r.age_days) + ' with no token)</td><td class="num">&times;' + r.maturity_multiplier.toFixed(3) + '</td></tr>' +
      '<tr><td><strong>Implied value</strong></td><td class="num"><strong>' + moneyFull(r.implied_value_usd) + '</strong></td></tr>' +
      '</tbody></table></div>' +
      '<h3>How to farm it</h3><ol class="steps">' + r.farm_steps.map(function (s) {
        var p = splitStep(s);
        return '<li>' + esc(p.text) + '<span class="meta"><b>Cost:</b> ' + esc(p.cost) + ' &middot; <b>Time:</b> ' + esc(p.time) + '</span></li>';
      }).join('') + '</ol>' +
      '<div class="modelbox"><h3>Live comparables in ' + esc(r.category || 'this category') + '</h3>' +
      '<table><thead><tr><th>Protocol</th><th class="num">TVL</th><th class="num">Market cap</th><th class="num">Mcap / TVL</th></tr></thead><tbody>' + compRows + '</tbody></table>' +
      '<p class="hint">The category multiple is the median mcap/TVL of these live names; a category with fewer than 3 uses the overall median (' + R.overall_median.toFixed(3) + ').</p></div>' +
      '<p class="hint">Implied value is this radar&rsquo;s own claim. It is not a prediction that a token will be issued, or when, or at what price. Never pay to claim an airdrop.</p>';
    showView('detail');
    return true;
  }

  // ---- live + method views ---------------------------------------------------
  $('liveRows').innerHTML = R.live.map(function (l) {
    return '<tr><td><span class="pname">' + esc(l.name) + '</span></td><td class="cat">' + esc(l.category || '—') + '</td>' +
      '<td class="num">' + money(l.tvl_usd) + '</td><td class="num">' + money(l.mcap_usd || 0) + '</td>' +
      '<td class="num">' + (l.mcap_per_tvl === null ? '—' : l.mcap_per_tvl.toFixed(3)) + '</td></tr>';
  }).join('');
  $('multRows').innerHTML = R.multiples.map(function (m) {
    return '<tr><td>' + esc(m.category) + '</td><td class="num">' + m.comps + '</td>' +
      '<td class="num">' + m.median_mcap_per_tvl.toFixed(3) + '</td><td class="num">' + m.used.toFixed(3) + '</td></tr>';
  }).join('');

  // ---- view switching --------------------------------------------------------
  var views = ['board', 'detail', 'live', 'method'];
  function showView(name) {
    views.forEach(function (v) { $('view-' + v).hidden = v !== name; });
    document.body.classList.toggle('detail-open', name === 'detail');
    var tab = name === 'detail' ? 'board' : name;
    document.querySelectorAll('#tabs button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.view === tab);
    });
    if (name === 'board') renderBoard();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('#tabs button').forEach(function (b) {
    b.addEventListener('click', function () { showView(b.dataset.view); });
  });
  $('rows').addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-slug]');
    if (tr) openDetail(tr.dataset.slug);
  });
  $('back').addEventListener('click', function () { showView('board'); });
  ['q', 'cat', 'chain', 'sort', 'watchonly'].forEach(function (id) {
    $(id).addEventListener('input', renderBoard);
    $(id).addEventListener('change', renderBoard);
  });

  // ---- URL params (drives the hand-in screenshots) ---------------------------
  var params = new URLSearchParams(window.location.search);
  if (params.get('category')) $('cat').value = params.get('category');
  if (params.get('chain')) $('chain').value = params.get('chain');
  if (params.get('q')) $('q').value = params.get('q');
  if (params.get('sort')) $('sort').value = params.get('sort');
  if (params.get('watchonly') === '1') $('watchonly').checked = true;
  var view = params.get('view') || 'board';
  if (view === 'detail' && params.get('slug')) {
    if (!openDetail(params.get('slug'))) showView('board');
  } else if (view === 'filtered') {
    showView('board');
  } else if (view === 'live' || view === 'method') {
    showView(view);
  } else {
    showView('board');
  }
  renderBoard();
})();
