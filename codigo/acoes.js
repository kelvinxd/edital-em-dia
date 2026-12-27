// Ações: tudo o que a pessoa toca, cola ou digita.
const copia = x => JSON.parse(JSON.stringify(x)), norma = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^\s*[\d.]+\s*/, '').replace(/[^a-z0-9]+/g, ' ').trim();
const topico = (n, x = {}) => ({ id: M.id(), n, th: M.estima(n), rec: 2, ...x }), rasc = () => ({ mats: [], conc: { nome: '', banca: '', mod: 'ce', desc: true, prova: M.soma(HJ, 120), inicio: HJ }, sem: M.novoPlano(HJ).sem, cfg: {} });
const doRasc = n => M.novoPlano(HJ, copia({ conc: n.conc, sem: n.sem, cfg: n.cfg, mats: n.mats }));
const deLidas = l => l.map(m => ({ id: M.id(), n: m.n, peso: 1, niv: 0, ts: m.ts.map(t => topico(t)) }));
const vai = v => { if (location.hash !== '#' + v) location.hash = v; else { rota(); render(); } };
const meta = id => (P.dias[HJ] || { metas: [] }).metas.find(g => g.id === id);

// ---------- colar o edital ----------
function processa(txt) {
  if (!txt.trim()) return aviso('Cole o texto do edital primeiro.');
  const r = E.le(txt), n = ui.novo; if (!r.mats.length) return aviso('Não achei tópicos nesse texto. Copie a parte do conteúdo programático.');
  n.bruto = txt; n.antes = r.antes; n.mats = deLidas(r.mats); ui.abertas.clear(); if (n.mats.length === 1) ui.abertas.add(n.mats[0].id);
  if (r.banca && !n.conc.banca) { n.conc.banca = r.banca; if (r.banca !== 'Cebraspe') { n.conc.mod = 'me'; n.conc.desc = false; } } if (r.prova > HJ) n.conc.prova = r.prova;
  render(); scrollTo(0, 0);
}
// Compara um texto colado com o plano: serve para acrescentar tópicos e para conferir retificação
function compara(mats, lidas) {
  const tem = new Map(); for (const m of mats) for (const t of m.ts) tem.set(norma(t.n), [m, t]); const nm = new Map(mats.map(m => [norma(m.n), m])), visto = new Set(), novos = [];
  for (const m of lidas) { const v = nm.get(norma(m.n)), l = []; for (const t of m.ts) { const k = norma(t); if (tem.has(k)) visto.add(k); else l.push(t); } if (l.length) novos.push({ m: v || null, n: m.n, ts: l }); }
  return { novos, iguais: visto.size, sumiram: [...tem].filter(([k]) => !visto.has(k)).map(([, [m, t]]) => ({ m, t })) };
}
function dlgColar() {
  let r = null;
  const f = abre(`<h2>Colar tópicos</h2><p>Cole uma matéria nova, alguns tópicos ou o conteúdo inteiro de uma retificação. O que já está no plano não se repete e o seu avanço continua.</p><label class="f">Texto do edital<textarea name="x" rows="9" autofocus></textarea></label><div class="gs" id="cl-r" aria-live="polite"></div>${pe('Adicionar ao plano')}`, f => {
    if (!r || !(r.novos.length || (r.sumiram.length && f.elements.tira && f.elements.tira.checked))) return erro(f, 'Não há tópico novo nesse texto.');
    const des = V(f, 'des'), tira = f.elements.tira && f.elements.tira.checked, n = r.novos.reduce((s, x) => s + x.ts.length, 0), fora = new Set(tira ? r.sumiram.map(x => x.t.id) : []);
    muda(p => { for (const x of r.novos) { let m = x.m ? p.mats.find(y => y.id === x.m.id) : des && x.n === 'Matéria sem nome' ? p.mats.find(y => y.id === des) : null; if (!m) { m = { id: M.id(), n: x.n, peso: 1, niv: 0, ts: [] }; p.mats.push(m); } m.ts.push(...x.ts.map(t => topico(t))); } if (fora.size) { for (const m of p.mats) m.ts = m.ts.filter(t => !fora.has(t.id)); p.mats = p.mats.filter(m => m.ts.length); } }, { hoje: true, msg: `${pl(n, 'tópico adicionado', 'tópicos adicionados')}${fora.size ? ` e ${pl(fora.size, 'retirado', 'retirados')}` : ''}. Metas refeitas.` });
  }, 680);
  const u = () => { const x = f.elements.x.value, e = $('#cl-r', f); if (!x.trim()) { r = null; e.innerHTML = ''; return; } r = compara(P.mats, E.le(x).mats); const n = r.novos.reduce((s, y) => s + y.ts.length, 0), sem = r.novos.some(y => y.n === 'Matéria sem nome'); e.innerHTML = `<p><b>${pl(n, 'tópico novo', 'tópicos novos')}</b>${r.iguais ? `, ${pl(r.iguais, 'já estava', 'já estavam')} no plano` : ''}.</p>${r.novos.map(y => `<p class="sm"><b>${h(y.n)}</b>${y.m ? '' : ' (matéria nova)'}: ${h(y.ts.slice(0, 4).map(E.curto).join('; '))}${y.ts.length > 4 ? ` e mais ${y.ts.length - 4}` : ''}</p>`).join('')}${sem ? `<label class="f">Colocar os tópicos sem matéria em<select name="des">${opM('', 'Uma matéria nova')}</select></label>` : ''}${r.iguais > 3 && r.sumiram.length ? `<label class="ck"><input type="checkbox" name="tira">Retirar ${pl(r.sumiram.length, 'tópico do plano que não aparece', 'tópicos do plano que não aparecem')} neste texto</label>` : ''}`; };
  f.elements.x.addEventListener('input', u);
}
function aplicaTexto(velhas, txt) {
  const nov = E.deTexto(txt), livres = [...velhas];
  return nov.map(m => {
    const i = livres.findIndex(v => norma(v.n) === norma(m.n)), v = i >= 0 ? livres.splice(i, 1)[0] : null; if (!v) return { id: M.id(), n: m.n, peso: 1, niv: 0, ts: m.ts.map(t => topico(t)) };
    const rest = [...v.ts], ts = m.ts.map(t => { const k = rest.findIndex(x => norma(x.n) === norma(t)); return k >= 0 ? { ...rest.splice(k, 1)[0], n: t } : t; }), nv = ts.filter(t => typeof t === 'string').length, ren = nv === rest.length; // mesma quantidade: a pessoa só reescreveu
    return { ...v, n: m.n, ts: ts.map(t => typeof t === 'string' ? ren ? { ...rest.shift(), n: t } : topico(t) : t) };
  }).filter(m => m.ts.length);
}
const dlgTexto = (mats, ao) => abre(`<h2>Editar como texto</h2><p>Cada linha que começa com # é uma matéria. As outras são tópicos, um por linha. Mude, apague, junte ou troque a ordem.</p><textarea name="x" rows="18" aria-label="Matérias e tópicos" spellcheck="false">${h(E.paraTexto(mats))}</textarea>${pe('Salvar')}`, f => { const r = aplicaTexto(mats, V(f, 'x')); if (!r.length) return erro(f, 'Deixe pelo menos uma matéria com um tópico.'); ao(r); }, 820);
const alvoEd = () => ui.edit || ui.novo, reEd = () => { if (ui.edit) $('#edx').innerHTML = editor(ui.edit.mats); else render(); };
function dlgPesos() {
  ui.edit = { mats: copia(P.mats) };
  const f = abre(`<h2>Pesos e cargas</h2><p>O peso decide quanto tempo cada matéria recebe e o que fica de fora se o prazo apertar. Use o número de questões da matéria na prova ou uma escala sua.</p><div id="edx">${editor(ui.edit.mats)}</div><div><button type="button" class="bt s" data-a="em-nova">Adicionar matéria</button></div>${pe('Salvar e refazer as metas')}`, () => { const ms = ui.edit.mats.filter(m => m.ts.length); ui.edit = null; muda(p => p.mats = ms, { hoje: true, msg: () => 'Plano refeito. ' + situacao(PL, P)[0] + '.' }); }, 900);
  dlg().addEventListener('close', () => ui.edit = null, { once: true }); return f;
}

