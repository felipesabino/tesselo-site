// Live figures of the coach-morning post. Fills every <figure class="cm" data-view="…"> from one shared set of
// assumptions, so a change in one figure updates them all. The calculation is coach-engine.js; the data comes from
// tools/coach-morning-stats.mjs. A page can inline the data as <script type="application/json" id="cm-data-57">.
(() => {
  const { BASE, run, reached, obstacle, nearest, away } = window.CoachMorning;
  const fr = document.documentElement.lang !== 'en', t = (f, e) => (fr ? f : e);
  const NB = '\u00a0', figs = [...document.querySelectorAll('figure.cm')];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const int = (n) => Math.round(n).toLocaleString(fr ? 'fr-FR' : 'en-GB');
  const pct = (a, b) => `${b ? Math.round((100 * a) / b) : 0}${fr ? NB : ''}%`;
  const two = (n) => String(n).padStart(2, '0');
  const clock = (m) => (fr ? `${Math.floor(m / 60)}${NB}h${m % 60 ? NB + two(m % 60) : ''}` : `${Math.floor(m / 60)}:${two(m % 60)}`);
  const span = (m) => (m < 60 ? `${m}${NB}min` : `${Math.floor(m / 60)}${NB}h${m % 60 ? NB + two(m % 60) : ''}`);
  const people = (n) => `${int(n)} ${Math.round(n) > 1 ? t('personnes', 'people') : t('personne', Math.round(n) === 1 ? 'person' : 'people')}`;

  const data = {}, refs = {};
  const S = { ...BASE, dep: '57' };
  const PLACE = { 57: 'Moselle', 29: 'Finistère' };
  const pick = { pair: ['Farschviller', 'Henriville'], map: { 57: 'Henriville', 29: null }, move: 0, by: 60 };

  // ---- Controls. Each figure shows the ones that matter for its claim; all of them change S.
  const RANGE = {
    leave: [360, 540, 15, t('Partir de chez soi à partir de', 'Leave home from'), clock],
    home: [660, 780, 15, t('Être de retour à', 'Be home by'), clock],
    errand: [60, 180, 15, t('Temps sur place, au moins', 'Time there, at least'), span],
    walk: [10, 30, 5, t('Marche jusqu’à l’arrêt', 'Walk to the stop'), span],
  };
  const CHOICE = {
    dep: [t('Département', 'Département'), [['57', 'Moselle'], ['29', 'Finistère']]],
    day: [t('Mercredi', 'Wednesday'), [['term', t('d’école', 'in term')], ['holiday', t('de vacances', 'in the holidays')]]],
    radius: [t('Arrêt à moins de', 'Stop within'), [[300, `300${NB}m`], [400, `400${NB}m`], [500, `500${NB}m`]]],
  };
  const PRESETS = [
    [{}, t('Matinée de l’article', 'The article’s morning')],
    [{ leave: 405 }, t(`Partir à 6${NB}h${NB}45`, 'Leave at 6:45')],
    [{ home: 780 }, t(`Rentrer à 13${NB}h`, 'Home by 13:00')],
    [{ errand: 60 }, t('Une heure sur place', 'One hour there')],
    [{ walk: 20, radius: 300, errand: 120 }, t('Marche plus lente', 'Slower walk')],
  ];
  const KEYS = ['day', 'leave', 'home', 'walk', 'radius', 'errand'];
  const changed = () => KEYS.some((k) => S[k] !== BASE[k]);
  const isPreset = (p) => KEYS.every((k) => S[k] === ({ ...BASE, ...p })[k]);
  const settings = (view) => [
    PLACE[view === 'pair' ? '57' : S.dep] + (view === 'deadline' ? '' : `, ${S.day === 'term' ? t('mercredi d’école', 'school Wednesday') : t('mercredi de vacances', 'holiday Wednesday')}`),
    t(`départ dès ${clock(S.leave)}`, `leave from ${clock(S.leave)}`), t(`retour à ${clock(S.home)}`, `home by ${clock(S.home)}`),
    t(`${span(S.errand)} sur place`, `${span(S.errand)} there`), t(`${span(S.walk)} de marche`, `${span(S.walk)} walk`),
    t(`arrêt à moins de ${S.radius}${NB}m`, `stop within ${S.radius}${NB}m`),
  ].join(' · ');

  function controls(keys) {
    return keys.map((k) => {
      if (RANGE[k]) {
        const [lo, hi, step, label] = RANGE[k];
        return `<label class="cm-range"><span>${label} <output data-out="${k}"></output></span><input type="range" data-key="${k}" min="${lo}" max="${hi}" step="${step}"></label>`;
      }
      const [label, items] = CHOICE[k];
      return `<div class="cm-choice" role="group" aria-label="${label}"><span>${label}</span>${items.map(([v, n]) => `<button type="button" data-choice="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
    }).join('');
  }

  // ---- Drawing helpers
  const svg = (w, h, label, body) => `<svg viewBox="0 0 ${w} ${h}" style="height:${h}px" role="img" aria-label="${esc(label)}">${body}</svg>`;
  // Rows: [label, value, article's value]. The pale outline is the article's value, when it differs.
  function bars(rows, w, label) {
    const max = Math.max(1, ...rows.flatMap((r) => [r[1], r[2] ?? 0])), stacked = w < 560;
    const L = stacked ? 0 : Math.max(...rows.map((r) => r[0].length)) * 6.7 + 12, R = 56, rowH = stacked ? 46 : 30;
    const x = (v) => (v / max) * (w - L - R);
    return svg(w, rows.length * rowH, `${label}. ${rows.map((r) => `${r[0]}: ${int(r[1])}`).join('. ')}`, rows.map(([name, v, ref], i) => {
      const y = i * rowH + (stacked ? 20 : 5), moved = ref != null && Math.round(ref) !== Math.round(v);
      return `<text x="${stacked ? 0 : L - 8}" y="${stacked ? y - 6 : y + 13}" text-anchor="${stacked ? 'start' : 'end'}">${esc(name)}</text>`
        + `<rect x="${L}" y="${y}" width="${Math.max(1, x(v))}" height="18" rx="2" fill="var(--accent)"><title>${esc(name)}: ${int(v)}</title></rect>`
        + (moved ? `<rect class="cm-ref" x="${L}" y="${y - 2}" width="${Math.max(1, x(ref))}" height="22" rx="3"><title>${t('Dans l’article', 'In the article')}: ${int(ref)}</title></rect>` : '')
        + `<text x="${L + Math.max(x(v), moved ? x(ref) : 0) + 6}" y="${y + 13}">${int(v)}</text>`;
    }).join(''));
  }
  const refKey = () => (changed() ? `<p class="cm-key"><i class="cm-refkey"></i>${t('Contour : la matinée de l’article', 'Outline: the article’s morning')}</p>` : '');

  // ---- One commune's coach morning: the trip that works, or the one that comes closest.
  const COL = { walk: '#8d8673', wait: '#dcc88f', coach: 'var(--indep)', there: 'var(--good)', off: '#c9c0ae' };
  const TRIP_KEY = `<p class="cm-key">${[['walk', t('Marche', 'Walk')], ['coach', t('Car', 'Coach')], ['wait', t('Attente de l’ouverture', 'Wait for opening')], ['there', t('Temps sur place', 'Time there')]].map(([k, n]) => `<span><i style="background:${COL[k]}"></i>${n}</span>`).join('')}<span><i class="cm-band"></i>${t('Votre matinée', 'Your morning')}</span></p>`;
  function trip(dep, name, w) {
    const d = data[dep], i = d.communes.findIndex((c) => c[0] === name), mine = d.groups.filter((g) => g[0] === i);
    const c = { ...S };
    const ok = mine.reduce((s, q) => s + (reached(q, d.opts, c) === 3 ? q[3] : 0), 0), all = d.communes[i][3];
    // The largest group with a trip that fits; else the largest with any published round trip; else the largest.
    const rank = (q) => (reached(q, d.opts, c) === 3 ? (ok >= 0.5 ? 2 : -1) : nearest(q, d.opts, c) ? 1 : 0);
    const g = mine.filter((q) => q[2]).map((q) => [q, rank(q)]).sort((a, b) => b[1] - a[1] || b[0][3] - a[0][3])[0][0], n = nearest(g, d.opts, c);
    const x = (m) => 4 + ((m - 345) / 450) * (w - 8);
    let s = `<rect x="${x(c.leave)}" y="0" width="${x(c.home) - x(c.leave)}" height="48" class="cm-bandrect"/>`;
    for (let h = 360; h <= 780; h += 60) s += `<path class="cm-grid" d="M${x(h)} 0V48"/><text class="cm-tick" x="${x(h)}" y="63" text-anchor="middle">${Math.floor(h / 60)}${fr ? `${NB}h` : ':00'}</text>`;
    let say = t(`Aucun aller-retour direct trouvé entre 6${NB}h${NB}10 et 12${NB}h${NB}50.`, 'No direct round trip found between 6:10 and 12:50.');
    if (n) {
      const [b, r, l, f] = n.trip, open = Math.min(l, Math.max(r, c.open));
      s += [['walk', b - c.walk, b], ['coach', b, r], ['wait', r, open], ['there', open, l], ['coach', l, f], ['walk', f, f + c.walk]].filter(([, p, q]) => q > p)
        .map(([k, p, q]) => `<rect x="${x(p)}" y="12" width="${Math.max(2, x(q) - x(p) - 1)}" height="24" rx="2" fill="${k === 'there' && n.cost ? COL.off : COL[k]}"><title>${{ walk: t('Marche', 'Walk'), coach: t('Car', 'Coach'), wait: t('Attente', 'Wait'), there: t('Sur place', 'There') }[k]}, ${clock(p)} – ${clock(q)}</title></rect>`).join('');
      say = n.cost
        ? `<b class="cm-no">${t('Ne convient pas :', 'Does not fit:')}</b> ${[
          n.early && t(`le car part ${span(n.early)} trop tôt`, `the coach leaves ${span(n.early)} too early`), n.short && t(`il manque ${span(n.short)} sur place`, `the time there is ${span(n.short)} short`),
          n.late && t(`le retour arrive ${span(n.late)} trop tard`, `the return is ${span(n.late)} too late`), n.far && t('l’arrêt est trop loin', 'the stop is too far'),
          n.booking && t('il faut réserver ou prendre un car scolaire mixte', 'it takes a booking or a mixed school coach')].filter(Boolean).join(t(' et ', ' and '))}.`
        : `<b class="cm-yes">${t('Possible :', 'Possible:')}</b> ${t(`${span(f - b + 2 * c.walk)} hors de chez soi, dont ${span(l - open)} sur place.`, `${span(f - b + 2 * c.walk)} away from home, with ${span(l - open)} there.`)}`;
    }
    return `<div class="cm-trip"><p><b>${esc(name)}</b> · ${t(`${people(ok)} sur ${int(all)} ${Math.round(ok) > 1 ? 'ont' : 'a'} un trajet qui convient`, `${int(ok)} of ${int(all)} people ${Math.round(ok) === 1 ? 'has' : 'have'} a trip that fits`)}</p>${svg(w, 68, `${name}: ${say.replace(/<[^>]*>/g, '')}`, s)}<p class="cm-say">${say}</p></div>`;
  }
  const names = (dep) => data[dep].communes.slice(0, -1).map((c) => c[0]).sort((a, b) => a.localeCompare(b, 'fr'));
  const select = (id, dep, on, label) => `<label class="cm-select"><span>${label}</span><select data-select="${id}">${names(dep).map((n) => `<option${n === on ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;

  // ---- The figures: [controls, draw(width)]
  const now = () => run(data[S.dep], S).all, ref = () => (refs[S.dep] ??= { all: run(data[S.dep], BASE).all, why: why(BASE) });
  function why(c) {
    const d = data[S.dep], by = {};
    for (const g of d.groups) if (g[2] && g[2] <= c.radius) { const k = obstacle(g, d.opts, c); if (k) by[k] = (by[k] ?? 0) + g[3]; }
    return by;
  }
  const VIEWS = {
    pair: [['leave', 'home'], (w) => `<div class="cm-selects">${select('pair0', '57', pick.pair[0], t('Première commune', 'First commune'))}${select('pair1', '57', pick.pair[1], t('Seconde commune', 'Second commune'))}</div>${trip('57', pick.pair[0], w)}${trip('57', pick.pair[1], w)}${TRIP_KEY}`],

    funnel: [['leave', 'home', 'errand', 'walk', 'radius', 'day', 'dep'], (w) => {
      const n = now(), r = ref().all, diff = Math.round(n[3]) - Math.round(r[3]);
      const labels = [t(`À plus de 1${NB}km des deux services`, `Over 1${NB}km from both services`), t(`Arrêt de car à moins de ${S.radius}${NB}m`, `Coach stop within ${S.radius}${NB}m`), t('Un car arrive à temps', 'A coach arrives in time'), t(`Un car ramène aussi avant ${S.home === 720 ? 'midi' : clock(S.home)}`, `A coach also returns by ${S.home === 720 ? 'noon' : clock(S.home)}`)];
      return `<p class="cm-big"><b>${people(n[3])}</b> ${t('sur', 'of')} ${int(n[1])} ${t(`près d’un arrêt, soit ${pct(n[3], n[1])}`, `near a stop, or ${pct(n[3], n[1])}`)}${changed() ? `. <span>${diff ? `${diff > 0 ? '+' : '−'}${int(Math.abs(diff))} ${t('par rapport à l’article', 'compared with the article')}` : t('Aucun changement par rapport à l’article', 'No change from the article')}</span>` : ''}</p>${bars(labels.map((x, i) => [x, n[i], r[i]]), w, t('Personnes pour qui chaque étape est possible', 'People for whom each step is possible'))}${refKey()}`;
    }],

    map: [['leave', 'home', 'dep'], (w) => {
      const d = data[S.dep], done = run(d, S).communes, [x0, y0, x1, y1] = d.outline.box;
      const W = Math.min(w, 760), k = W / (x1 - x0 + 8), H = (y1 - y0 + 8) * k, X = (x) => (x - x0 + 4) * k, Y = (y) => (y - y0 + 4) * k;
      pick.map[S.dep] ??= names(S.dep)[0];
      const list = d.communes.slice(0, -1).map((c, i) => { const s = done[i] / d.groups.reduce((a, g) => a + (g[0] === i && g[2] ? g[3] : 0), 0); return [c, done[i], s <= 0.05 ? 0 : s >= 0.8 ? 2 : 1]; });
      const counts = [0, 1, 2].map((b) => list.filter((x) => x[2] === b).length);
      const style = ['fill="var(--surface)" stroke="#b3261e" stroke-width="2.5"', 'fill="var(--gold)" stroke="var(--ink)" stroke-width="1"', 'fill="var(--indep)" stroke="var(--surface)" stroke-width="1"'];
      const body = `<g transform="translate(${X(0)} ${Y(0)}) scale(${k})"><path d="${d.outline.path}" class="cm-land"/></g>`
        + list.map(([[n, x, y, all], ok, b]) => `<circle data-commune="${esc(n)}" cx="${X(x)}" cy="${Y(y)}" r="${(Math.sqrt(all / 60) * (W < 500 ? 3.4 : 5.5)).toFixed(1)}" ${style[b]}><title>${esc(n)}: ${int(ok)} ${t('sur', 'of')} ${int(all)}</title></circle>`).join('')
        + list.filter(([c]) => c[0] === pick.map[S.dep]).map(([[, x, y, all]]) => `<circle class="cm-on" cx="${X(x)}" cy="${Y(y)}" r="${Math.sqrt(all / 60) * (W < 500 ? 3.4 : 5.5) + 4}"/>`).join('')
        + d.cities.map(([n, x, y]) => `<text class="cm-city" x="${X(x)}" y="${Y(y)}" text-anchor="middle">${n}</text>`).join('');
      const legend = [t(`au plus 5${NB}% ont un trajet`, 'at most 5% have a trip'), t(`entre 5 et 80${NB}%`, 'between 5 and 80%'), t(`au moins 80${NB}%`, 'at least 80%')];
      return `<div class="cm-map" style="max-width:${W}px">${svg(W, H, t('Communes selon la part d’habitants qui ont un trajet', 'Communes by share of residents with a trip'), body)}</div><p class="cm-key cm-counts">${counts.map((n, i) => `<span><i class="cm-dot cm-dot${i}"></i><b>${n}</b> ${n > 1 ? 'communes' : 'commune'}, ${legend[i]}</span>`).join('')}</p>`
        + `<div class="cm-selects">${select('map', S.dep, pick.map[S.dep], t('Voir la matinée de', 'See the morning of'))}</div>${trip(S.dep, pick.map[S.dep], w)}${TRIP_KEY}`;
    }],

    why: [['leave', 'home', 'errand'], (w) => {
      const by = why(S), r = ref().why, sum = (o, ks) => ks.reduce((s, k) => s + (o[k] ?? 0), 0);
      const ROWS = [[['noback'], t('Un car y mène, aucun ne ramène à temps', 'A coach goes, none returns in time')], [['nothere'], t('Aucun car direct n’y mène à temps', 'No direct coach gets there in time')],
        [['home'], t(`Rentrer à 13${NB}h suffirait`, 'Being home by 13:00 would be enough')], [['school'], t('Il faudrait au moins un car scolaire mixte', 'It would take at least a mixed school coach')],
        [['leave'], t(`Partir à 6${NB}h suffirait`, 'Leaving at 6:00 would be enough')], [['errand'], t('Une heure sur place suffirait', 'One hour there would be enough')], [['several', 'any', 'radius', 'walk', 'grade', 'open'], t('Autres cas', 'Other cases')]];
      const rows = ROWS.map(([ks, n]) => [n, sum(by, ks), sum(r, ks)]).filter((x) => x[1] >= 0.5 || x[2] >= 0.5), left = sum(by, Object.keys(by));
      return `<p class="cm-big"><b>${people(left)}</b> ${t('près d’un arrêt et sans trajet qui convient', 'near a stop with no trip that fits')}</p>${bars(rows, w, t('Ce qui manque', 'What is missing'))}${refKey()}`;
    }],

    deadline: [['home', 'errand', 'leave'], (w) => {
      const at = Array.from({ length: 9 }, (_, i) => 660 + i * 15), H = 240, L = 46, R = 16, T = 24, B = 26;
      const lines = [['term', 'var(--accent)', ''], ['holiday', 'var(--indep)', '6 4']].map(([day, c, dash]) => [at.map((home) => run(data[S.dep], { ...S, day, home }).all[3]), c, dash]);
      const top = Math.max(100, Math.ceil(Math.max(...lines.flatMap((l) => l[0])) / 500) * 500), x = (m) => L + ((m - 660) / 120) * (w - L - R), y = (v) => T + (1 - v / top) * (H - T - B), i = at.indexOf(S.home);
      let s = [0, top / 2, top].map((v) => `<path class="cm-grid" d="M${L} ${y(v)}H${w - R}"/><text class="cm-tick" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${int(v)}</text>`).join('');
      s += at.filter((_, j) => j % (w < 480 ? 4 : 2) === 0).map((m) => `<text class="cm-tick" x="${x(m)}" y="${H - 6}" text-anchor="middle">${clock(m)}</text>`).join('') + `<path class="cm-cursor" d="M${x(S.home)} ${T - 6}V${H - B}"/>`;
      s += lines.map(([v, c, dash]) => `<polyline points="${v.map((n, j) => `${x(at[j])},${y(n)}`).join(' ')}" stroke="${c}" stroke-dasharray="${dash}"/>${v.map((n, j) => `<circle cx="${x(at[j])}" cy="${y(n)}" r="${j === i ? 5 : 3}" fill="${c}"><title>${clock(at[j])}: ${int(n)}</title></circle>`).join('')}`).join('');
      return `<p class="cm-big">${t(`Retour à ${clock(S.home)} :`, `Home by ${clock(S.home)}:`)} <b>${people(lines[0][0][i])}</b> ${t('un mercredi d’école', 'on a school Wednesday')}, <b>${int(lines[1][0][i])}</b> ${t('pendant les vacances', 'in the holidays')}</p>${svg(w, H, t('Personnes avec un trajet selon l’heure du retour', 'People with a trip by return deadline'), s)}<p class="cm-key"><span><i class="cm-line"></i>${t('20 janvier 2027, école', '20 January 2027, term')}</span><span><i class="cm-line cm-dash"></i>${t('24 février 2027, vacances', '24 February 2027, holidays')}</span></p>`;
    }],

    cost: [['errand', 'home', 'leave'], (w) => {
      const d = data[S.dep], v = d.groups.map((g) => [away(g, d.opts, S), g[3]]).filter((x) => x[0] !== null).sort((a, b) => a[0] - b[0]), total = v.reduce((s, x) => s + x[1], 0);
      if (total < 0.5) return `<p class="cm-big">${t('Personne n’a de trajet avec ces réglages.', 'Nobody has a trip with these settings.')}</p>`;
      let left = total / 2; const mid = v.find((x) => (left -= x[1]) <= 1e-9)[0];
      const lo = Math.floor(v[0][0] / 30), hi = Math.floor(v.at(-1)[0] / 30), bins = Array(hi - lo + 1).fill(0);
      for (const [m, n] of v) bins[Math.floor(m / 30) - lo] += n;
      const H = 190, bw = (w - 8) / bins.length, max = Math.max(...bins), at = 4 + (mid / 30 - lo) * bw;
      const s = bins.map((n, i) => { const h = (n / max) * 120; return `<rect x="${4 + i * bw + 1}" y="${160 - h}" width="${Math.max(1, bw - 2)}" height="${h}" rx="2" fill="var(--accent)"><title>${span((lo + i) * 30)} – ${span((lo + i + 1) * 30)}: ${int(n)}</title></rect>${n >= 0.5 && bw > 30 ? `<text x="${4 + (i + 0.5) * bw}" y="${155 - h}" text-anchor="middle">${int(n)}</text>` : ''}${i && (i + lo) % 2 === 0 ? `<text class="cm-tick" x="${4 + i * bw}" y="178" text-anchor="middle">${span((lo + i) * 30)}</text>` : ''}`; }).join('') + `<path class="cm-cursor" d="M${at} 18V160"/>`;
      return `<p class="cm-big">${t(`La moitié des ${people(total)} doit compter au moins`, `Half of the ${people(total)} must allow at least`)} <b>${span(mid)}</b> ${t(`pour ${span(S.errand)} sur place`, `for ${span(S.errand)} there`)}</p>${svg(w, H, t('Personnes selon la durée de la sortie la plus courte', 'People by length of the shortest outing'), s)}<p class="cm-key">${t('Trait : la moitié est à gauche, la moitié à droite', 'Line: half are to the left, half to the right')}</p>`;
    }],

    move: [[], (w) => {
      const sweep = data[57].moves[pick.move], max = Math.max(...sweep.map((x) => x[1])), bw = (w - 8) / sweep.length, H = 170, gain = sweep.find((x) => x[0] === -pick.by)[1];
      const s = sweep.map(([m, g], i) => { const h = Math.max(1, (g / max) * 115), on = -m === pick.by; return `<rect x="${4 + i * bw + 1}" y="${142 - h}" width="${bw - 2}" height="${h}" rx="2" fill="${on ? 'var(--accent)' : COL.off}"><title>${-m} min: ${int(g)}</title></rect>${on ? `<text x="${4 + (i + 0.5) * bw}" y="${136 - h}" text-anchor="middle">${int(g)}</text>` : ''}${i % 3 === 0 ? `<text class="cm-tick" x="${4 + (i + 0.5) * bw}" y="160" text-anchor="middle">${-m}</text>` : ''}`; }).join('');
      return `<p class="cm-big"><b>${people(gain)}</b> ${t(Math.round(gain) > 1 ? 'gagneraient un trajet possible' : 'gagnerait un trajet possible', 'would gain a possible trip')}</p>${svg(w, H, t('Personnes gagnées selon l’avance du car', 'People gained by minutes earlier'), s)}<p class="cm-key">${t('Minutes d’avance sur l’horaire publié', 'Minutes earlier than published')}</p>`;
    }],
  };

  const COACH = [t(`Rombas, 12${NB}h${NB}10, ligne 57R048`, 'Rombas, 12:10, line 57R048'), t(`Rombas, 12${NB}h${NB}05, ligne 57R050`, 'Rombas, 12:05, line 57R050'), t(`Bitche, 12${NB}h${NB}10, ligne 57R105`, 'Bitche, 12:10, line 57R105'), t(`Metz, 11${NB}h${NB}15, ligne 57R001`, 'Metz, 11:15, line 57R001')];
  const MOVE = () => `<div class="cm-controls"><label class="cm-select"><span>${t('Car de retour', 'Coach home')}</span><select data-select="move">${COACH.map((n, i) => `<option value="${i}"${i === pick.move ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label class="cm-range"><span>${t('Avancer le départ de', 'Leave earlier by')} <output data-byout></output></span><input type="range" data-by min="0" max="60" step="5" value="${pick.by}"></label></div>`;

  // ---- Page
  // One status line, read once the reader stops, in the figure being used.
  let speaking = 0;
  const announce = (fig) => { clearTimeout(speaking); speaking = setTimeout(() => { fig.querySelector('.cm-live').textContent = fig.querySelector('.cm-big, .cm-counts')?.textContent ?? [...fig.querySelectorAll('.cm-trip p')].map((p) => p.textContent).join(' '); }, 700); };
  let queued = 0;
  const redraw = () => { queued ||= requestAnimationFrame(() => { queued = 0; figs.forEach(draw); }); };
  function draw(fig) {
    const out = fig.querySelector('.cm-out'), [keys, view] = VIEWS[fig.dataset.view], focus = document.activeElement;
    const inside = out.contains(focus) && focus.dataset.select && `[data-select="${focus.dataset.select}"]`;
    out.innerHTML = view(Math.max(260, out.clientWidth));
    if (inside) out.querySelector(inside)?.focus();
    const by = fig.querySelector('[data-byout]');
    if (by) { by.textContent = `${pick.by}${NB}min`; fig.querySelector('[data-by]').setAttribute('aria-valuetext', by.textContent); }
    for (const k of keys) {
      const input = fig.querySelector(`[data-key="${k}"]`);
      if (input) { input.value = S[k]; const v = RANGE[k][4](S[k]); fig.querySelector(`[data-out="${k}"]`).textContent = v; input.setAttribute('aria-valuetext', v); }
      fig.querySelectorAll(`[data-choice="${k}"]`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === String(S[k])));
    }
    fig.querySelectorAll('[data-preset]').forEach((b) => b.setAttribute('aria-pressed', isPreset(PRESETS[b.dataset.preset][0])));
    const line = fig.querySelector('.cm-settings');
    if (line) { line.hidden = !changed() && S.dep === '57'; line.querySelector('span').textContent = settings(fig.dataset.view); }
  }
  async function load(dep) {
    if (data[dep]) return;
    const inline = document.getElementById(`cm-data-${dep}`);
    data[dep] = inline ? JSON.parse(inline.textContent) : await fetch(`${figs[0].dataset.src}${dep}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  async function set(change) {
    try { if (change.dep) await load(change.dep); } catch {
      // Keep the département already shown, and say why.
      document.querySelectorAll('.cm-choice [data-v="29"]').forEach((b) => { b.disabled = true; b.title = b.textContent = t('Finistère : données non chargées', 'Finistère: data could not be loaded'); });
      return;
    }
    Object.assign(S, change);
    redraw();
  }

  for (const fig of figs) {
    const box = document.createElement('div'), [keys] = VIEWS[fig.dataset.view];
    box.className = 'cm-box';
    box.innerHTML = (fig.dataset.view === 'funnel' ? `<div class="cm-presets" role="group" aria-label="${t('Matinées à essayer', 'Mornings to try')}">${PRESETS.map(([, n], i) => `<button type="button" data-preset="${i}">${n}</button>`).join('')}</div>` : '')
      + (keys.length ? `<div class="cm-controls">${controls(keys)}</div>` : MOVE()) + `<div class="cm-out"><p class="note">${t('Chargement…', 'Loading…')}</p></div>`
      + (keys.length ? `<p class="cm-settings note"><span></span> <button type="button" data-reset>${t('Revenir à la matinée de l’article', 'Back to the article’s morning')}</button></p>` : '');
    box.innerHTML += '<p class="cm-live" role="status"></p>';
    fig.querySelector('figcaption').before(box);
    for (const type of ['input', 'change', 'click']) box.addEventListener(type, () => announce(fig));
    box.addEventListener('input', (e) => {
      const { key } = e.target.dataset;
      if (key) set({ [key]: +e.target.value });
      else if ('by' in e.target.dataset) { pick.by = +e.target.value; draw(fig); }
    });
    box.addEventListener('change', (e) => {
      const id = e.target.dataset.select, v = e.target.value;
      if (!id) return;
      if (id === 'move') pick.move = +v; else if (id === 'map') pick.map[S.dep] = v; else pick.pair[+id.at(-1)] = v;
      draw(fig);
    });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button, [data-commune]');
      if (!b) return;
      if (b.dataset.commune) { pick.map[S.dep] = b.dataset.commune; draw(fig); }
      else if (b.dataset.preset) set({ ...BASE, ...PRESETS[b.dataset.preset][0] });
      else if ('reset' in b.dataset) { set({ ...BASE, dep: '57' }); fig.querySelector('.cm-controls :is(input, button)').focus(); }
      else if (b.dataset.choice) set({ [b.dataset.choice]: b.dataset.choice === 'radius' ? +b.dataset.v : b.dataset.v });
    });
  }
  load('57').then(() => {
    redraw();
    let width = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; redraw(); } });
  }).catch(() => figs.forEach((f) => { f.querySelector('.cm-box').innerHTML = `<p class="note">${t('La figure n’a pas pu être chargée. Les chiffres du texte restent valables.', 'The figure could not be loaded. The numbers in the text still hold.')}</p>`; }));
})();
