// Maps of the alike-1968 post, drawn in every <figure class="al" data-view="game|france|yours" data-src="…json">.
// The data comes from tools/alike-1968-stats.py. What a reader types or picks stays in the page.
(() => {
  const figs = [...document.querySelectorAll('figure.al')]; if (!figs.length) return;
  const fr = document.documentElement.lang !== 'en', t = (f, e) => (fr ? f : e), NB = '\u00a0', R = 30, RING = 15;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const int = (n) => Math.round(n).toLocaleString(fr ? 'fr-FR' : 'en-GB'), about = (n) => int(Math.round(n / 1000) * 1000);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const UP = '#1f6aa5', DOWN = '#c03f1c', SAME = '#8d8673', INK = '#14213d';
  let D, N, T, P;

  function load(d) {
    D = d; N = d.name.length; T = d.dates.length; P = Float64Array.from(d.pop);
    for (let i = 0; i < N; i++) for (let k = 1; k < T; k++) P[i * T + k] += P[i * T + k - 1];
  }
  /** Residents at a point between two censuses (k = 0 is 1968, 8 is 2023): a straight line, for the animation only. */
  const pop = (i, k) => { const a = Math.floor(k), f = k - a; return f ? P[i * T + a] * (1 - f) + P[i * T + a + 1] * f : P[i * T + a]; };
  const km = (i, j) => Math.hypot(D.x[i] - D.x[j], D.y[i] - D.y[j]) / 10;
  const around = {};
  const near = (i) => around[i] ??= Array.from({ length: N }, (_, j) => j).filter((j) => Math.abs(D.x[i] - D.x[j]) < R * 14 && Math.abs(D.y[i] - D.y[j]) < R * 14).sort((a, b) => P[b * T] - P[a * T]);
  const ring = (i, k) => near(i).reduce((s, j) => s + (km(i, j) <= RING ? pop(j, k) : 0), 0);
  const full = (i) => `${D.name[i]} (${D.deps[D.dep[i]]})`;
  const per100 = (i) => Math.round((P[i * T + T - 1] / P[i * T]) * 100);
  const colour = (i, k) => { const r = pop(i, k) / P[i * T]; return k === 0 ? SAME : r > 1.05 ? UP : r < 0.95 ? DOWN : SAME; };

  function canvas(cv, h) {
    const w = cv.clientWidth, r = window.devicePixelRatio || 1; h ??= w; cv.style.height = `${h}px`; cv.width = w * r; cv.height = h * r;
    const g = cv.getContext('2d'); g.scale(r, r); g.fillStyle = '#f3ecdf'; g.fillRect(0, 0, w, h); return [g, w, h];
  }

  /** The surroundings of commune i at census k: one disc per commune, its area in proportion to its residents. */
  function draw(cv, i, k, named) {
    const [g, w] = canvas(cv), s = w / (2 * R), X = (j) => w / 2 + ((D.x[j] - D.x[i]) / 10) * s, Y = (j) => w / 2 - ((D.y[j] - D.y[i]) / 10) * s, rad = (j) => Math.max(0.8, Math.sqrt(pop(j, k)) * 0.0115 * s);
    for (const j of near(i)) if (j !== i) { g.globalAlpha = 0.6; g.fillStyle = colour(j, k); g.beginPath(); g.arc(X(j), Y(j), rad(j), 0, 7); g.fill(); }
    g.globalAlpha = 1; g.setLineDash([4, 4]); g.strokeStyle = '#6b6456'; g.beginPath(); g.arc(w / 2, w / 2, RING * s, 0, 7); g.stroke(); g.setLineDash([]);
    if (rad(i) > 9) { g.lineWidth = 2; g.strokeStyle = INK; g.beginPath(); g.arc(w / 2, w / 2, rad(i), 0, 7); g.stroke(); } // a large commune is a ring, so that its neighbours stay visible
    g.fillStyle = INK; g.beginPath(); g.arc(w / 2, w / 2, rad(i) > 9 ? 4 : Math.max(4, rad(i)), 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = '#fffdf8'; g.stroke();
    g.font = '600 12px Inter, system-ui, sans-serif'; g.textAlign = 'center'; const boxes = [[w / 2, w / 2, 14]];
    const label = (j, y) => {
      const tw = g.measureText(D.name[j]).width / 2 + 3, bx = Math.min(w - tw, Math.max(tw, X(j))), by = Math.min(w - 26, Math.max(14, y));
      if (tw * 2 > w * 0.7 || boxes.some((b) => Math.abs(b[0] - bx) < b[2] + tw && Math.abs(b[1] - by) < 16)) return;
      boxes.push([bx, by, tw]); g.lineWidth = 3; g.strokeStyle = '#fffdf8'; g.strokeText(D.name[j], bx, by); g.fillStyle = INK; g.fillText(D.name[j], bx, by);
    };
    if (named) { label(i, w / 2 - Math.max(4, rad(i)) - 6); for (const j of near(i).filter((j) => j !== i && X(j) > 0 && X(j) < w && Y(j) > 0 && Y(j) < w).slice(0, w < 260 ? 2 : 5)) label(j, Y(j) + 4); }
    g.textAlign = 'left'; g.fillStyle = '#6b6456'; g.font = '12px Inter, system-ui, sans-serif'; g.fillRect(10, w - 10, 10 * s, 2); g.fillText(`10${NB}km`, 10, w - 15);
    cv.setAttribute('aria-label', `${named ? full(i) : t('Commune sans nom', 'Unnamed commune')}, ${D.dates[Math.round(k)]}${t(' : ', ': ')}${about(ring(i, k))} ${t('personnes à moins de 15 km', 'people within 15 km')}`);
  }

  /** A slider over the censuses with a play button. `show(k)` redraws; returns { set, play }. */
  function time(box, show) {
    box.innerHTML = `<span class="al-year"></span><input type="range" min="0" max="${T - 1}" step="1" value="0" aria-label="${t('Recensement', 'Census')}"><button type="button">${t('Lancer', 'Play')}</button>`;
    const [year, range, button] = box.children; let id = 0, at = 0;
    const set = (k) => { at = k; const y = D.dates[Math.round(k)]; range.value = Math.round(k); range.setAttribute('aria-valuetext', y); year.textContent = y; show(k); };
    const stop = () => { cancelAnimationFrame(id); id = 0; button.textContent = t('Lancer', 'Play'); };
    const play = () => {
      stop(); if (calm) { set(T - 1); return; }
      const from = at >= T - 1 ? 0 : at, t0 = performance.now(); button.textContent = 'Pause';
      const step = (now) => { const k = Math.min(T - 1, from + Math.max(0, now - t0) / 650); set(k); if (k < T - 1) id = requestAnimationFrame(step); else stop(); };
      id = requestAnimationFrame(step);
    };
    range.oninput = () => { stop(); set(+range.value); }; button.onclick = () => { if (id) { stop(); set(Math.round(at)); } else play(); };
    set(0); return { set, play, stop };
  }

  const key = () => `<p class="al-key"><span><i style="background:${UP}"></i>${t('plus d’habitants qu’en 1968', 'more residents than in 1968')}</span><span><i style="background:${DOWN}"></i>${t('moins d’habitants', 'fewer residents')}</span><span><i style="background:${SAME}"></i>${t(`à 5${NB}% près, autant`, 'the same, within 5%')}</span></p>`;
  const card = (j) => `<div><p class="al-name" data-n="${j}"></p><canvas role="img"></canvas><p class="al-sub" data-s="${j}"></p></div>`;
  const sub = (i, k, all = true) => `<b>${int(pop(i, k))}</b> ${t('habitants', 'residents')}` + (all ? `<br>${t('dans le cercle', 'inside the circle')}${t(NB + ': ', ': ')}<b>${about(ring(i, k))}</b>` : '');

  function game(el) {
    let n = 0, mine = 0, rule = 0;
    const round = () => {
      const pair = D.pairs[n ? Math.floor(Math.random() * D.pairs.length) : 0].slice(); if (Math.random() < 0.5) pair.reverse(); n++;
      const best = pair[0] === pair.slice().sort((a, b) => P[b * T + T - 1] / P[b * T] - P[a * T + T - 1] / P[a * T])[0] ? 0 : 1, crowd = ring(pair[0], 0) > ring(pair[1], 0) ? 0 : 1;
      el.innerHTML = `<p class="chart-title">${t('Laquelle a le plus grandi entre 1968 et 2023', 'Which one grew more between 1968 and 2023')}${t(NB + '?', '?')}</p><div class="al-pair">${pair.map((_, j) => card(j).replace('</p></div>', `</p><button type="button" data-p="${j}">${t('Celle-ci', 'This one')}</button></div>`)).join('')}</div><div class="al-row" hidden></div><div aria-live="polite"></div>`;
      const cvs = [...el.querySelectorAll('canvas')], out = el.lastElementChild; let k = 0, named = false;
      const show = (v) => { k = v; pair.forEach((i, j) => { draw(cvs[j], i, k, named); el.querySelector(`[data-n="${j}"]`).textContent = named ? full(i) : `${t('Commune', 'Commune')} ${'AB'[j]}`; el.querySelector(`[data-s="${j}"]`).innerHTML = sub(i, k, named); }); };
      show(0); redraw.set(el, () => show(k));
      el.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => {
        const p = +b.dataset.p, a = pair[best], c = pair[1 - best]; mine += p === best; rule += crowd === best; named = true; el.querySelectorAll('[data-p]').forEach((x) => { x.hidden = true; });
        out.innerHTML = `<p class="al-say"><b>${p === best ? t('Oui', 'Yes') : t('Non', 'No')}.</b> ${t(`Pour 100 habitants en 1968, ${esc(D.name[a])} en a ${per100(a)} en 2023, et ${esc(D.name[c])} ${per100(c)}.`, `For each 100 residents in 1968, ${esc(D.name[a])} has ${per100(a)} in 2023, and ${esc(D.name[c])} ${per100(c)}.`)}</p>` +
          (n >= 5 ? `<p class="al-sub">${t(`Vous : ${mine} sur ${n}. En choisissant toujours le cercle le plus peuplé : ${rule} sur ${n}.`, `You: ${mine} out of ${n}. Always choosing the more populated circle: ${rule} out of ${n}.`)}</p>` : `<p class="al-sub">${t(`Vous : ${mine} sur ${n}.`, `You: ${mine} out of ${n}.`)}</p>`) +
          `${key()}<div class="al-row"><button type="button" class="al-main">${t('Une autre paire', 'Another pair')}</button></div>`;
        const bar = el.querySelector('.al-row'); bar.hidden = false; const clock = time(bar, show); out.querySelector('.al-main').onclick = () => { clock.stop(); round(); }; clock.play();
      }; });
    };
    round();
  }

  function france(el) {
    el.innerHTML = `<p class="chart-title">${t('Chaque commune, comparée à elle-même en 1968', 'Every commune, compared with itself in 1968')}</p><canvas role="img"></canvas><div class="al-row"></div><p class="al-say"></p>${key()}`;
    const [cv, bar, say] = [el.querySelector('canvas'), el.querySelector('.al-row'), el.querySelector('.al-say')]; let k = 0;
    const x0 = Math.min(...D.x), x1 = Math.max(...D.x), y0 = Math.min(...D.y), y1 = Math.max(...D.y);
    const show = (v) => {
      k = v; const wide = cv.clientWidth, [g, w, h] = canvas(cv, Math.min(wide * 1.02, 720)), s = Math.min((w - 16) / (x1 - x0), (h - 16) / (y1 - y0)), ox = (w - (x1 - x0) * s) / 2, oy = (h - (y1 - y0) * s) / 2, q = Math.max(1.3, 26 * s);
      let less = 0; const groups = { [SAME]: [], [DOWN]: [], [UP]: [] };
      for (let i = 0; i < N; i++) { groups[colour(i, k)].push(i); less += pop(i, k) < P[i * T]; }
      for (const [c, list] of Object.entries(groups)) { g.fillStyle = c; g.globalAlpha = c === SAME ? 0.45 : 0.85; for (const i of list) g.fillRect(ox + (D.x[i] - x0) * s - q / 2, oy + (y1 - D.y[i]) * s - q / 2, q, q); }
      const pct = Math.round((less / N) * 100), y = D.dates[Math.round(k)];
      say.innerHTML = k === 0 ? t('1968, le point de départ.', '1968, the starting point.') : t(`En ${y}, <b>${pct}${NB}%</b> des communes ont moins d’habitants qu’en 1968.`, `In ${y}, <b>${pct}%</b> of communes have fewer residents than in 1968.`);
      cv.setAttribute('aria-label', `${t('Carte de France', 'Map of France')}, ${say.textContent}`);
    };
    const clock = time(bar, show); redraw.set(el, () => show(k));
    if (!calm) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); clock.play(); } }, { threshold: 0.6 }).observe(cv);
  }

  function yours(el) {
    el.innerHTML = `<div class="al-find"><label for="al-q">${t('Une commune que vous connaissez', 'A commune you know')}</label><input id="al-q" type="text" autocomplete="off" placeholder="${t('Son nom', 'Its name')}"><ul class="al-hits" hidden></ul></div><div class="al-row">${(el.parentElement.dataset.picks ?? '').split('|').map((p) => `<button type="button" data-c="${esc(p)}">${esc(p.split(',')[0])}</button>`).join('')}</div><div class="al-out"></div>`;
    const q = el.querySelector('input'), hits = el.querySelector('ul'), out = el.querySelector('.al-out'), fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[-'’ ]+/g, ' ').trim(), names = D.name.map(fold); let clock;
    const choose = (i) => {
      clock?.stop(); hits.hidden = true; q.value = ''; const j = D.twin[i], list = j == null ? [i] : [i, j];
      const words = (n) => t(`Pour 100 habitants en 1968, ${esc(D.name[n])} en a ${per100(n)} en 2023.`, `For each 100 residents in 1968, ${esc(D.name[n])} has ${per100(n)} in 2023.`);
      out.innerHTML = `<div class="${list.length > 1 ? 'al-pair' : 'al-one'}" style="margin-top:18px">${list.map((_, n) => card(n)).join('')}</div><div class="al-row"></div><p class="al-say">${j == null ? words(i) : t(`En 1968, parmi les communes de taille proche, celle qui ressemblait le plus à ${esc(D.name[i])} était ${esc(full(j))}, par les logements, les métiers et les âges. ${words(i)} ${esc(D.name[j])}, ${per100(j)}.`, `In 1968, among communes of about the same size, the one most like ${esc(D.name[i])} was ${esc(full(j))}, by housing, occupations and ages. ${words(i)} ${esc(D.name[j])} has ${per100(j)}.`)}</p>${j == null ? `<p class="al-sub">${P[i * T] < 2000 ? t(`Elle comptait moins de 2${NB}000 habitants en 1968 : nous ne lui cherchons pas de commune semblable.`, 'It had fewer than 2,000 residents in 1968, so we do not look for a similar commune.') : t('Nous n’avons pas de commune comparable : aucune n’avait une taille proche, ou des données de 1968 manquent.', 'We have no comparable commune: none was of about the same size, or data for 1968 is missing.')}</p>` : ''}${key()}`;
      const cvs = [...out.querySelectorAll('canvas')]; let k = 0;
      const show = (v) => { k = v; list.forEach((c, n) => { draw(cvs[n], c, k, true); out.querySelector(`[data-n="${n}"]`).textContent = full(c); out.querySelector(`[data-s="${n}"]`).innerHTML = sub(c, k); }); };
      clock = time(out.querySelector('.al-row'), show); redraw.set(el, () => show(k)); clock.play();
    };
    const find = () => {
      const s = fold(q.value); if (s.length < 2) { hits.hidden = true; return []; }
      const top = names.map((n, i) => [n === s ? 0 : n.startsWith(s) ? 1 : n.includes(' ' + s) ? 2 : 9, -P[i * T + T - 1], i]).filter((a) => a[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 6).map((a) => a[2]);
      hits.innerHTML = top.length ? top.map((i) => `<li><button type="button" data-i="${i}">${esc(full(i))}</button></li>`).join('') : `<li class="al-sub">${t('Aucune commune de France métropolitaine ne porte ce nom.', 'No commune in mainland France or Corsica has this name.')}</li>`; hits.hidden = false; return top;
    };
    q.oninput = find; q.onkeydown = (e) => { if (e.key === 'Enter') { const i = find()[0]; if (i != null) choose(i); } else if (e.key === 'Escape') hits.hidden = true; };
    hits.onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) choose(+b.dataset.i); };
    const pick = (c) => { const [n, dep] = c.split(','); choose(D.name.findIndex((x, i) => x === n && D.dep[i] === dep)); }, all = [...el.querySelectorAll('[data-c]')];
    all.forEach((b) => { b.onclick = () => pick(b.dataset.c); });
  }

  const redraw = new Map(); let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; for (const f of redraw.values()) f(); } });
  fetch(figs[0].dataset.src).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
    load(d); for (const f of figs) { const el = document.createElement('div'); f.prepend(el); f.querySelector('.al-wait')?.remove(); ({ game, france, yours })[f.dataset.view](el); }
  }).catch(() => { for (const f of figs) { const w = f.querySelector('.al-wait'); if (w) w.textContent = t('La carte n’a pas pu se charger. Rechargez la page pour réessayer.', 'The map could not load. Reload the page to try again.'); } });
})();
