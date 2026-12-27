// Motor: datas, calendário, estado dos tópicos e geração das metas. Sem nada de tela.
(function (raiz) {
  const DIA = 864e5, p2 = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const data = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const soma = (s, n) => { const d = data(s); d.setDate(d.getDate() + n); return iso(d); };
  const dif = (a, b) => Math.round((data(b) - data(a)) / DIA);
  const dow = s => data(s).getDay();
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const lim = (x, a, b) => Math.max(a, Math.min(b, x));
  const r5 = x => Math.round(x / 5) * 5;

  // ---------- feriados nacionais, calculados sem internet ----------
  const cacheF = {};
  function feriados(ano) {
    if (cacheF[ano]) return cacheF[ano];
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const pas = ano + '-' + p2(Math.floor((h + l - 7 * m + 114) / 31)) + '-' + p2((h + l - 7 * m + 114) % 31 + 1);
    const r = {};
    for (const [k, n] of [['01-01', 'Ano Novo'], ['04-21', 'Tiradentes'], ['05-01', 'Dia do Trabalho'], ['09-07', 'Independência'], ['10-12', 'Nossa Senhora Aparecida'], ['11-02', 'Finados'], ['11-15', 'Proclamação da República'], ['11-20', 'Consciência Negra'], ['12-25', 'Natal']]) r[ano + '-' + k] = { n, t: 'n' };
    r[soma(pas, -48)] = { n: 'Carnaval', t: 'f' }; r[soma(pas, -47)] = { n: 'Carnaval', t: 'f' };
    r[soma(pas, -2)] = { n: 'Sexta-feira Santa', t: 'n' }; r[soma(pas, 60)] = { n: 'Corpus Christi', t: 'f' };
    return cacheF[ano] = r;
  }
  const feriado = d => feriados(+d.slice(0, 4))[d] || null;

  // ---------- calendário ----------
  // Janela: { i: minuto do dia em que começa, m: duração }
  function arruma(js) {
    const l = (js || []).filter(j => j && j.m >= 15 && j.i >= 0 && j.i < 1440).map(j => ({ i: j.i, m: Math.min(j.m, 1440 - j.i) })).sort((a, b) => a.i - b.i), r = [];
    for (const j of l) { const u = r[r.length - 1]; if (u && j.i <= u.i + u.m) u.m = Math.max(u.m, j.i + j.m - u.i); else r.push(j); }
    return r;
  }
  function janelas(P, d) {
    const x = P.exc[d];
    if (x) return arruma(x.j);
    if (d >= P.conc.prova) return [];
    const f = feriado(d);
    if (f && (f.t === 'n' ? P.cfg.folgaFer : P.cfg.folgaFac)) return [];
    return arruma(P.sem[dow(d)]);
  }
  const total = js => js.reduce((s, j) => s + j.m, 0);
  // Tira um pedaço das janelas (simulado, meta com hora marcada, o que já foi feito hoje)
  function recorta(js, a, b) {
    const r = [];
    for (const j of js) {
      const f = j.i + j.m;
      if (b <= j.i || a >= f) { r.push(j); continue; }
      if (a - j.i >= 15) r.push({ i: j.i, m: a - j.i });
      if (f - b >= 15) r.push({ i: b, m: f - b });
    }
    return r;
  }
  // Relógio do dia: entrega horários em sequência e encaixa as pausas
  function relogio(js, bloco, pausa) {
    let k = 0, pos = js.length ? js[0].i : 0, ac = 0;
    const fim = () => js[k].i + js[k].m;
    const o = {
      resta() { while (k < js.length && fim() - pos < 15) { k++; ac = 0; if (k < js.length) pos = js[k].i; } return k < js.length ? fim() - pos : 0; },
      usa(min) { o.resta(); const i = pos; pos += min; ac += min; if (pausa && ac >= bloco && fim() - pos >= pausa + 15) { pos += pausa; ac = 0; } return i; }
    };
    return o;
  }
  const liquido = (js, bloco, pausa) => js.reduce((t, j) => t + j.m - pausa * Math.max(0, Math.floor((j.m - 15) / (bloco + pausa))), 0);
  // Estudo previsto em um dia já registrado, sem contar as pausas
  const previsto = (P, d) => { const D = P.dias[d]; return !D ? 0 : D.net !== undefined ? D.net : liquido([{ i: 0, m: D.plan || 0 }], P.cfg.bloco, P.cfg.pausa); };

  // ---------- plano novo ----------
  const novoPlano = (hoje, x = {}) => ({
    id: id(),
    conc: { nome: '', banca: '', mod: 'ce', desc: true, prova: soma(hoje, 120), inicio: hoje, ...(x.conc || {}) },
    cfg: { bloco: 50, pausa: 10, maxMat: 0, meta: 80, enf: 'q', revs: [1, 7, 30], reta: -1, simCada: 14, simDia: -1, simMin: 180, mpq: 0, vesp: true, folgaFer: false, folgaFac: false, ...(x.cfg || {}) },
    sem: x.sem || [[], ...[1, 2, 3, 4, 5].map(() => [{ i: 1140, m: 120 }]), [{ i: 540, m: 180 }]],
    exc: {}, mats: x.mats || [], log: [], dias: {}, fixas: []
  });

  // Teoria estimada pelo tamanho do tópico: cada subitem do edital pesa
  function subitens(n) {
    const s = n.split(/\s(?=\d{1,2}\.\d{1,2}(?!\d)(?:\.\d+)*\.?\s+[\p{Lu}"“(])/u).map(x => x.trim()).filter(Boolean);
    if (s.length > 1) return s;
    const t = n.replace(/\([^)]*\)/g, m => m.replace(/[;,.]/g, ' ')).split(/;\s+|\.\s+(?=\p{Lu})|:\s+|,\s+/u).map(x => x.trim()).filter(x => x.length > 2);
    return t.length > 1 ? t : [n];
  }
  // Partes que valem a pena mostrar na meta: só subitens numerados ou trechos separados por ponto e vírgula
  function partes(n) { const s = subitens(n); if (s.length > 1 && /^\d{1,2}\.\d/.test(s[1])) return /^\d{1,2}\.\d/.test(s[0]) ? s : s.slice(1); const p = n.split(/;\s+/).map(x => x.trim()).filter(x => x.length > 8); return p.length > 2 ? p : []; }
  const estima = n => { const k = subitens(n).length; return lim(r5(50 + 20 * k), 60, 360); };

  // ---------- estado dos tópicos, a partir dos lançamentos ----------
  const NIV = [1, .5, 0], ENF = { t: { te: 1.2, nq: 1, rev: 20 }, e: { te: 1, nq: 1, rev: 25 }, q: { te: .75, nq: 2, rev: 30 } };
  const ehQ = tp => tp === 'q' || tp === 'r';
  // Conta como contato com questões: 8 ou mais, ou um bloco de questões/revisão de verdade
  const contato = x => x.q >= 8 || (ehQ(x.tp) && (!x.q || x.min >= 15));
  const teoria = x => x.tp === 't' ? (x.min || 0) - (x.tq || 0) : x.tt || 0;
  function taxa(l, hoje) { // acerto recente pesa mais
    let a = 0, q = 0;
    for (const x of l) if (x.q) { const w = Math.pow(.5, Math.max(0, dif(x.d, hoje)) / 45); a += w * x.a; q += w * x.q; }
    return q ? a / q : null;
  }
  function intervalo(P, n, ac) { // n = contatos já feitos
    const rs = P.cfg.revs.length ? P.cfg.revs : [7], b = n <= rs.length ? rs[Math.max(0, n - 1)] : rs[rs.length - 1] * Math.pow(1.6, n - rs.length), m = P.cfg.meta / 100;
    return Math.max(1, Math.round(b * (ac === null ? 1 : ac < .6 ? .5 : ac < m ? .8 : ac >= m + .1 ? 1.5 : 1)));
  }
  function estado(P, hoje) {
    const pt = new Map();
    for (const x of P.log) if (x.t) { const k = x.m + '/' + x.t; if (!pt.has(k)) pt.set(k, []); pt.get(k).push(x); }
    const mats = P.mats.filter(m => !m.fora), pm = mats.reduce((s, m) => s + (+m.peso || 1), 0) / (mats.length || 1) || 1, E = ENF[P.cfg.enf] || ENF.q, r = [];
    for (const m of P.mats) for (const t of m.ts) {
      const l = pt.get(m.id + '/' + t.id) || [], b = t.b || {}, w = lim((+m.peso || 1) / pm, .3, 3);
      const tmin = (b.t || 0) + l.reduce((s, x) => s + teoria(x), 0);
      const te = r5((t.th || 0) * NIV[m.niv || 0] * E.te), dq = [...new Set(l.filter(contato).map(x => x.d))].sort();
      let q = b.fq || 0, a = b.fa || 0; for (const x of l) { q += x.q || 0; a += x.a || 0; }
      const ac = taxa(l, hoje), n = (b.n || 0) + dq.length, ok = !!t.ok || te === 0 || tmin >= te - 14, ult = dq[dq.length - 1] || null;
      const frag = ac !== null && q >= 8 ? 1 + Math.max(0, P.cfg.meta / 100 - ac) * 1.6 : 1;
      let prox = n ? (ult ? soma(ult, intervalo(P, n, ac)) : hoje) : null; if (t.adia && (!prox || t.adia > prox)) prox = n ? t.adia : prox;
      r.push({ t, m, id: t.id, mid: m.id, w, pri: w * [1, .65, 1, 1.45][t.rec || 2] * frag, te, tmin, ok, n, q, a, ac, ult, prox, livre: t.adia || null, ini: tmin > 0 || n > 0, fora: !!(t.fora || m.fora), base: te });
    }
    return r;
  }
  const nq = P => (ENF[P.cfg.enf] || ENF.q).nq, revMin = P => (ENF[P.cfg.enf] || ENF.q).rev;
  const mpq = P => P.cfg.mpq || (P.conc.mod === 'ce' ? 2 : 3);
  const nQuest = (P, min) => { const n = min / mpq(P); return n >= 12 ? r5(n) : Math.max(5, Math.round(n)); };
  const durQ = (P, x, n) => n < nq(P) ? Math.max(20, r5(P.cfg.bloco * (x.f < .7 ? .6 : n ? .8 : 1))) : revMin(P);
  const contatos = P => nq(P) + Math.max(0, P.cfg.revs.length - nq(P) + 1);
  // Minutos que um tópico ainda pede
  function falta(P, x) {
    let s = x.ok ? 0 : Math.max(0, x.base * x.f - x.tmin);
    for (let n = x.n; n < contatos(P); n++) s += durQ(P, x, n);
    return s;
  }
  const inicioReta = P => {
    const tot = dif(P.conc.inicio, P.conc.prova);
    return soma(P.conc.prova, -(P.cfg.reta >= 0 ? P.cfg.reta : lim(Math.round(tot * .1), 3, 21)));
  };
  function diaSimulado(P) {
    if (P.cfg.simDia >= 0) return P.cfg.simDia;
    let k = -1, mx = 89; for (const d of [6, 0, 5, 4, 3, 2, 1]) { const m = Math.max(0, ...arruma(P.sem[d]).map(j => j.m)); if (m > mx) { mx = m; k = d; } }
    return k;
  }

  // ---------- simulação do plano, dia a dia ----------
  function simula(P, base, { de, lam = Infinity, corte, ritmo = 1, antes = [] }) {
    const { bloco, pausa } = P.cfg, prova = P.conc.prova, reta = inicioReta(P), dSim = diaSimulado(P), meta = P.cfg.meta / 100;
    const X = base.filter(x => !x.fora && !(corte && corte.has(x.id) && !x.ini)).map(x => {
      const f = x.ok ? 1 : lim(lam * x.pri, .4, 1), y = { ...x, f }; y.tot = r5(x.te * f); y.te = x.ok ? 0 : r5(Math.max(0, y.tot - x.tmin)); y.ok = y.te < 15; return y;
    });
    const by = new Map(X.map(x => [x.mid + '/' + x.id, x])), M = new Map();
    for (const x of X) { if (!M.has(x.mid)) M.set(x.mid, { id: x.mid, m: x.m, xs: [], alvo: 0, dado: 0 }); const m = M.get(x.mid); m.xs.push(x); m.alvo += (falta(P, x) + 1) * x.w; }
    const ini14 = soma(de, -14); for (const l of P.log) if (l.m && l.d >= ini14 && M.has(l.m)) M.get(l.m).dado += l.min || 0;
    const mats = [...M.values()], dias = {}, soma1 = { t: 0, q: 0, r: 0, s: 0, e: 0, o: 0 }; let cob = null;
    let ultSim = P.log.filter(l => l.tp === 's').map(l => l.d).sort().pop() || null, ultErr = P.log.filter(l => l.tp === 'e').map(l => l.d).sort().pop() || null, feitasQ = base.some(x => x.q > 0);
    const presas = new Map(); for (const f of P.fixas) if (!f.ok && f.t && f.d >= de) presas.set(f.m + '/' + f.t, f.d);

    const aplica = (x, tp, min, d) => {
      const m = M.get(x.mid); if (m) m.dado += min; x.ini = true;
      if (tp === 't') { x.te = Math.max(0, x.te - min); x.tmin += min; if (x.te < 15) { x.te = 0; x.ok = true; x.fimT = d; } }
      else { x.n++; x.ult = d; x.prox = soma(d, intervalo(P, x.n, x.ac)); feitasQ = true; }
    };
    for (const a of antes) { // metas de hoje, já fixadas, contam como feitas para planejar amanhã em diante
      if (a.tp === 's') ultSim = a.d; if (a.tp === 'e') ultErr = a.d;
      const x = a.t && by.get(a.m + '/' + a.t); if (x && !a.ok) aplica(x, a.tp, a.min, a.d); else if (x && a.ok) x.ult = a.d;
    }
    const coberto = () => X.every(x => x.ok && x.n > 0);
    if (coberto()) cob = de;

    for (let d = de; d < prova; d = soma(d, 1)) {
      let js = janelas(P, d); if (ritmo !== 1) js = arruma(js.map(j => ({ i: ritmo > 1 ? Math.max(0, Math.min(j.i, 1440 - Math.round(j.m * ritmo))) : j.i, m: Math.min(1440, Math.round(j.m * ritmo)) })));
      const fx = P.fixas.filter(f => f.d === d && !f.ok); if (!js.length && !fx.length) continue;
      const metas = [], hoje = d === de; let tot = total(js); const naReta = d >= reta, vesp = P.cfg.vesp && dif(d, prova) === 1, toc = new Set(), dm = new Map();
      const poe = (o, x) => { metas.push({ id: id(), d, ...o }); soma1[o.tp] = (soma1[o.tp] || 0) + o.min; if (x) { aplica(x, o.tp, o.min, d); toc.add(x); dm.set(x.mid, (dm.get(x.mid) || 0) + 1); } };
      if (hoje) for (const l of P.log) if (l.d === d && l.t) { const x = by.get(l.m + '/' + l.t); if (x && contato(l)) toc.add(x); }
      if (hoje && P.dias[d]) for (const g of P.dias[d].metas) if (g.ok) js = recorta(js, g.ini, g.ini + g.min + (pausa || 0));

      for (const f of fx) if (f.ini !== undefined && f.ini !== null) { js = recorta(js, f.ini, f.ini + f.min); poe({ ...f, fixa: true, pq: 'Meta que você marcou.' }, f.t && by.get(f.m + '/' + f.t)); }
      // simulado na maior janela do dia
      const cada = naReta ? Math.min(7, P.cfg.simCada) : P.cfg.simCada;
      if (cada && dow(d) === dSim && dif(d, prova) > 2 && feitasQ && (ultSim ? dif(ultSim, d) >= cada : dif(P.conc.inicio, d) >= 13)) {
        const j = [...js].sort((a, b) => b.m - a.m)[0];
        if (j && j.m >= 90) { const min = Math.min(P.cfg.simMin, j.m); poe({ tp: 's', m: null, t: null, min, ini: j.i, pq: naReta ? 'Simulado semanal da reta final.' : 'Simulado periódico para medir nota e tempo de prova.' }); js = recorta(js, j.i, j.i + min + pausa); ultSim = d; }
      }
      if (vesp && tot > 90) { let s = 0; js = js.map(j => { const m = Math.min(j.m, 90 - s); s += m; return { i: j.i, m }; }).filter(j => j.m >= 15); tot = 90; }
      const R = relogio(js, bloco, pausa), cabe = m => { const r = R.resta(); return r < m ? r : r - m < 15 && r <= m + 10 ? r : m; };
      for (const f of fx) if (f.ini === undefined || f.ini === null) { const i = R.resta() ? R.usa(Math.min(f.min, R.resta())) : 1200; poe({ ...f, ini: i, fixa: true, pq: 'Meta que você marcou.' }, f.t && by.get(f.m + '/' + f.t)); }

      const livre = x => (!x.livre || x.livre <= d) && !(presas.get(x.mid + '/' + x.id) > d) && !toc.has(x);
      const pct = x => Math.round(x.ac * 100) + '%';
      const poeQ = (x, tp, pq) => { const alvo = tp === 'q' ? durQ(P, x, x.n) : revMin(P), min = cabe(alvo); poe({ tp, m: x.mid, t: x.id, min, q: nQuest(P, min), ini: R.usa(min), pq }, x); };
      const novoAberto = () => !naReta && X.some(x => !x.ok || !x.n);
      const devidas = ate => X.filter(x => x.ok && x.n > 0 && x.prox && x.prox <= ate && livre(x)).sort((a, b) => (dif(b.prox, d) + 2) * b.pri - (dif(a.prox, d) + 2) * a.pri);
      const pqRev = x => { const n = x.ult ? dif(x.ult, d) : 0; return (n ? `${n} ${n === 1 ? 'dia' : 'dias'} desde as últimas questões deste tópico` : 'Tópico já visto, sem data de revisão') + (x.ac !== null && x.q >= 5 ? `, com ${pct(x)} de acerto.` : '.'); };

      // 1. caderno de erros: semanal na base, a cada dois dias na reta final
      const cErr = naReta ? 2 : 7;
      if (feitasQ && tot >= 60 && (vesp || !ultErr || dif(ultErr, d) >= cErr) && dif(P.conc.inicio, d) >= 5 && R.resta() >= 20) { const min = cabe(30); poe({ tp: 'e', m: null, t: null, min, ini: R.usa(min), pq: vesp ? 'Véspera leve: só os seus erros e as revisões curtas.' : 'Volte às questões que você errou, onde quer que tenha resolvido.' }); ultErr = d; }
      // 2. revisões vencidas, com teto enquanto houver assunto novo
      let rev = 0; const teto = novoAberto() ? Math.max(revMin(P), tot * .4) : Infinity;
      for (const x of devidas(d)) { if (R.resta() < 15 || rev + revMin(P) > teto) break; const q2 = x.n < nq(P); rev += revMin(P); poeQ(x, q2 ? 'q' : 'r', q2 ? 'Segundo bloco de questões do tópico, para fixar o jeito da banca.' : pqRev(x)); }
      // 3. assunto em andamento, fixação e assunto novo
      const maxM = P.cfg.maxMat || lim(Math.ceil(tot / 80), 1, 4), novas = new Set();
      for (let g = 0; g < 80 && R.resta() >= 15; g++) {
        if (!naReta) {
          const fix = X.find(x => x.ok && !x.n && x.fimT === d && livre2(x)) || X.find(x => x.ok && !x.n && x.fimT && livre(x)) || X.find(x => x.ok && !x.n && x.tmin > 0 && livre(x));
          if (fix) { poeQ(fix, 'q', 'Logo depois da teoria, para ver como a banca cobra.'); novas.add(fix.mid); continue; }
          let pego = null;
          for (const [mx, nb] of [[maxM, 2], [maxM, 3], [99, 2], [99, 9]]) {
            const c = mats.filter(m => (novas.has(m.id) || novas.size < mx) && (dm.get(m.id) || 0) < nb).sort((a, b) => a.dado / a.alvo - b.dado / b.alvo || b.alvo - a.alvo);
            for (const m of c) { const x = m.xs.find(x => !x.ok && x.ini && livreT(x)) || m.xs.find(x => (!x.ok || !x.n) && livreT(x)); if (x) { pego = x; break; } }
            if (pego) break;
          }
          if (pego) {
            const x = pego; novas.add(x.mid);
            if (x.ok) { poeQ(x, 'q', x.te || x.base ? 'Teoria já vista: hora das questões.' : 'Matéria que você já domina: vai direto para questões.'); continue; }
            let min = Math.min(bloco, x.te); if (x.te - min < 15) min = x.te; min = cabe(min); if (x.te - min < 10 && R.resta() >= x.te) min = x.te;
            const s = partes(x.t.n), T = x.tot || x.te || 1, a = lim((T - x.te) / T, 0, 1), b = lim((T - x.te + min) / T, 0, 1), i0 = Math.max(0, Math.min(s.length - 1, Math.round(a * s.length))), i1 = Math.max(i0 + 1, Math.round(b * s.length));
            const parte = s.length > 1 && T > min + 5 ? s.slice(i0, i1) : null, nova = !x.ini;
            poe({ tp: 't', m: x.mid, t: x.id, min, ini: R.usa(min), ...(parte ? { sub: parte } : {}), ...(x.te - min < 15 ? { fim: 1 } : {}), pq: nova ? P.log.length < 12 ? 'Próximo tópico desta matéria no edital.' : `Próximo tópico. ${x.m.n} recebeu menos tempo do que o peso dela pede nas últimas duas semanas.` : 'Continuação do tópico que você já começou.' }, x);
            if (!x.ok) toc.delete(x); continue;
          }
        }
        // 4. sem assunto novo: revisões próximas e reforço do que vale mais
        const dv = devidas(soma(d, naReta ? 5 : 2))[0]; if (dv) { poeQ(dv, 'r', pqRev(dv)); continue; }
        const rf = X.filter(x => livre(x) && (x.ok || naReta) && (x.n > 0 || naReta)).map(x => [x, x.pri * (1.15 - (x.ac === null ? .65 : x.ac)) * Math.min(6, 1 + (x.ult ? dif(x.ult, d) : 6))]).sort((a, b) => b[1] - a[1])[0];
        if (!rf) break; const x = rf[0]; poeQ(x, 'r', x.ac !== null && x.ac < meta ? `Reforço: ${pct(x)} de acerto, abaixo da sua meta de ${P.cfg.meta}%.` : 'Reforço dos tópicos que mais pesam na prova.');
      }
      function livre2(x) { return !(x.livre && x.livre > d) && !(presas.get(x.mid + '/' + x.id) > d); }
      function livreT(x) { return livre2(x) && (!toc.has(x) || !x.ok); }
      if (metas.length) dias[d] = metas.sort((a, b) => a.ini - b.ini);
      if (!cob && coberto()) cob = d;
    }
    const pend = X.filter(x => !(x.ok && x.n > 0));
    return { dias, cob, okReta: !!cob && cob < reta || (!pend.length && !!cob), pend, soma: soma1, X, reta };
  }

  // ---------- plano: tudo cabe? se não, enxuga e, em último caso, corta ----------
  function planeja(P, hoje, opt = {}) {
    const ini = hoje < P.conc.inicio ? P.conc.inicio : hoje, base = estado(P, hoje), reta = inicioReta(P), arq = P.dias[hoje];
    if (ini >= P.conc.prova || !base.length) return { dias: {}, base, reta, situ: base.length ? 'fim' : 'vazio', nec: 0, disp: 0, fora: [], enxutos: [], cob: null, soma: {} };
    const o = arq && !opt.refaz ? { de: soma(hoje, 1) < ini ? ini : soma(hoje, 1), antes: arq.metas.map(m => ({ ...m, d: hoje })) } : { de: ini };
    if (opt.ritmo) o.ritmo = opt.ritmo;
    const cabeTudo = r => r.cob && r.cob <= reta;
    let r = simula(P, base, o), lam = Infinity, corte = null;
    if (!cabeTudo(r)) {
      let a = Math.log(.15), b = Math.log(6), melhor = simula(P, base, { ...o, lam: Math.exp(a) }); lam = Math.exp(a);
      if (cabeTudo(melhor)) {
        for (let i = 0; i < 8; i++) { const k = (a + b) / 2, s = simula(P, base, { ...o, lam: Math.exp(k) }); if (cabeTudo(s)) { a = k; melhor = s; lam = Math.exp(k); } else b = k; }
      } else {
        const ord = base.filter(x => !x.fora && !x.ini).sort((x, y) => x.pri - y.pri).map(x => x.id); let p = 0, q = ord.length;
        while (p < q) { const k = (p + q) >> 1, s = simula(P, base, { ...o, lam, corte: new Set(ord.slice(0, k)) }); if (cabeTudo(s)) q = k; else p = k + 1; }
        corte = new Set(ord.slice(0, p)); melhor = simula(P, base, { ...o, lam, corte });
      }
      r = melhor;
    }
    const cheio = base.filter(x => !x.fora).map(x => ({ ...x, f: 1 })), nec = cheio.reduce((s, x) => s + falta(P, x), 0);
    let disp = 0, dRet = 0, nd = 0; for (let d = ini; d < P.conc.prova; d = soma(d, 1)) { const l = liquido(janelas(P, d), P.cfg.bloco, P.cfg.pausa); if (l) nd++; if (d < reta) disp += l; else dRet += l; }
    const fora = corte ? base.filter(x => corte.has(x.id)) : [], enx = r.X.filter(x => x.f < .995 && !x.ok0 && x.base > 0 && !base.find(y => y.id === x.id && y.mid === x.mid).ok);
    return { ...r, base, reta, lam, nec, disp, dRet, nd, fora, enxutos: enx, situ: corte && corte.size ? 'corte' : lam !== Infinity ? 'enxuto' : r.cob && dif(r.cob, reta) >= 7 ? 'folga' : 'cabe' };
  }

  // A pessoa informa só tópico, tempo, questões e acertos: o que passa do tempo das questões é teoria
  function interpreta(P, x, { min = 0, q = 0, a = 0, b = 0 }) {
    if (!q) return { tp: x && x.ok ? 'r' : 't', min, q, a, b };
    const tq = Math.round((q + b) * mpq(P)), tt = x && !x.ok && min > tq + 10 ? min - tq : 0;
    return { tp: tt > min / 2 ? 't' : 'q', min, q, a, b, ...(tt && tt <= min / 2 ? { tt } : {}), ...(tt > min / 2 ? { tq } : {}) };
  }

  // Quantas vezes o tempo atual seria preciso para caber o edital inteiro, já enxugado
  function fator(P, hoje) {
    const base = estado(P, hoje), reta = inicioReta(P), de = hoje < P.conc.inicio ? P.conc.inicio : hoje, ok = r => { const s = simula(P, base, { de, lam: .15, ritmo: r }); return s.cob && s.cob <= reta; };
    let a = 1, b = 5; if (!ok(b)) return null; for (let i = 0; i < 6; i++) { const k = (a + b) / 2; ok(k) ? b = k : a = k; } return b;
  }

  // Gera (ou refaz) as metas de hoje e devolve o que ficou gravado
  function fixaHoje(P, hoje, refaz) {
    const arq = P.dias[hoje]; if (arq && !refaz) return false;
    if (hoje < P.conc.inicio || hoje >= P.conc.prova) return false;
    const r = planeja(P, hoje, { refaz: true }), feitas = arq ? arq.metas.filter(m => m.ok) : [];
    const metas = [...feitas, ...(r.dias[hoje] || [])].map(({ d, ...m }) => m).sort((a, b) => a.ini - b.ini);
    P.dias[hoje] = { metas, plan: total(janelas(P, hoje)), net: metas.reduce((s, m) => s + m.min, 0) };
    return true;
  }
  // Dias em que o app nem foi aberto entram como planejados e não cumpridos
  function fechaPassado(P, hoje) {
    let n = 0; const ds = Object.keys(P.dias).sort(), ult = ds.filter(d => d < hoje).pop(); if (!ult) return 0;
    for (let d = soma(ult, 1); d < hoje && d < P.conc.prova; d = soma(d, 1)) if (!P.dias[d]) { const t = total(janelas(P, d)); if (t) { P.dias[d] = { metas: [], plan: t, vazio: 1 }; n++; } }
    return n;
  }
  // Quanto do planejado virou estudo nos últimos dias
  function ritmo(P, hoje, n = 21) {
    let pl = 0, fe = 0, nd = 0; const de = soma(hoje, -n), min = {}; for (const l of P.log) if (l.d >= de && l.d < hoje) min[l.d] = (min[l.d] || 0) + (l.min || 0);
    for (const d in P.dias) if (d >= de && d < hoje) { const lq = previsto(P, d); if (lq) { pl += lq; fe += Math.min(min[d] || 0, lq * 1.5); nd++; } }
    return { nd, pl, fe, r: pl ? fe / pl : null };
  }

  const agrega = l => { let q = 0, a = 0, b = 0; for (const x of l) { q += x.q || 0; a += x.a || 0; b += x.b || 0; } const e = q - a; return { q, a, e, b, tx: q ? a / q : null, liq: q + b ? (a - e) / (q + b) : null }; };

  const api = { partes, interpreta, previsto, fator, iso, data, soma, dif, dow, id, lim, feriado, feriados, arruma, janelas, total, liquido, novoPlano, subitens, estima, estado, simula, planeja, fixaHoje, fechaPassado, ritmo, agrega, inicioReta, diaSimulado, nQuest, mpq, falta, taxa, contatos };
  raiz.Motor = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
