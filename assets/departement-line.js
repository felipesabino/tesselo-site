// Drawings of the departement-line post, in every <figure class="al" data-view="guess|check|yours" data-src="…json">.
// Styles: alike-1968.css. Data: tools/departement-line-stats.py. What a reader types or picks stays in the page.
(() => {
  const figs = [...document.querySelectorAll('figure.al')]; if (!figs.length) return;
  const fr = document.documentElement.lang !== 'en', t = (f, e) => (fr ? f : e), NB = '\u00a0';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const int = (n) => Math.round(n).toLocaleString(fr ? 'fr-FR' : 'en-GB'), INK = '#14213d', SAME = '#1f6aa5', CROSS = '#c03f1c', PAPER = '#fffdf8', SEA = '#dfe6e8', FONT = 'Inter, system-ui, sans-serif';
  const about = (n) => int(n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 50) * 50);
  const TURN = 5.4 * Math.PI / 180, turn = (x, y) => [x * Math.cos(TURN) - y * Math.sin(TURN), x * Math.sin(TURN) + y * Math.cos(TURN)]; // the European grid leans in France; this puts north up
  let D, X, Y; const GRID = new Map(), redraw = new Map(), cell = (i, j) => i * 10000 + j;
  const full = (i) => (D.name[i] === D.deps[D.dep[i]] ? D.name[i] : `${D.name[i]} (${D.deps[D.dep[i]]})`), find = (name, dep) => D.name.findIndex((x, i) => x === name && D.dep[i] === dep);

  /** The commune whose centre is nearest to a point (km), or -1 beyond 12 km: sea or abroad. */
  function nearest(x, y) {
    const a = Math.floor(x / 6), b = Math.floor(y / 6); let best = -1, d = 144;
    for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) for (const k of GRID.get(cell(i, j)) || []) { const q = (X[k] - x) ** 2 + (Y[k] - y) ** 2; if (q < d) { d = q; best = k; } }
    return best;
  }
  function canvas(cv, h) {
    const w = cv.clientWidth, r = window.devicePixelRatio || 1; cv.style.height = `${h}px`; cv.width = w * r; cv.height = h * r;
    const g = cv.getContext('2d'); g.scale(r, r); return g;
  }
  const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  /** Land, sea and the lines between the `side`s of communes (their départements) as one small image, `step` px a point, each point given to its nearest commune centre. */
  function ground(w, h, px, py, step, side, home, ink) {
    const cols = Math.ceil(w / step), rows = Math.ceil(h / step), of = new Array(cols * rows), c = document.createElement('canvas'); c.width = cols; c.height = rows;
    for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const n = nearest(px((i + 0.5) * step), py((j + 0.5) * step)); of[k++] = n < 0 ? '' : side[n]; }
    const g = c.getContext('2d'), img = g.createImageData(cols, rows), [sea, land, other, line] = [SEA, '#f3ecdf', '#e6dcc8', ink].map(rgb);
    of.forEach((d, k) => { const a = (k + 1) % cols && of[k + 1], b = of[k + cols], q = d && ((a && a !== d) || (b && b !== d)) ? line : !d ? sea : d !== home ? other : land; img.data.set([...q, 255], k * 4); });
    g.putImageData(img, 0, 0); return c;
  }

  /** The surroundings of commune i, `radius` km each way. Each stop is [commune, people]; without people it is only marked. */
  function around(cv, i, radius, stops, side = D.dep, ink = INK) {
    if (!cv.clientWidth) return; const w = cv.clientWidth, h = Math.min(w, 480), s = Math.min(w, h) / (2 * radius), g = canvas(cv, h), sx = (x) => w / 2 + (x - X[i]) * s, sy = (y) => h / 2 - (y - Y[i]) * s;
    const id = `${i} ${w} ${radius}`; if (cv.of !== id) { cv.of = id; cv.base = ground(w, h, (p) => X[i] + (p - w / 2) / s, (p) => Y[i] - (p - h / 2) / s, 2, side, side[i], ink); } g.imageSmoothingEnabled = false; g.drawImage(cv.base, 0, 0, cv.base.width * 2, cv.base.height * 2);
    const top = Math.max(200, ...stops.map((q) => q[1] || 0)), seen = [];
    for (const [k, n] of stops.slice().reverse()) {
      const x = sx(X[k]), y = sy(Y[k]); if (x < 0 || y < 0 || x > w || y > h) continue;
      const q = n ? Math.max(3, 20 * Math.sqrt(n / top)) : 6, c = side[k] === side[i] ? SAME : CROSS; g.strokeStyle = g.fillStyle = c;
      if (n) { g.globalAlpha = 0.4; g.lineWidth = Math.max(1, q / 3); g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(x, y); g.stroke(); g.globalAlpha = 0.85; }
      g.beginPath(); g.arc(x, y, q, 0, 7); if (n && n < 200) { g.fillStyle = PAPER; g.fill(); g.lineWidth = 1.5; g.stroke(); } else g.fill(); g.globalAlpha = 1; seen.unshift([k, x, y, q]);
    }
    g.fillStyle = INK; g.beginPath(); g.arc(w / 2, h / 2, 5, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = PAPER; g.stroke();
    g.font = `600 13px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 3.5; const boxes = [];
    for (const [k, x, y, q] of [[i, w / 2, h / 2, 5], ...seen.slice(0, 6)]) {
      const half = g.measureText(D.name[k]).width / 2 + 3, bx = Math.min(w - half, Math.max(half, x)), by = [y - q - 6, y + q + 15].find((v) => v > 14 && v < h - 4 && !boxes.some((b) => Math.abs(b[0] - bx) < b[2] + half && Math.abs(b[1] - v) < 16)); if (by == null) continue;
      boxes.push([bx, by, half]); g.strokeText(D.name[k], bx, by); g.fillStyle = INK; g.fillText(D.name[k], bx, by);
    }
    const bar = radius > 20 ? 10 : 5; g.fillStyle = INK; g.fillRect(12, h - 14, bar * s, 2); g.font = `12px ${FONT}`; g.textAlign = 'left'; g.fillText(`${bar} km`, 12, h - 20);
  }

  const dot = (c, s) => `<span><i style="background:${c}"></i>${s}</span>`;
  const KEY = () => `${dot(SAME, t('dans le même département', 'in the same département'))}${dot(CROSS, t('de l’autre côté de la limite', 'across the line'))}<span>${t('trait foncé', 'dark line')}${t(NB + ': ', ': ')}${t('limite de département', 'département line')}</span>`;

  function guess(el) {
    const i = find('Hénin-Beaumont', '62'), a = find('Lens', '62'), b = find('Douai', '59'), n = (k) => { const f = D.flows.work[i]; return f[f.indexOf(k) + 1]; }, near = n(a), far = n(b);
    el.innerHTML = `<p class="chart-title">${t(`Pour 100 habitants de Hénin-Beaumont qui travaillent à Lens, combien travaillent à Douai${NB}?`, 'For every 100 residents of Hénin-Beaumont who work in Lens, how many work in Douai?')}</p><canvas role="img" aria-label="${t('Carte : Lens et Douai sont chacune à environ 10 km de Hénin-Beaumont. La limite de département passe entre Hénin-Beaumont et Douai.', 'Map: Lens and Douai are each about 10 km from Hénin-Beaumont. The département line runs between Hénin-Beaumont and Douai.')}"></canvas><p class="al-key">${KEY()}</p><div class="al-row"><span class="al-year"></span><input type="range" min="0" max="200" step="5" value="100" aria-label="${t('Votre réponse', 'Your answer')}"><button type="button" class="al-main">${t('Voir', 'Show')}</button></div><div aria-live="polite"></div>`;
    const cv = el.querySelector('canvas'), [num, range, button] = el.querySelector('.al-row').children, say = el.lastElementChild; let stops = [[a], [b]];
    const show = () => around(cv, i, 15, stops); range.oninput = () => { num.textContent = range.value; }; range.oninput(); show(); redraw.set(el.closest('figure'), show);
    button.onclick = () => {
      button.hidden = true; range.disabled = true; stops = [[a, near], [b, far]]; show();
      say.innerHTML = `<p class="al-say">${t(`Vous avez dit ${range.value}. Le recensement donne <b>${int(100 * far / near)}</b>${NB}: environ ${about(near)} personnes vont travailler à Lens, et ${about(far)} à Douai.`, `You said ${range.value}. The census gives <b>${int(100 * far / near)}</b>: about ${about(near)} people go to work in Lens, and ${about(far)} in Douai.`)}</p>`;
    };
  }

  /** The same comparison twice: across a real line, and across one we made up inside a single département. */
  function check(el) {
    const [fx, fy] = D.fakes[5], made = D.x.map((x, k) => `${Math.floor((x / 10 + fx) / 75)} ${Math.floor((D.y[k] / 10 + fy) / 75)}`); // the made-up grid that passes by Tours
    const both = [
      [t('Une vraie limite, près de Hénin-Beaumont', 'A real line, near Hénin-Beaumont'), ['Hénin-Beaumont', '62'], ['Lens', '62'], ['Douai', '59'], D.dep, INK],
      [t('Une limite inventée, près de Tours', 'A made-up line, near Tours'), ['Tours', '37'], ['Parçay-Meslay', '37'], ['Fondettes', '37'], made, CROSS],
    ].map(([title, from, near, far, side, ink]) => { const [i, a, b] = [from, near, far].map((c) => find(...c)), f = D.flows.work[i], n = (k) => f[f.indexOf(k) + 1]; return { title, i, a, b, side, ink, stops: [[a, n(a)], [b, n(b)]] }; });
    el.innerHTML = `<div class="al-pair" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))">${both.map((m) => { const [near, far] = m.stops.map((q) => q[1]); return `<div><p class="al-name">${m.title}</p><canvas role="img" aria-label="${m.title}"></canvas><p class="al-say">${t(`Pour 100 habitants de ${D.name[m.i]} qui travaillent à ${D.name[m.a]}, <b>${int(100 * far / near)}</b> travaillent à ${D.name[m.b]}.`, `For every 100 residents of ${D.name[m.i]} who work in ${D.name[m.a]}, <b>${int(100 * far / near)}</b> work in ${D.name[m.b]}.`)}</p></div>`; }).join('')}</div><p class="al-key">${dot(SAME, t('du même côté de la ligne', 'on the same side of the line'))}${dot(CROSS, t('de l’autre côté', 'on the other side'))}<span>${t('ligne foncée', 'dark line')}${t(NB + ': ', ': ')}${t('vraie limite', 'real')}</span><span>${t('ligne rouge', 'red line')}${t(NB + ': ', ': ')}${t('inventée', 'made up')}</span></p>`;
    const cvs = el.querySelectorAll('canvas'), show = () => both.forEach((m, k) => around(cvs[k], m.i, 12, m.stops, m.side, m.ink)); show(); redraw.set(el.closest('figure'), show);
  }

  /** Clearly fewer or more than size and distance alone, or neither: at least 5 points apart and outside the Wilson range, the census read as a one-in-four sample. */
  function verdict([n, obs, exp]) { const m = n / 4, z = 1.96, d = 1 + z * z / m, c = (obs + z * z / (2 * m)) / d, e = z * Math.sqrt(obs * (1 - obs) / m + z * z / (4 * m * m)) / d; return Math.abs(obs - exp) < 0.05 ? 0 : c + e < exp ? -1 : c - e > exp ? 1 : 0; }

  function yours(el) {
    el.innerHTML = `<div class="al-find"><label for="al-q">${t('Une commune que vous connaissez', 'A commune you know')}</label><input id="al-q" type="text" autocomplete="off" placeholder="${t('Son nom', 'Its name')}"><ul class="al-hits" hidden></ul></div><div class="al-row">${el.parentElement.dataset.picks.split('|').map((p) => `<button type="button" data-c="${esc(p)}">${esc(p.split(',')[0])}</button>`).join('')}</div><div class="al-row"><button type="button" data-k="work">${t('Travailler', 'To work')}</button><button type="button" data-k="study">${t('Étudier', 'To study')}</button></div><p class="al-name" style="margin-top:14px"></p><canvas role="img"></canvas><p class="al-key">${KEY()}<span>${t('cercle vide', 'hollow circle')}${t(NB + ': ', ': ')}${t('moins de 200 personnes, ordre de grandeur', 'under 200 people, an order of magnitude')}</span></p><div aria-live="polite"></div>`;
    const q = el.querySelector('input'), hits = el.querySelector('ul'), name = el.querySelector('.al-name'), cv = el.querySelector('canvas'), say = el.querySelector('[aria-live]');
    const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[-'’ ]+/g, ' ').trim(), names = D.name.map(fold); let me, kind = 'work';
    const stops = () => { const f = D.flows[kind][me] || [], o = []; for (let k = 0; k < f.length; k += 2) o.push([f[k], f[k + 1]]); return o; }, show = () => around(cv, me, 25, stops());
    const tell = () => {
      const f = stops(), L = D.line[kind][me], go = kind === 'work' ? t('travailler', 'work') : t('étudier', 'study'); name.textContent = t(`${full(me)}${NB}: où vont ${go} ses habitants`, `${full(me)}: where its residents go to ${go}`);
      el.querySelectorAll('[data-k]').forEach((b) => { b.classList.toggle('al-main', b.dataset.k === kind); b.setAttribute('aria-pressed', b.dataset.k === kind); }); cv.setAttribute('aria-label', name.textContent);
      const pct = (v) => Math.round(100 * v), v = L && verdict(L), exp = L && pct(L[2]), than = v < 0 ? t('nettement moins que', 'clearly fewer than') : t('nettement plus que', 'clearly more than'), end = v ? t(`C’est ${than} ce que donneraient la taille et la distance seules${NB}: environ <b>${exp}</b>.`, `That is ${than} what size and distance alone would give: about <b>${exp}</b>.`) : t(`La taille et la distance seules donneraient environ <b>${exp}</b>${NB}: c’est trop proche pour conclure.`, `Size and distance alone would give about <b>${exp}</b>: too close to call.`);
      say.innerHTML = (f.length ? `<p class="al-sub">${t('Les plus nombreux', 'The largest groups')}${t(NB + ': ', ': ')}${f.slice(0, 4).map(([k, n]) => `${D.dep[k] === D.dep[me] ? esc(D.name[k]) : `<b style="color:${CROSS}">${esc(full(k))}</b>`} ${t('environ', 'about')} ${about(n)}`).join(', ')}.</p>` : `<p class="al-say">${t('Aucun groupe de 50 personnes ou plus ne va dans une même autre commune.', 'No group of 50 people or more goes to any one other commune.')}</p>`)
        + (L ? `<p class="al-say">${t(`Sur 100 personnes qui vont ${go} entre 5 et 15 km de là, <b>${pct(L[1])}</b> changent de département. ${end}`, `Of every 100 people who go to ${go} 5 to 15 km away, <b>${pct(L[1])}</b> change département. ${end}`)}</p>` : f.length ? `<p class="al-sub">${t('Pas de comparaison ici : trop peu de personnes vont entre 5 et 15 km, ou toutes les communes à cette distance sont d’un seul côté de la limite.', 'No comparison here: too few people go 5 to 15 km away, or all communes at that distance are on one side of the line.')}</p>` : '');
      show();
    };
    const choose = (i) => { hits.hidden = true; q.value = ''; me = i; tell(); };
    const look = () => {
      const s = fold(q.value); if (s.length < 2) { hits.hidden = true; return []; }
      const top = names.map((n, i) => [n === s ? 0 : n.startsWith(s) ? 1 : n.includes(' ' + s) ? 2 : 9, -D.pop[i], i]).filter((a) => a[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 6).map((a) => a[2]);
      hits.innerHTML = top.length ? top.map((i) => `<li><button type="button" data-i="${i}">${esc(full(i))}</button></li>`).join('') : `<li class="al-sub">${t('Aucune commune de ce nom dans nos données (France métropolitaine).', 'No commune with this name in our data (mainland France and Corsica).')}</li>`; hits.hidden = false; return top;
    };
    q.oninput = look; q.onkeydown = (e) => { if (e.key === 'Enter') { const i = look()[0]; if (i != null) choose(i); } else if (e.key === 'Escape') hits.hidden = true; };
    hits.onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) choose(+b.dataset.i); };
    el.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => choose(find(...b.dataset.c.split(','))); }); el.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { kind = b.dataset.k; tell(); }; });
    choose(find(...el.parentElement.dataset.picks.split('|')[0].split(','))); redraw.set(el.closest('figure'), show);
  }

  let width = innerWidth; addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; for (const f of redraw.values()) f(); } });
  fetch(figs[0].dataset.src).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
    D = d; const at = D.x.map((x, i) => turn(x / 10, D.y[i] / 10)); X = at.map((p) => p[0]); Y = at.map((p) => p[1]);
    X.forEach((x, i) => { const k = cell(Math.floor(x / 6), Math.floor(Y[i] / 6)); if (GRID.has(k)) GRID.get(k).push(i); else GRID.set(k, [i]); });
    for (const f of figs) { const el = document.createElement('div'); f.prepend(el); f.querySelector('.al-wait')?.remove(); ({ guess, check, yours })[f.dataset.view](el); }
  }).catch(() => { for (const f of figs) { const w = f.querySelector('.al-wait'); if (w) w.textContent = t('La carte n’a pas pu se charger. Rechargez la page pour réessayer.', 'The map could not load. Reload the page to try again.'); } });
})();