// ---------- calendário ----------
const impacto = () => { const a = PL.disp, c = PL.cob, s = PL.situ; return () => PL.disp === a ? 'Calendário atualizado.' : `Tempo até a reta final: de ${hm(a)} para ${hm(PL.disp)}.${PL.situ !== s ? ' ' + situacao(PL, P)[0] + '.' : PL.cob && PL.cob !== c ? ` Edital coberto em ${dm(PL.cob)}.` : ''}`; };
const mudaCal = (fn, o = {}) => { const a = JSON.stringify(M.janelas(P, HJ)), q = copia(P); fn(q); muda(fn, { msg: impacto(), hoje: JSON.stringify(M.janelas(q, HJ)) !== a, ...o }); };
function dlgDia(d) {
  if (d === P.conc.prova) return dlgConc(); const x = P.exc[d], pd = P.sem[M.dow(d)], js = M.janelas(P, d), fe = M.feriado(d);
  if (d < HJ) { const gs = metasDe(d), l = logDe(d, d); return abre(`<h2>${cap1(ext(d))}</h2>${gs.length ? `<div class="gs">${gs.map(g => `<p><b>${TP[g.tp]}</b>${g.m ? ', ' + h(nM(g.m)) : ''}${g.t ? ': ' + h(nT(g.m, g.t)) : ''} <span class="${g.ok ? 'ce' : 'er'}">${g.ok ? 'feita' : 'não feita'}</span></p>`).join('')}</div>` : '<p class="sv">Sem metas registradas neste dia.</p>'}<p>${l.length ? `${hm(minDe(l))} de estudo${M.agrega(l).q ? ` e ${pl(M.agrega(l).q, 'questão', 'questões')}` : ''}.` : 'Nenhum estudo lançado.'}</p>${pe('Lançar estudo neste dia')}`, () => { dlgLancar({ d }); return false; }); }
  const md = x ? (js.length ? 'p' : 'f') : 's', f = abre(`<h2>${cap1(ext(d))}</h2>${fe ? `<p class="sv">Feriado: ${fe.n}</p>` : ''}<div class="gs" role="radiogroup" aria-label="O que fazer neste dia"><label class="ck"><input type="radio" name="md" value="s" ${md === 's' ? 'checked' : ''}>Seguir a semana padrão (${pd.length ? pd.map(j => `${hr(j.i)}, ${hm(j.m)}`).join(' e ') : 'sem estudo'})</label><label class="ck"><input type="radio" name="md" value="p" ${md === 'p' ? 'checked' : ''}>Horário só deste dia</label><label class="ck"><input type="radio" name="md" value="f" ${md === 'f' ? 'checked' : ''}>Não estudar</label></div><div id="dd-j">${je(js.length ? js : pd.length ? pd : [{ i: 1140, m: 120 }])}</div><div class="c2" id="dd-r"><label class="f">Repetir até (opcional)<input type="date" name="ate" min="${d}" max="${P.conc.prova}"></label><label class="f">Repetir em<select name="em"><option value="w">Toda ${DL[M.dow(d)]}</option><option value="t">Todos os dias</option></select></label></div>${pe('Salvar')}`, f => {
    const m = V(f, 'md'), j = leJ($('#dd-j', f)), ate = V(f, 'ate') || d; if (m === 'p' && !j.length) return erro(f, 'Informe pelo menos um horário.');
    mudaCal(p => { for (let k = d; k <= ate && k < p.conc.prova; k = M.soma(k, V(f, 'em') === 't' ? 1 : 7)) if (m === 's') delete p.exc[k]; else p.exc[k] = { j: m === 'p' ? j : [] }; });
  });
  const u = () => { const m = V(f, 'md'); $('#dd-j', f).hidden = m !== 'p'; }; $$('[name=md]', f).forEach(r => r.onchange = u); u();
}
const dlgPeriodo = () => abre(`<h2>Viagem ou folga longa</h2><div class="c2"><label class="f">De<input type="date" name="a" min="${HJ}" value="${HJ}"></label><label class="f">Até<input type="date" name="b" min="${HJ}" value="${M.soma(HJ, 6)}"></label></div><label class="f">Motivo (opcional)<input name="n" placeholder="Ex.: viagem" maxlength="24"></label><label class="ck"><input type="radio" name="md" value="f" checked>Não estudar no período</label><label class="ck"><input type="radio" name="md" value="p">Estudar em outro horário</label><div id="pp-j" hidden>${je([{ i: 480, m: 60 }])}</div>${pe('Salvar')}`, f => {
  const a = V(f, 'a'), b = V(f, 'b'), pr = V(f, 'md') === 'p', j = pr ? leJ($('#pp-j', f)) : []; if (!a || !b || b < a) return erro(f, 'O fim precisa vir depois do começo.');
  mudaCal(p => { for (let d = a < HJ ? HJ : a; d <= b && d < p.conc.prova; d = M.soma(d, 1)) p.exc[d] = { j, ...(V(f, 'n') ? { n: V(f, 'n') } : {}) }; });
});
const dlgConc = () => abre(`<h2>Concurso</h2>${campoConc(P.conc)}${pe('Salvar e refazer as metas')}`, f => { const c = leConc(f); if (!c.prova || c.prova <= HJ) return erro(f, 'A data da prova precisa ser depois de hoje.'); muda(p => Object.assign(p.conc, c), { hoje: true, msg: () => situacao(PL, P)[0] + '. Metas refeitas.' }); });
const leConc = r => { const g = k => $(`[data-conc=${k}]`, r).value.trim(), m = g('mod'); return { nome: g('nome'), banca: g('banca'), prova: g('prova'), mod: m.slice(0, 2), desc: m === 'ce1' }; };

