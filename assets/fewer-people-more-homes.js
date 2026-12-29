// Drawings of the fewer-people-more-homes post, in every <figure class="al" data-view="guess|france|yours" data-src="…json">.
// Styles: alike-1968.css. Data: tools/fewer-people-more-homes-stats.py. What a reader types or picks stays in the page.
(() => {
  const figs = [...document.querySelectorAll('figure.al')]; if (!figs.length) return;
  const fr = document.documentElement.lang !== 'en', t = (f, e) => (fr ? f : e), NB = '\u00a0';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const int = (n) => Math.round(n).toLocaleString(fr ? 'fr-FR' : 'en-GB'), one = (n) => n.toLocaleString(fr ? 'fr-FR' : 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, INK = '#14213d', PEOPLE = '#c03f1c', BOTH = '#1f6aa5', LINE = '#8d8673';
  let D; const redraw = new Map();
  const at = (list, i, k) => D[list][0][i] * (1 - k) + D[list][1][i] * k; // k = 0 is 1968, 1 is 2023; between the two only for the animation
  const full = (i) => `${D.name[i]} (${D.deps[D.dep[i]]})`, find = (name, dep) => D.name.findIndex((x, i) => x === name && D.dep[i] === dep);
  const size = (i, k) => D.inside[k][i] / D.homes[k][i];

  function canvas(cv, h) {
    const w = cv.clientWidth, r = window.devicePixelRatio || 1; cv.style.height = `${h}px`; cv.width = w * r; cv.height = h * r;
    const g = cv.getContext('2d'); g.scale(r, r); g.fillStyle = '#f3ecdf'; g.fillRect(0, 0, w, h); return [g, w, h];
  }
  /** Homes that one drawn house stands for: about 100 houses in 1968, never more than 150 at either date. */
  const unit = (i) => Math.ceil(Math.max(1, D.homes[0][i] / 100, ...[0, 1].map((k) => (D.homes[k][i] + D.empty[k][i]) / 150)));

  /** The homes of commune i: a full house is lived in, with its share of the residents; an outlined one is empty. */
  function village(cv, i, k) {
    const u = unit(i), most = Math.max(...[0, 1].map((q) => Math.round(D.homes[q][i] / u) + Math.round(D.empty[q][i] / u)));
    const width = cv.clientWidth, cols = Math.max(8, Math.min(15, Math.floor(width / 28))), c = width / cols, [g] = canvas(cv, Math.ceil(most / cols) * c + 8);
    const lived = Math.round(at('homes', i, k) / u), empty = Math.round(at('empty', i, k) / u), people = Math.round(at('inside', i, k) / u), each = lived ? Math.floor(people / lived) : 0, rest = people - each * lived;
    for (let n = 0; n < lived + empty; n++) {
      const x = (n % cols) * c + c * 0.1, y = Math.floor(n / cols) * c + 4 + c * 0.08, w = c * 0.8, h = c * 0.84, full = n < lived;
      g.beginPath(); g.moveTo(x, y + h * 0.34); g.lineTo(x + w / 2, y); g.lineTo(x + w, y + h * 0.34); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath();
      g.lineWidth = 1; g.strokeStyle = LINE; if (full) { g.fillStyle = '#fffdf8'; g.fill(); } else g.setLineDash([2, 2]); g.stroke(); g.setLineDash([]);
      if (!full) continue;
      const m = each + (n < rest ? 1 : 0), d = Math.max(1.3, w * 0.095); g.fillStyle = PEOPLE;
      for (let a = 0; a < m; a++) { const row = Math.floor(a / 3), inRow = Math.min(3, m - row * 3); g.beginPath(); g.arc(x + (w / (inRow + 1)) * ((a % 3) + 1), y + h * 0.5 + row * d * 2.5, d, 0, 7); g.fill(); }
    }
    cv.setAttribute('aria-label', `${full(i)}, ${k < 0.5 ? 1968 : 2023}${t(' : ', ': ')}${int(at('homes', i, k))} ${t('logements habités', 'homes lived in')}, ${int(at('empty', i, k))} ${t('vides', 'empty')}`);
  }

  const key = (i) => `<p class="al-key"><span><i style="background:${PEOPLE}"></i>${t('les habitants, répartis à parts égales', 'the residents, spread evenly')}</span><span>${t('maison pleine', 'solid house')}${t(NB + ': ', ': ')}${t('logements habités', 'homes lived in')}</span><span>${t('maison en pointillé', 'dotted house')}${t(NB + ': ', ': ')}${t('logements vides', 'empty homes')}</span><span>${unit(i) > 1 ? t(`une maison dessinée = environ ${int(unit(i))}${NB}logements, un point = environ ${int(unit(i))}${NB}habitants`, `one drawn house = about ${int(unit(i))} homes, one dot = about ${int(unit(i))} residents`) : t('une maison dessinée = un logement, un point = un habitant', 'one drawn house = one home, one dot = one resident')}</span></p>`;
  const card = (y) => `<div><p class="al-name">${y}</p><canvas role="img"></canvas><p class="al-sub"></p></div>`;
  const sub = (i, k) => `<b>${int(D.pop[k][i])}</b> ${t('habitants', 'residents')}<br><b>${int(D.homes[k][i])}</b> ${t('logements habités', 'homes lived in')}<br><b>${one(size(i, k))}</b> ${t(Math.round(size(i, k) * 10) < 20 ? 'personne par logement' : 'personnes par logement', 'people per home')}`;

  /** 1968 and 2023 side by side; the second starts as 1968 and changes, so the eye sees what moved. */
  function pair(el, i) {
    el.innerHTML = `<div class="al-pair">${card('1968')}${card('2023')}</div>${key(i)}`;
    const cvs = [...el.querySelectorAll('canvas')], subs = [...el.querySelectorAll('.al-sub')]; let k = calm ? 1 : 0, id = 0;
    const show = () => { village(cvs[0], i, 0); village(cvs[1], i, k); }; subs.forEach((s, n) => { s.innerHTML = sub(i, n); }); show();
    if (!calm) { const t0 = performance.now() + 500, step = (now) => { k = Math.min(1, Math.max(0, now - t0) / 2200); village(cvs[1], i, k); if (k < 1 && cvs[1].isConnected) id = requestAnimationFrame(step); }; id = requestAnimationFrame(step); }
    redraw.set(el.closest('figure'), show);
  }

  /** What the household size did: the homes that commune i needs today to house as many people as in 1968. */
  const needed = (i) => D.inside[0][i] / size(i, 1);

  function guess(el) {
    const i = find('Riom-ès-Montagnes', '15'), was = D.homes[0][i];
    el.innerHTML = `<p class="chart-title">${t(`Riom-ès-Montagnes avait ${int(was)} logements habités en 1968. Combien en 2023${NB}?`, `Riom-ès-Montagnes had ${int(was)} homes lived in in 1968. How many in 2023?`)}</p><div class="al-row"><span class="al-year"></span><input type="range" min="400" max="1600" step="10" value="1020" aria-label="${t('Votre réponse', 'Your answer')}"><button type="button" class="al-main">${t('Voir', 'Show')}</button></div><div aria-live="polite"></div><div></div>`;
    const [year, range, button] = el.querySelector('.al-row').children, [say, out] = [...el.children].slice(2); range.oninput = () => { year.textContent = int(range.value); }; range.oninput();
    button.onclick = () => {
      button.hidden = true; range.disabled = true; const now = D.homes[1][i];
      say.innerHTML = `<p class="al-say">${t(`Vous avez dit ${int(range.value)}. En réalité, <b>${int(now)}</b>${NB}: ${int(now - was)} de plus qu’en 1968, pour ${int(D.pop[0][i] - D.pop[1][i])} habitants de moins.`, `You said ${int(range.value)}. In fact, <b>${int(now)}</b>: ${int(now - was)} more than in 1968, for ${int(D.pop[0][i] - D.pop[1][i])} fewer residents.`)}</p>`;
      out.style.marginTop = '18px'; pair(out, i);
    };
  }

  function france(el) {
    const lost = D.name.map((_, i) => D.pop[1][i] < D.pop[0][i]), up = D.name.map((_, i) => D.homes[1][i] > D.homes[0][i]), N = D.name.length;
    const n = lost.filter(Boolean).length, m = lost.filter((l, i) => l && up[i]).length;
    el.innerHTML = `<p class="chart-title">${t('Les communes qui ont perdu des habitants entre 1968 et 2023', 'The communes that lost residents between 1968 and 2023')}</p><canvas role="img" aria-label="${t('Carte de France', 'Map of France')}"></canvas><p class="al-key"><span><i style="background:${BOTH}"></i>${t(`plus de logements habités (${int(m)} communes)`, `more homes lived in (${int(m)} communes)`)}</span><span><i style="background:${PEOPLE}"></i>${t(`autant ou moins de logements habités (${int(n - m)})`, `as many or fewer homes lived in (${int(n - m)})`)}</span><span><i style="background:#d8cdb8"></i>${t('communes qui n’ont pas perdu d’habitants', 'communes that did not lose residents')}</span></p>`;
    const cv = el.querySelector('canvas'), x0 = Math.min(...D.x), x1 = Math.max(...D.x), y0 = Math.min(...D.y), y1 = Math.max(...D.y);
    const show = () => {
      const [g, w, h] = canvas(cv, Math.min(cv.clientWidth * 1.02, 720)), s = Math.min((w - 16) / (x1 - x0), (h - 16) / (y1 - y0)), ox = (w - (x1 - x0) * s) / 2, oy = (h - (y1 - y0) * s) / 2, q = Math.max(1.3, 26 * s);
      const dots = (c, keep) => { g.fillStyle = c; for (let i = 0; i < N; i++) if (keep(i)) g.fillRect(ox + (D.x[i] - x0) * s - q / 2, oy + (y1 - D.y[i]) * s - q / 2, q, q); };
      dots('#d8cdb8', (i) => !lost[i]); dots(BOTH, (i) => lost[i] && up[i]); dots(PEOPLE, (i) => lost[i] && !up[i]);
    };
    show(); redraw.set(el.closest('figure'), show);
  }

  function yours(el) {
    el.innerHTML = `<div class="al-find"><label for="al-q">${t('Une commune que vous connaissez', 'A commune you know')}</label><input id="al-q" type="text" autocomplete="off" placeholder="${t('Son nom', 'Its name')}"><ul class="al-hits" hidden></ul></div><div class="al-row">${el.parentElement.dataset.picks.split('|').map((p) => `<button type="button" data-c="${esc(p)}">${esc(p.split(',')[0])}</button>`).join('')}</div><div aria-live="polite"></div><div></div>`;
    const q = el.querySelector('input'), hits = el.querySelector('ul'), [say, out] = [...el.children].slice(2), fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[-'’ ]+/g, ' ').trim(), names = D.name.map(fold);
    const choose = (i) => {
      hits.hidden = true; q.value = ''; const p = D.pop[1][i] - D.pop[0][i], h = D.homes[1][i] - D.homes[0][i], change = (n, one, many) => { const a = Math.abs(n), w = a < 2 && (fr || a === 1) ? one : many; return n ? t(`${int(a)} ${w} de ${n < 0 ? 'moins' : 'plus'}`, `${int(a)} ${n < 0 ? 'fewer' : 'more'} ${w}`) : t(`autant ${many[0] === 'h' ? 'd’' : 'de '}${many}`, `as many ${many}`); }, short = p < 0 && Math.round(needed(i)) > D.homes[1][i];
      say.innerHTML = `<p class="al-say"><b>${esc(full(i))}.</b> ${t(`Depuis 1968${NB}: ${change(p, 'habitant', 'habitants')}, ${change(h, 'logement habité', 'logements habités')}.${short ? ` Pour loger autant de personnes qu’en 1968 avec les ménages d’aujourd’hui, il faudrait environ ${int(needed(i))} logements habités${NB}; il y en a ${int(D.homes[1][i])}.` : ''}`, `Since 1968: ${change(p, 'resident', 'residents')}, ${change(h, 'home lived in', 'homes lived in')}.${short ? ` To house as many people as in 1968 with today’s households, it would need about ${int(needed(i))} homes lived in; it has ${int(D.homes[1][i])}.` : ''}`)}</p>`;
      out.style.marginTop = '14px'; pair(out, i);
    };
    const look = () => {
      const s = fold(q.value); if (s.length < 2) { hits.hidden = true; return []; }
      const top = names.map((n, i) => [n === s ? 0 : n.startsWith(s) ? 1 : n.includes(' ' + s) ? 2 : 9, -D.pop[1][i], i]).filter((a) => a[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 6).map((a) => a[2]);
      hits.innerHTML = top.length ? top.map((i) => `<li><button type="button" data-i="${i}">${esc(full(i))}</button></li>`).join('') : `<li class="al-sub">${t('Aucune commune de ce nom dans nos données (communes habitées à chaque recensement depuis 1968).', 'No commune with this name in our data (communes lived in at every census since 1968).')}</li>`; hits.hidden = false; return top;
    };
    q.oninput = look; q.onkeydown = (e) => { if (e.key === 'Enter') { const i = look()[0]; if (i != null) choose(i); } else if (e.key === 'Escape') hits.hidden = true; };
    hits.onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) choose(+b.dataset.i); };
    el.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => choose(find(...b.dataset.c.split(','))); });
  }

  let width = innerWidth; addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; for (const f of redraw.values()) f(); } });
  fetch(figs[0].dataset.src).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
    D = d; for (const f of figs) { const el = document.createElement('div'); f.prepend(el); f.querySelector('.al-wait')?.remove(); ({ guess, france, yours })[f.dataset.view](el); }
  }).catch(() => { for (const f of figs) { const w = f.querySelector('.al-wait'); if (w) w.textContent = t('Le dessin n’a pas pu se charger. Rechargez la page pour réessayer.', 'The drawing could not load. Reload the page to try again.'); } });
})();