// ---------- metas ----------
const cronMin = id => R.cron && R.cron.meta === id ? Math.max(1, Math.round((R.cron.ac + (R.cron.de ? (Date.now() - R.cron.de) / 1000 : 0)) / 60)) : 0;
const campoQ = (x = {}) => `<div class="c3"><label class="f">Questões feitas<input name="q" type="number" min="0" inputmode="numeric" value="${x.q ?? ''}"></label><label class="f">Acertos<input name="a" type="number" min="0" inputmode="numeric" value="${x.a ?? ''}" ${x.foco ? 'autofocus' : ''}></label>${P.conc.mod === 'ce' ? `<label class="f">Em branco<input name="b" type="number" min="0" inputmode="numeric" value="${x.b ?? ''}"></label>` : ''}<label class="f">Minutos<input name="min" type="number" min="0" inputmode="numeric" value="${x.min ?? ''}"></label></div><p class="sm sv" data-vivo aria-live="polite"></p>`;
function vivo(f) { const u = () => { const q = N(f, 'q'), a = N(f, 'a'), g = M.agrega([{ q, a, b: N(f, 'b') }]); $('[data-vivo]', f).textContent = !q || V(f, 'a') === '' ? '' : a > q ? 'Acertos não pode passar de questões feitas.' : `${pc(a / q)} de acerto${P.conc.desc ? `, ${nf(a - g.e)} pontos líquidos` : ''}`; }; f.addEventListener('input', u); u(); }
const leQ = f => { const q = N(f, 'q'), a = N(f, 'a'); if (a > q) return erro(f, 'Acertos não pode passar de questões feitas.'); return { q, a, b: N(f, 'b') || 0, min: N(f, 'min') }; };
function fecha(p, g0, logs, extra) { const g = p.dias[HJ].metas.find(x => x.id === g0.id); g.ok = HJ; for (const l of logs) p.log.push({ id: M.id(), d: HJ, tp: g.tp, m: g.m || null, t: g.t || null, meta: g.id, ...l }); const fx = p.fixas.find(x => x.id === g.id); if (fx) fx.ok = HJ; if (extra && g.t) { const t = p.mats.find(m => m.id === g.m).ts.find(t => t.id === g.t); if (!t.ok) { t.ok = true; g.fechou = 1; } } if (R.cron && R.cron.meta === g.id) R.cron = null; ui.nova = g.id; }
function conclui(g) {
  const mi = cronMin(g.id) || g.min;
  if (g.tp === 's') return dlgSimulado(g);
  if (g.tp === 'q' || g.tp === 'r') {
    const f = abre(`<h2>${TP[g.tp]}: ${h(nomeMeta(g))}</h2>${campoQ({ q: g.q, min: mi, foco: 1 })}${pe('Concluir', '<button class="bt x e" value="so">Concluir sem acertos</button>')}`, (f, v) => {
      if (v === 'so') { muda(p => fecha(p, g, [{ min: N(f, 'min') || g.min }]), { msg: 'Meta concluída.' }); return; }
      const x = leQ(f); if (!x) return false; if (!x.q || V(f, 'a') === '') return erro(f, 'Informe as questões feitas e os acertos.');
      muda(p => fecha(p, g, [x]), { msg: () => pc(x.a / x.q) + ' de acerto.' + proxRev(g.m, g.t) });
    }); vivo(f); return;
  }
  const e = g.t && by.e.get(g.m + '/' + g.t);
  abre(`<h2>${TP[g.tp]}: ${h(nomeMeta(g))}</h2><label class="f">Minutos estudados<input name="min" type="number" min="1" inputmode="numeric" value="${mi}" autofocus></label>${g.tp === 't' ? `<label class="ck"><input type="checkbox" name="fim" ${g.fim ? 'checked' : ''}>Terminei a teoria deste tópico</label><p class="sm sv">Marcado, o próximo passo do tópico são as questões. Sem marcar, a teoria continua no próximo dia.${e ? ` Previsto: ${hm(e.base)} no total.` : ''}</p>` : ''}<div class="c2"><label class="f">Questões feitas (se fez)<input name="q" type="number" min="0" inputmode="numeric"></label><label class="f">Acertos<input name="a" type="number" min="0" inputmode="numeric"></label></div>${pe('Concluir')}`, f => {
    const min = N(f, 'min'), q = N(f, 'q'), a = N(f, 'a'); if (!min) return erro(f, 'Informe os minutos.'); if (a > q) return erro(f, 'Acertos não pode passar de questões feitas.');
    muda(p => fecha(p, g, [{ min, ...(q ? { q, a } : {}), nome: g.nome, ...(g.tp === 't' && q ? { tq: Math.min(Math.round(q * M.mpq(P)), Math.round(min / 2)) } : {}) }], g.tp === 't' && f.elements.fim.checked), { msg: `Meta concluída: ${hm(min)}.` });
  });
}
const proxRev = (m, t) => { const e = by.e.get(m + '/' + t); return e && e.ok && e.prox && e.prox > HJ ? ` Próxima revisão em ${dm(e.prox)}.` : ''; };
const fontes = () => `<datalist id="fontes">${[...new Set(P.log.map(l => l.f).filter(Boolean))].slice(-20).map(f => `<option value="${h(f)}">`).join('')}</datalist>`;
function dlgSimulado(g) {
  const ms = P.mats.filter(vale), ce = P.conc.mod === 'ce', f = abre(`<h2>${g ? 'Concluir simulado' : 'Lançar prova inteira'}</h2><div class="c3"><label class="f" style="grid-column:1/-1">Nome<input name="nome" autofocus placeholder="Ex.: SEFAZ-SE 2022"></label><label class="f">Data<input name="d" type="date" max="${HJ}" value="${HJ}"></label><label class="f">Minutos<input name="min" type="number" min="0" value="${g ? cronMin(g.id) || g.min : ''}"></label></div><div class="rol"><table><thead><tr><th>Matéria</th><th style="width:88px">Certas</th><th style="width:88px">Erradas</th>${ce ? '<th style="width:88px">Branco</th>' : ''}</tr></thead><tbody>${ms.map(m => `<tr><td>${h(m.n)}</td>${['c', 'e', ...(ce ? ['b'] : [])].map(k => `<td><input type="number" min="0" inputmode="numeric" name="${k}_${m.id}" aria-label="${{ c: 'Certas', e: 'Erradas', b: 'Em branco' }[k]} em ${h(m.n)}"></td>`).join('')}</tr>`).join('')}</tbody></table></div><p data-vs aria-live="polite"></p>${pe('Salvar resultado', g ? '<button class="bt x e" value="so">Concluir sem resultado</button>' : '')}`, (f, v) => {
    const nome = V(f, 'nome') || 'Simulado', mn = N(f, 'min') || (g ? g.min : 0), l = lin(f);
    if (v === 'so') { muda(p => fecha(p, g, [{ min: mn, f: nome }]), { msg: 'Simulado concluído.' }); return; } if (!l.length) return erro(f, 'Preencha pelo menos uma matéria.');
    const tq = l.reduce((s, x) => s + x.q + x.b, 0), d = V(f, 'd') || HJ, xs = l.map(x => ({ ...x, d, tp: 's', t: null, f: nome, min: Math.round(mn * (x.q + x.b) / tq) })), a = M.agrega(l);
    muda(p => g ? fecha(p, g, xs) : p.log.push(...xs.map(x => ({ id: M.id(), ...x }))), { msg: `${nome}: ${pc(a.tx)} de acerto${P.conc.desc ? `, ${a.a - a.e} pontos líquidos` : ''}.` });
  }, 720), lin = f => ms.map(m => ({ m: m.id, a: N(f, 'c_' + m.id), q: N(f, 'c_' + m.id) + N(f, 'e_' + m.id), b: N(f, 'b_' + m.id) })).filter(x => x.q + x.b);
  f.addEventListener('input', () => { const a = M.agrega(lin(f)); $('[data-vs]', f).textContent = a.q ? `${a.a} certas, ${a.e} erradas${ce ? `, ${a.b} em branco` : ''}: ${pc(a.tx)} de acerto${P.conc.desc ? ` e ${a.a - a.e} pontos líquidos` : ''}.` : ''; });
}
// Registro livre. Se o tópico é meta de hoje, a meta sai como feita.
function registra(f) {
  const r = leQ(f), m = V(f, 'm'), t = V(f, 't') || null, d = V(f, 'd') || HJ; if (!r) return false; if (!m) return erro(f, 'Escolha a matéria.'); if (!r.q && !r.min) return erro(f, 'Informe o tempo ou as questões feitas.'); if (r.q && V(f, 'a') === '') return erro(f, 'Informe quantas você acertou.'); if (d > HJ) return erro(f, 'A data não pode ser futura.');
  if (!r.min) r.min = Math.round((r.q + r.b) * M.mpq(P));
  const e = t && by.e.get(m + '/' + t), x = { ...M.interpreta(P, e, r), f: V(f, 'f') || undefined }, gs = d === HJ && t && P.dias[HJ] ? P.dias[HJ].metas.filter(g => !g.ok && g.m === m && g.t === t) : [], g = gs.find(g => (g.tp === 't') === (x.tp === 't')) || gs[0];
  ui.reg = { m }; muda(p => { if (g) { const { tp, ...y } = x; fecha(p, g, [{ ...y, tp }], g.tp === 't' && g.fim && r.min >= g.min * .8); } else p.log.push({ id: M.id(), d, m, t, ...x }); if (t && f.elements.fim && f.elements.fim.checked) p.mats.find(y => y.id === m).ts.find(y => y.id === t).ok = true; }, { msg: () => `Registrado: ${hm(r.min)}${r.q ? ` e ${r.a} de ${r.q} (${pc(r.a / r.q)})` : ''}.${g ? ' A meta de hoje deste tópico está feita.' : ''}${t ? proxRev(m, t) : ''}` });
}
function dlgLancar(x = {}) {
  const f = abre(`<h2>Registrar estudo</h2><div class="c2"><label class="f">Matéria<select name="m">${opM(x.m, 'Escolha')}</select></label><label class="f">Tópico<select name="t">${opT(x.m, x.t)}</select></label></div>${campoQ({})}<label class="f">Data<input name="d" type="date" max="${HJ}" value="${x.d || HJ}"></label>${pe('Registrar')}`, registra); ligaMT(f); vivo(f);
}
function dlgReg(id) {
  const x = P.log.find(l => l.id === id), f = abre(`<h2>Editar registro</h2><div class="c2"><label class="f">Atividade<select name="tp">${op(Object.entries(TP), x.tp)}</select></label><label class="f">Data<input name="d" type="date" max="${HJ}" value="${x.d}"></label><label class="f">Matéria<select name="m">${opM(x.m, 'Sem matéria')}</select></label><label class="f">Tópico<select name="t">${opT(x.m, x.t)}</select></label></div>${campoQ(x)}<label class="f">Fonte<input name="f" value="${h(x.f || '')}"></label>${pe('Salvar', '<button class="bt x er e" value="del">Excluir</button>')}`, (f, v) => {
    if (v === 'del') { muda(p => { p.log = p.log.filter(l => l.id !== id); if (x.meta && !p.log.some(l => l.meta === x.meta)) for (const d in p.dias) for (const g of p.dias[d].metas) if (g.id === x.meta) g.ok = null; }, { msg: 'Registro excluído.' }); return; }
    const r = leQ(f); if (!r) return false; muda(p => Object.assign(p.log.find(l => l.id === id), r, { tp: V(f, 'tp'), d: V(f, 'd') || x.d, m: V(f, 'm') || null, t: V(f, 't') || null, f: V(f, 'f') || undefined }), { msg: 'Registro atualizado.' });
  }); ligaMT(f); vivo(f);
}
function dlgAvulsa(x = {}) {
  const ed = x.id, f = abre(`<h2>${ed ? 'Editar meta' : 'Adicionar meta'}</h2><div class="c2"><label class="f">Tipo<select name="tp">${op(Object.entries(TP), x.tp || 'q')}</select></label><label class="f">Dia<input type="date" name="d" min="${HJ}" max="${P.conc.prova}" value="${x.d && x.d >= HJ ? x.d : HJ}"></label><label class="f">Começa às (opcional)<input type="time" name="ini" value="${x.ini !== undefined && x.ini !== null && ed ? hr(x.ini) : ''}"></label><label class="f">Duração<select name="min">${op([...new Set([15, 25, 30, 40, 50, 60, 90, 120, 150, 180, 240, x.min || 50])].sort((a, b) => a - b).map(v => [v, hm(v)]), x.min || 50)}</select></label><label class="f">Matéria<select name="m">${opM(x.m, 'Sem matéria')}</select></label><label class="f">Tópico<select name="t">${opT(x.m, x.t)}</select></label></div><label class="f">Descrição (opcional)<input name="nome" value="${h(x.nome || '')}" placeholder="Ex.: redigir uma discursiva de 30 linhas"></label>${ed ? '' : '<label class="f">Repetir por quantas semanas<input type="number" name="rep" min="1" max="52" value="1"></label>'}<p class="sm sv">Metas marcadas por você têm preferência: as automáticas se encaixam em volta.</p>${pe(ed ? 'Salvar' : 'Adicionar', ed ? '<button class="bt x er e" value="del">Excluir</button>' : '')}`, (f, v) => {
    if (v === 'del') { muda(p => p.fixas = p.fixas.filter(y => y.id !== x.id), { hoje: x.d === HJ, msg: 'Meta excluída.' }); return; }
    const tp = V(f, 'tp'), m = V(f, 'm') || null, t = V(f, 't') || null, min = +V(f, 'min'), d = V(f, 'd'); if (!d || d < HJ) return erro(f, 'Escolha um dia a partir de hoje.'); if (!m && !V(f, 'nome') && !['e', 's'].includes(tp)) return erro(f, 'Escolha a matéria ou escreva uma descrição.');
    const o = { tp, m, t, min, ini: V(f, 'ini') ? deHr(V(f, 'ini')) : null, nome: V(f, 'nome') || undefined, ...(tp === 'q' || tp === 'r' ? { q: M.nQuest(P, min) } : {}) }, n = ed ? 1 : M.lim(N(f, 'rep') || 1, 1, 52);
    muda(p => { if (ed) p.fixas = p.fixas.filter(y => y.id !== x.id); for (let k = 0; k < n; k++) { const dd = M.soma(d, 7 * k); if (dd < p.conc.prova) p.fixas.push({ id: M.id(), d: dd, ...o }); } }, { hoje: d === HJ || x.d === HJ, msg: n > 1 ? `Meta marcada por ${n} semanas.` : `Meta marcada para ${dm(d)}.` });
  }); ligaMT(f);
}
function dlgMeta(d, id) {
  const g = metasDe(d).find(x => x.id === id); if (!g) return; if (g.fixa && !g.ok && d >= HJ) return dlgAvulsa({ ...P.fixas.find(x => x.id === id) });
  const fut = d >= HJ && !g.ok; abre(`<h2>${h(nomeMeta(g))}</h2><p>${TP[g.tp]}${g.m ? ' de ' + h(nM(g.m)) : ''}, ${dm(d)} às ${hr(g.ini)}, ${hm(g.min)}${g.q ? `, ${g.q} questões` : ''}.</p>${g.sub ? `<ul style="margin:0;padding-left:20px">${g.sub.map(s => `<li>${h(s)}</li>`).join('')}</ul>` : ''}<p class="sv">${h(g.ok ? feito(g) : g.pq || '')}</p>${fut && g.m ? `<label class="f">Mover para<input type="date" name="d" min="${HJ}" max="${M.soma(P.conc.prova, -1)}" value="${d}"></label>${pe('Mover')}` : '<div class="pe"><button class="bt p" value="ok">Fechar</button></div>'}`, f => {
    if (!fut || !g.m) return; const n = V(f, 'd'); if (!n || n === d) return; if (n < HJ) return erro(f, 'Escolha um dia a partir de hoje.');
    muda(p => { if (d === HJ) p.dias[HJ].metas = p.dias[HJ].metas.filter(x => x.id !== id); p.fixas.push({ id: M.id(), d: n, tp: g.tp, m: g.m, t: g.t, min: g.min, q: g.q, ini: null }); }, { hoje: n === HJ, msg: `Meta marcada para ${dm(n)}. As outras se ajustaram.` });
  });
}
function dlgTopico(m, t) {
  const x = by.e.get(m + '/' + t), T0 = x.t, l = P.log.filter(z => z.m === m && z.t === t).sort((a, b) => a.d < b.d ? 1 : -1);
  abre(`<div class="gs"><p class="sv">${h(nM(m))}</p><h2>${h(E.curto(T0.n))}</h2></div><p>${x.q ? `${pc(x.a / x.q)} de acerto em ${pl(x.q, 'questão', 'questões')}. ` : 'Nenhuma questão ainda. '}${x.tmin ? hm(x.tmin) + ' de teoria. ' : ''}${x.n && x.prox ? `Próxima revisão: ${x.prox <= HJ ? 'agora' : dm(x.prox)}.` : ''}</p><div class="l"><button type="button" class="bt m" data-a="lancar" data-m="${h(m)}" data-t="${h(t)}">Registrar estudo</button><button type="button" class="bt m" data-a="avulsa" data-m="${h(m)}" data-t="${h(t)}">Marcar em um dia</button></div>
<label class="f">Texto do tópico<textarea name="n" rows="3">${h(T0.n)}</textarea></label><div class="c2"><label class="f">Teoria prevista<select name="th">${op([...new Set([0, 30, 60, 70, 90, 120, 150, 180, 240, 300, 360, 480, T0.th || 0])].sort((a, b) => a - b).map(v => [v, v ? hm(v) : 'sem teoria']), T0.th || 0)}</select></label><label class="f">Na banca, este tópico<select name="rec">${op(INC, T0.rec || 2)}</select></label></div><label class="ck"><input type="checkbox" name="ok" ${x.ok ? 'checked' : ''}>Teoria concluída</label><label class="ck"><input type="checkbox" name="fora" ${T0.fora ? 'checked' : ''}>Deixar fora do plano</label>${l.length ? `<details><summary><b>Histórico</b> (${l.length})</summary><div class="gs" style="margin-top:8px">${l.slice(0, 30).map(z => `<p class="sm">${dma(z.d)}: ${TP[z.tp].toLowerCase()}, ${hm(z.min)}${z.q ? `, ${z.a} de ${z.q}` : ''}</p>`).join('')}</div></details>` : ''}${pe('Salvar', '<button class="bt x er e" value="del">Excluir tópico</button>')}`, (f, v) => {
    if (v === 'del') { muda(p => { const y = p.mats.find(z => z.id === m); y.ts = y.ts.filter(z => z.id !== t); }, { hoje: true, msg: 'Tópico excluído. Os registros continuam na matéria.' }); return; }
    muda(p => { const y = p.mats.find(z => z.id === m).ts.find(z => z.id === t), ok = f.elements.ok.checked; y.n = V(f, 'n') || y.n; y.th = +V(f, 'th'); y.rec = +V(f, 'rec'); y.fora = f.elements.fora.checked || undefined; if (ok !== x.ok) { y.ok = ok || undefined; if (!ok && x.tmin >= x.te - 14 && x.te) y.th = Math.max(y.th, Math.ceil((x.tmin + 60) / (x.te / (T0.th || 1)) / 30) * 30); } }, { hoje: true, msg: 'Tópico atualizado e metas refeitas.' });
  });
}

// ---------- backup, importação e exemplo ----------
function baixa(nome, txt, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: tipo })); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function importaPainel(j) { // backup do "Painel de estudos"
  const p = j.painel, cfg = (p.app || {}).config || {}, r = [];
  for (const [pid, o] of Object.entries(p.planos || {})) {
    if (o.del) continue; const N0 = M.novoPlano(HJ, { conc: { nome: o.n || 'Importado', banca: o.banca || '', mod: o.penal === false ? 'me' : 'ce', desc: o.penal !== false, prova: o.prova || M.soma(HJ, 120), inicio: o.ini || HJ } });
    if (cfg.cap) N0.sem = cfg.cap.map((m, d) => m >= 15 ? [{ i: d === 0 || d === 6 ? 540 : 1140, m: Math.min(m, d === 0 || d === 6 ? 900 : 300) }] : []); if (cfg.meta) N0.cfg.meta = Math.round(cfg.meta * 100); if (cfg.bloco) N0.cfg.bloco = cfg.bloco;
    const mm = {}, tm = {}, imp = {};
    const itens = c => Object.values(p[c] || {}).filter(d => d.p === pid).flatMap(d => Object.values(d.i || {}).filter(Boolean));
    for (const x of itens('quest')) if (x.t && x.imp) (imp[x.m + '/' + x.t] = imp[x.m + '/' + x.t] || new Set()).add(x.d);
    for (const [mid, m] of Object.entries(p.materias || {}).filter(([, m]) => m.p === pid && !m.del).sort((a, b) => (a[1].ord || 0) - (b[1].ord || 0))) {
      const n = { id: M.id(), n: m.n, peso: m.peso || 1, niv: 0, ts: [] }; mm[mid] = n.id;
      for (const [tid, t] of Object.entries(m.tp || {}).filter(([, t]) => t).sort((a, b) => (a[1].o || 0) - (b[1].o || 0))) { const b = t.b || {}, k = topico(E.limpa(t.n), { th: Math.round((t.th || 0) * 60), b: { t: Math.round((b.t || 0) * 60), n: Math.max(0, (b.q || 0) + (b.r || 0) - (imp[mid + '/' + tid] ? imp[mid + '/' + tid].size : 0)) } }); if (t.tok || (t.th > 0 && (b.t || 0) >= t.th - .01)) k.ok = true; tm[mid + '/' + tid] = k.id; n.ts.push(k); }
      N0.mats.push(n);
    }
    const mt = x => ({ m: mm[x.m] || null, t: tm[x.m + '/' + x.t] || null });
    for (const x of itens('quest')) N0.log.push({ id: M.id(), d: x.d, tp: x.g ? 's' : 'q', ...mt(x), q: x.q || 0, a: x.a || 0, b: x.b || 0, min: x.min || 0, ...(x.g || x.f ? { f: x.g || x.f } : {}), ...(x.s || x.nota ? { nota: x.s || x.nota } : {}) });
    for (const x of itens('horas')) N0.log.push({ id: M.id(), d: x.d, tp: { t: 't', q: 'q', r: 'r', s: 's' }[x.tp] || 'o', ...mt(x), min: x.min || 0, ...(x.tp === 'imp' ? { nome: 'Horas do painel antigo' } : {}), ...(x.nota ? { nota: x.nota } : {}) });
    r.push(N0);
  }
  return r;
}
function dlgRestaura() {
  const f = abre(`<h2>Restaurar ou importar</h2><p>Escolha o arquivo .json: um backup do Edital em Dia ou o backup do Painel de estudos.</p><input type="file" name="a" accept=".json,application/json" aria-label="Arquivo de backup"><div id="rs-r" class="gs"></div><div class="pe"><button type="button" class="bt x" data-a="fecha">Cancelar</button><button class="bt p" value="ok" disabled>Trazer os dados</button></div>`, f => { if (!f.ao) return erro(f, 'Escolha um arquivo.'); f.ao(); });
  f.elements.a.onchange = async e => {
    const e2 = $('#rs-r', f), bt = $('.pe .p', f); f.ao = null; bt.disabled = true; let j; try { j = JSON.parse(await e.target.files[0].text()); } catch { e2.innerHTML = '<p class="er">Esse arquivo não é um backup em JSON.</p>'; return; }
    if (j.app === 'edital-em-dia' && j.base) { const ps = Object.values(j.base.planos); e2.innerHTML = `<p><b>Backup de ${dma(j.em)}</b>: ${pl(ps.length, 'concurso', 'concursos')} e ${pl(ps.reduce((s, p) => s + p.log.length, 0), 'registro', 'registros')}.</p>${P ? '<p class="er">Os dados que estão aqui agora serão trocados pelos do backup.</p>' : ''}`; f.ao = () => { R = j.base; P = R.planos[R.ativo] || Object.values(R.planos)[0] || null; ui.novo = null; abreDia(); refaz(); salva(); vai('hoje'); aviso('Backup restaurado.'); }; }
    else if (j.painel) { const ps = importaPainel(j); if (!ps.length) { e2.innerHTML = '<p class="er">Esse backup não tem nenhum plano.</p>'; return; } e2.innerHTML = ps.map(p => { const g = M.agrega(p.log); return `<p><b>${h(p.conc.nome)}</b>: ${pl(p.mats.reduce((s, m) => s + m.ts.length, 0), 'tópico', 'tópicos')}, ${nf(g.q)} questões, ${nf(g.a)} acertos e ${hm(minDe(p.log))} de estudo.</p>${(k => k ? `<p class="sm">${pl(k, 'tópico não iniciado estava', 'tópicos não iniciados estavam')} sem teoria prevista no painel e entram como “só questões”. Se quiser teoria neles, mude em Edital, Pesos e cargas.</p>` : '')(p.mats.flatMap(m => m.ts).filter(t => !t.th && !t.ok && !(t.b.t + t.b.n)).length)}`; }).join('') + '<p class="sm sv">Entra como concurso novo, sem mexer no que já está aqui.</p>'; f.ao = () => { for (const p of ps) R.planos[p.id] = p; ativa(ps[0].id); aviso('Histórico importado.'); }; }
    else { e2.innerHTML = '<p class="er">Esse arquivo não é um backup reconhecido.</p>'; return; } bt.disabled = false;
  };
}
function ativa(id) { P = R.planos[id]; R.ativo = id; ui.novo = null; ui.reg = null; ui.freg = ''; ui.abertas.clear(); ui.dia = HJ; ui.mes = HJ.slice(0, 7); abreDia(); refaz(); salva(); ui.v = ''; location.hash = 'hoje'; rota(); render(); }
function exemplo() {
  const txt = `LÍNGUA PORTUGUESA: 1 Compreensão e interpretação de textos. 2 Ortografia oficial. 3 Mecanismos de coesão textual. 3.1 Referenciação e substituição. 3.2 Tempos e modos verbais. 4 Estrutura morfossintática do período. 4.1 Regência verbal e nominal. 4.2 Crase. 4.3 Colocação pronominal. 5 Reescrita de frases.
DIREITO TRIBUTÁRIO: 1 Sistema Tributário Nacional. 1.1 Princípios. 1.2 Limitações do poder de tributar. 1.3 Repartição de receitas. 2 Tributo: conceito e espécies. 3 Obrigação tributária. 3.1 Fato gerador. 3.2 Sujeição ativa e passiva. 3.3 Responsabilidade tributária. 4 Crédito tributário. 4.1 Lançamento. 4.2 Suspensão. 4.3 Extinção. 4.4 Exclusão. 5 Administração tributária. 5.1 Fiscalização. 5.2 Dívida ativa. 5.3 Certidões negativas.
CONTABILIDADE GERAL: 1 Patrimônio e equação fundamental. 2 Contas e plano de contas. 3 Escrituração. 3.1 Método das partidas dobradas. 3.2 Lançamentos. 4 Balanço patrimonial. 5 Demonstração do resultado do exercício. 6 Demonstração dos fluxos de caixa. 7 Estoques e custo das mercadorias vendidas. 8 Depreciação, amortização e exaustão.
DIREITO CONSTITUCIONAL: 1 Direitos e garantias fundamentais. 2 Organização do Estado. 3 Administração pública. 4 Poder Legislativo e processo legislativo. 5 Controle de constitucionalidade.
AUDITORIA FISCAL: 1 Documentos fiscais eletrônicos. 2 Escrituração fiscal digital. 3 Presunções de omissão de receita. 4 Auditoria de estoques. 5 Auto de infração.
ESTATÍSTICA: 1 Medidas de posição e dispersão. 2 Probabilidade. 3 Distribuições de probabilidade. 4 Amostragem. 5 Regressão linear.`;
  const ini = M.soma(HJ, -28), p = M.novoPlano(ini, { conc: { nome: 'Auditor Fiscal (exemplo)', banca: 'Cebraspe', prova: M.soma(HJ, 104) }, mats: deLidas(E.le(txt).mats) }); p.exemplo = 1; [1, 3, 3, 1, 2, 1].forEach((v, i) => p.mats[i].peso = v); p.mats[1].ts[2].rec = p.mats[1].ts[3].rec = p.mats[2].ts[3].rec = 3; p.sem = [[540, 120], [1140, 120], [1200, 90], [1140, 120], [1140, 120], [1140, 120], [540, 240]].map(x => x.length ? [{ i: x[0], m: x[1] }] : []);
  let s = 11; const rd = () => (s = s * 16807 % 2147483647) / 2147483647, bom = [.86, .62, .74, .9, .68, .55];
  for (let d = ini; d < HJ; d = M.soma(d, 1)) { M.fechaPassado(p, d); M.fixaHoje(p, d); if (M.soma(d, 1) !== HJ && rd() < .1) continue; for (const g of (p.dias[d] || { metas: [] }).metas) if (rd() < .88) { g.ok = d; const i = p.mats.findIndex(m => m.id === g.m); if (g.fim) p.mats[i].ts.find(t => t.id === g.t).ok = true; if (g.tp === 's') { p.mats.forEach((m, k) => { const q = [12, 24, 24, 10, 16, 14][k]; p.log.push({ id: M.id(), d, tp: 's', m: m.id, t: null, meta: g.id, min: Math.round(g.min / 6), q, a: Math.round(q * (bom[k] - .06 + rd() * .1)), b: Math.round(rd() * 4), f: 'Simulado 1' }); }); continue; } p.log.push({ id: M.id(), d, tp: g.tp, m: g.m, t: g.t, meta: g.id, min: g.min, ...(g.q ? { q: g.q, a: Math.min(g.q, Math.round(g.q * (bom[i] - .12 + rd() * .26))), b: 0 } : {}) }); } }
  R.planos[p.id] = p; ativa(p.id);
}

// ---------- cronômetro ----------
let tCr; function crono() { clearInterval(tCr); const p = () => { const c = R.cron; if (!c) return; const s = Math.floor(c.ac + (c.de ? (Date.now() - c.de) / 1000 : 0)), t = (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + p2(Math.floor(s / 60) % 60) + ':' + p2(s % 60); $$('[data-cr]').forEach(e => e.textContent = t); }; p(); if (R.cron && R.cron.de) tCr = setInterval(p, 1000); }
function cronometra(id) { const c = R.cron; if (c && c.meta === id) { if (c.de) { c.ac += (Date.now() - c.de) / 1000; c.de = 0; } else c.de = Date.now(); } else R.cron = { meta: id, de: Date.now(), ac: 0 }; salva(); render(); }

// ---------- cliques ----------
const edM = b => { const l = alvoEd().mats, i = l.findIndex(m => m.id === b.closest('[data-em]').dataset.em); return [l, i, l[i]]; }, edT = b => { const [l, i, m] = edM(b), k = m.ts.findIndex(t => t.id === b.closest('[data-et]').dataset.et); return [l, i, m, k]; };
const somaTh = (a, b) => ({ ...a, n: a.n.replace(/[.;]?$/, '. ') + b.n, th: (a.th || 0) + (b.th || 0) });
const A = {
  fecha: () => dlg().close(), novo: () => { ui.novo = rasc(); render(); }, cancnovo: () => { ui.novo = null; render(); }, separa: () => processa($('#cola').value), exemplo, restaura: dlgRestaura,
  recola: () => { ui.novo.mats = []; render(); const c = $('#cola'); c.value = ui.novo.bruto || ''; c.select(); }, textonovo: () => dlgTexto(ui.novo.mats, r => { ui.novo.mats = r; render(); }),
  cria: () => { const n = ui.novo; if (n.conc.prova <= HJ) return aviso('A data da prova precisa ser depois de hoje.'); const p = doRasc(n), ex = P && P.exemplo ? P.id : null; if (ex) { delete R.planos[ex]; } if (!p.conc.nome) p.conc.nome = 'Meu concurso'; R.planos[p.id] = p; ativa(p.id); aviso('Metas geradas. O plano se refaz sozinho a cada dia.'); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {} },
  conc: b => conclui(meta(b.dataset.id)), desf: b => { const g = meta(b.dataset.id); muda(p => { const x = p.dias[HJ].metas.find(y => y.id === g.id); x.ok = null; p.log = p.log.filter(l => l.meta !== g.id); const fx = p.fixas.find(y => y.id === g.id); if (fx) fx.ok = null; if (x.fechou) { p.mats.find(m => m.id === x.m).ts.find(t => t.id === x.t).ok = undefined; x.fechou = 0; } }, { msg: 'Meta desmarcada e registro apagado.' }); },
  adia: b => { const g = meta(b.dataset.id), am = M.soma(HJ, 1); muda(p => { p.dias[HJ].metas = p.dias[HJ].metas.filter(x => x.id !== g.id); const fx = p.fixas.find(x => x.id === g.id); if (fx) fx.d = am; else p.mats.find(m => m.id === g.m).ts.find(t => t.id === g.t).adia = am; if (R.cron && R.cron.meta === g.id) R.cron = null; }, { msg: 'Fica para amanhã.' }); }, cr: b => cronometra(b.dataset.id),
  agora: () => { const js = M.janelas(P, HJ), i = Math.ceil(agora() / 5) * 5; mudaCal(p => p.exc[HJ] = { ...(p.exc[HJ] || {}), j: [{ i, m: Math.min(M.total(js), 1439 - i) }] }, { msg: `Metas de hoje a partir das ${hr(i)}.` }); }, folgahj: () => mudaCal(p => p.exc[HJ] = { j: [] }, { msg: 'Hoje virou folga. O plano foi refeito a partir do próximo dia de estudo.' }), estudahj: () => dlgDia(HJ),
  avulsa: b => dlgAvulsa({ d: b.dataset.d, m: b.dataset.m, t: b.dataset.t }), lancar: b => dlgLancar({ m: b.dataset.m, t: b.dataset.t }), simul: () => dlgSimulado(), edl: b => dlgReg(b.dataset.id), maisreg: () => { ui.nreg = (ui.nreg || 60) + 100; render(); },
  sem: b => { ui.dia = +b.dataset.n ? M.soma(ui.dia, +b.dataset.n) : HJ; render(); }, mes: b => { const [a, m] = ui.mes.split('-').map(Number), d = new Date(a, m - 1 + +b.dataset.n, 1); ui.mes = M.iso(d).slice(0, 7); render(); }, dia: b => dlgDia(b.dataset.d), meta: b => dlgMeta(b.dataset.d, b.dataset.id), periodo: dlgPeriodo, concurso: dlgConc,
  semfds: () => { const f = s => { const tem = s[0].length || s[6].length; s[0] = tem ? [] : [{ i: 540, m: 180 }]; s[6] = tem ? [] : [{ i: 540, m: 180 }]; }; if (ui.novo) { f(ui.novo.sem); render(); } else mudaCal(p => f(p.sem)); },
  quanto: () => { const f = M.fator(P, HJ), t = totSem(P.sem); abre(`<h2>Para caber tudo</h2><p>${f ? `Hoje a semana padrão tem <b>${hm(t)}</b>. Para ver todos os tópicos antes da reta final, com a teoria já encurtada, seriam cerca de <b>${hm(Math.ceil(t * f / 30) * 30)}</b> por semana.` : 'Nem multiplicando seu tempo por cinco o edital caberia até a prova.'}</p><p>Outros caminhos: marcar como “só questões” as matérias que você já domina, reduzir a carga de tópicos superestimados ou aceitar o corte dos de menor peso, que estão marcados no Edital.</p><div class="pe"><a class="bt" href="#edital" data-a="fecha">Ver o edital</a><button class="bt p">Fechar</button></div>`, () => {}); },
  colar: dlgColar, pesos: dlgPesos, texto: () => dlgTexto(P.mats, r => muda(p => p.mats = r, { hoje: true, msg: 'Edital atualizado e metas refeitas.' })), topico: b => dlgTopico(b.dataset.m, b.dataset.t), edq: b => dlgQ(b.dataset.id),
  'em-abre': b => { const m = edM(b)[2]; ui.abertas.has(m.id) ? ui.abertas.delete(m.id) : ui.abertas.add(m.id); reEd(); }, 'em-del': b => { const [l, i] = edM(b); l.splice(i, 1); reEd(); }, 'em-fora': b => { const m = edM(b)[2]; m.fora = m.fora ? undefined : true; reEd(); },
  'em-junta': b => { const [l, i, m] = edM(b); l[i - 1].ts.push(...m.ts); l.splice(i, 1); reEd(); }, 'em-topico': b => { const [l, i, m] = edM(b); l[i - 1].ts.push(topico([m.n, ...m.ts.map(t => t.n)].join('. '))); l.splice(i, 1); reEd(); }, 'em-nova': () => { const m = { id: M.id(), n: 'Nova matéria', peso: 1, niv: 0, ts: [topico('Novo tópico')] }; alvoEd().mats.push(m); ui.abertas.add(m.id); reEd(); const e = document.getElementById('en-' + m.id); e && (e.focus(), e.select()); },
  'et-del': b => { const [, , m, k] = edT(b); m.ts.splice(k, 1); reEd(); }, 'et-junta': b => { const [, , m, k] = edT(b); m.ts[k - 1] = somaTh(m.ts[k - 1], m.ts[k]); m.ts.splice(k, 1); reEd(); }, 'et-novo': b => { edM(b)[2].ts.push(topico('Novo tópico')); reEd(); },
  'et-divide': b => { const [, , m, k] = edT(b), s = M.subitens(m.ts[k].n).map(x => E.limpa(x.replace(/^\d+(\.\d+)*\.?\s*/, ''))).filter(x => x.length > 2); if (s.length < 2) return aviso('Esse tópico não tem subitens para separar.'); m.ts.splice(k, 1, ...s.map(n => topico(n, { rec: m.ts[k].rec }))); reEd(); },
  'et-mat': b => { const [l, i, m, k] = edT(b), r = m.ts.splice(k), n = { id: M.id(), n: E.titulo(E.curto(r[0].n)), peso: 1, niv: m.niv, ts: r.length > 1 ? r.slice(1) : [topico('Conteúdo de ' + r[0].n)] }; l.splice(i + 1, 0, n); if (!m.ts.length) l.splice(i, 1); ui.abertas.add(n.id); reEd(); },
  jn: b => { const e = b.closest('.je'), l = e.closest('.fl,form'), u = $$('.jl', e).pop(), i = u ? Math.min(1380, deHr($('[data-ji]', u).value) + +$('[data-jm]', u).value + 60) : 1140; b.insertAdjacentHTML('beforebegin', jl({ i, m: 60 })); semMudou(e); }, jx: b => { const e = b.closest('.je'); b.closest('.jl').remove(); semMudou(e); },
  bkp: () => { baixa(`edital-em-dia-${HJ}.json`, JSON.stringify({ app: 'edital-em-dia', em: HJ, base: { ...R, bkp: HJ } }), 'application/json'); R.bkp = HJ; salva(); render(); aviso('Backup baixado. Guarde o arquivo fora deste computador também.'); },
  csv: () => { const c = s => '"' + String(s ?? '').replace(/"/g, '""') + '"'; baixa(`registros-${HJ}.csv`, '\ufeff' + [['Data', 'Atividade', 'Matéria', 'Tópico', 'Minutos', 'Questões', 'Acertos', 'Em branco', 'Fonte', 'Anotação'], ...[...P.log].sort((a, b) => a.d < b.d ? -1 : 1).map(x => [dma(x.d), TP[x.tp], nM(x.m), nT(x.m, x.t), x.min || 0, x.q || 0, x.a || 0, x.b || 0, x.f, x.nota])].map(l => l.map(c).join(';')).join('\n'), 'text/csv'); },
  apagac: () => abre(`<h2>Apagar “${h(P.conc.nome)}”?</h2><p>Somem o edital, as metas e ${pl(P.log.length, 'registro', 'registros')} deste concurso. Não dá para desfazer sem um backup.</p>${pe('Apagar')}`, () => { const id = P.id; delete R.planos[id]; const o = Object.keys(R.planos)[0]; if (o) ativa(o); else { P = null; PL = null; R.ativo = ''; salva(); ui.novo = rasc(); render(); } })
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); for (const d of $$('.men[open]')) if (!d.contains(e.target)) d.open = false; if (b && A[b.dataset.a]) { if (b.dataset.a !== 'fecha' && b.tagName === 'A') e.preventDefault(); A[b.dataset.a](b); } });
document.addEventListener('toggle', e => { const d = e.target; if (!d.matches || !d.matches('details.mat')) return; const m = d.dataset.m; if (d.open === ui.abertas.has(m) || ui.busca) return; d.open ? ui.abertas.add(m) : ui.abertas.delete(m); if (d.open) $('#ed-l').innerHTML = listaEd(new Set(PL.fora.map(x => x.id)), ''); }, true);

// ---------- campos ----------
let tSem; function semMudou(e) { const s = e.closest('#semana-p'); if (!s) return; clearTimeout(tSem); if (ui.novo) { ui.novo.sem = leSem(s); render(); } else tSem = setTimeout(() => { const n = leSem(s); if (JSON.stringify(n) !== JSON.stringify(P.sem)) mudaCal(p => p.sem = n); }, 50); }
let tPv; const prevDepois = () => { clearTimeout(tPv); tPv = setTimeout(previa, 250); };
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.sc !== undefined) { const s = t.closest('[data-sd]'), k = +s.dataset.sd, js = t.checked ? [{ i: k === 0 || k === 6 ? 540 : 1140, m: 120 }] : []; if (ui.novo) { ui.novo.sem[k] = js; render(); } else mudaCal(p => p.sem[k] = js); return; }
  if (d.ji !== undefined || d.jm !== undefined) return semMudou(t);
  if (d.ek || d.tk) { const x = d.ek ? edM(t)[2] : (([, , m, k]) => m.ts[k])(edT(t)), k = d.ek || d.tk; x[k] = k === 'n' ? t.value.trim() || x.n : k === 'peso' ? Math.max(.1, parseFloat(t.value.replace(',', '.')) || 1) : +t.value; if (!ui.edit) prevDepois(); return; }
  if (d.conc && ui.novo) { Object.assign(ui.novo.conc, leConc($('#m'))); return prevDepois(); }
  if (d.conc && !dlg().open) { const c = leConc($('#m')); if (!c.prova) return; return muda(p => Object.assign(p.conc, c), { hoje: true, msg: () => 'Concurso atualizado. ' + situacao(PL, P)[0] + '.' }); }
  if (d.cfg) return muda(p => p.cfg[d.cfg] = t.type === 'checkbox' ? t.checked : d.n !== undefined ? +t.value : t.value, { hoje: true, msg: () => 'Metas refeitas. ' + situacao(PL, P)[0] + '.' });
  const id = t.id;
  if (id === 'revs') { const r = [...new Set((t.value.match(/\d+/g) || []).map(Number).filter(x => x > 0 && x < 400))].sort((a, b) => a - b); if (!r.length) { render(); return aviso('Escreva os dias separados por vírgula, como 1, 7, 30.'); } return muda(p => p.cfg.revs = r, { hoje: true, msg: 'Revisões atualizadas.' }); }
  if (id === 'fol-n' || id === 'fol-f') { const k = id === 'fol-n' ? 'folgaFer' : 'folgaFac'; if (ui.novo) { ui.novo.cfg[k] = t.checked; return prevDepois(); } return mudaCal(p => p.cfg[k] = t.checked); }
  if (id === 'hj-i') { const js = M.janelas(P, HJ), df = deHr(t.value) - js[0].i; if (!t.value) return; return mudaCal(p => p.exc[HJ] = { ...(p.exc[HJ] || {}), j: js.map(j => ({ i: Math.min(1425, j.i + df), m: j.m })) }, { msg: `Hoje você começa às ${t.value}. Metas remarcadas.` }); }
  if (id === 'hj-m') { let js = M.janelas(P, HJ), df = +t.value - M.total(js); js = js.map(j => ({ ...j })); while (df < 0 && js.length) { const u = js[js.length - 1], k = Math.min(u.m, -df); u.m -= k; df += k; if (u.m < 15) js.pop(); } if (df > 0) js[js.length - 1].m += df; return mudaCal(p => p.exc[HJ] = { ...(p.exc[HJ] || {}), j: js }, { msg: () => `Hoje com ${hm(M.total(M.janelas(P, HJ)))} de estudo. Metas refeitas.` }); }
  if (id === 'tema') { R.tema = t.value; salva(); return render(); }
  if (id === 'qual') { if (t.value === '+') return A.novo(); return ativa(t.value); }
  if (id === 'fr-m') { ui.freg = t.value; return render(); }
  if (id === 'rg-m') { ui.reg = { m: t.value }; $('#rg-t').innerHTML = opT(t.value, ''); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'cola' && /paste|drop/i.test(e.inputType || '') && t.value.length > 25) return processa(t.value);
  if (t.id === 'busca') { ui.busca = t.value; $('#ed-l').innerHTML = listaEd(new Set(PL.fora.map(x => x.id)), t.value.toLowerCase()); }
});
document.addEventListener('submit', e => { if (e.target.id !== 'f-reg') return; e.preventDefault(); const f = e.target; if (registra(f) !== false) { const m = $('#rg-t'); m && m.focus(); } });
document.addEventListener('pointermove', e => { const d = $('#dica'), r = e.target.closest && e.target.closest('[data-dica]'); if (!r) { d.hidden = true; return; } d.textContent = r.dataset.dica; d.hidden = false; d.style.left = Math.min(e.clientX + 14, innerWidth - d.offsetWidth - 8) + 'px'; d.style.top = Math.min(e.clientY + 16, innerHeight - 50) + 'px'; });

// ---------- rotas e partida ----------
function rota() { const v = location.hash.slice(1); ui.v = T[v] ? v : ui.v && T[ui.v] ? ui.v : 'hoje'; }
addEventListener('hashchange', () => { if (dlg().open) dlg().close(); rota(); render(); });
function vira() { const d = M.iso(new Date()); if (d === HJ) return false; HJ = d; ui.dia = d; if (P) { abreDia(); refaz(); salva(); } return true; }
setInterval(() => { if (dlg().open || ui.novo) return; const a = document.activeElement; if (vira() || (ui.v === 'hoje' && !(a && a.matches('input,select,textarea')))) render(); }, 30000);
addEventListener('visibilitychange', () => { if (!document.hidden && !dlg().open && !ui.novo && vira()) render(); });
(async () => { await Banco.abre(); await carrega(); const n = P && !P.dias[HJ]; abreDia(); refaz(); if (n) salva(); rota(); render(); })();
