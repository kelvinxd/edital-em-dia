// Estado, gravação no próprio navegador e utilidades de tela.
const M = Motor, E = Edital, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (x, d = 0) => (+x || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 0) => x === null || x === undefined || isNaN(x) ? '–' : nf(x * 100, d) + '%';
const pl = (n, s, p) => nf(n) + ' ' + (n === 1 ? s : p);
const p2 = n => String(n).padStart(2, '0'), hr = m => p2(Math.floor(m / 60) % 24) + ':' + p2(m % 60);
const hm = m => { m = Math.round(m || 0); const a = Math.floor(m / 60), b = m % 60; return a ? nf(a) + 'h' + (b ? p2(b) : '') : b + ' min'; };
const deHr = s => { const [a, b] = (s || '0:0').split(':').map(Number); return a * 60 + b; };
const DS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], DL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dm = s => s ? s.slice(8) + '/' + s.slice(5, 7) : '', dma = s => s ? dm(s) + '/' + s.slice(0, 4) : '', ext = s => `${DL[M.dow(s)]}, ${+s.slice(8)} de ${MES[+s.slice(5, 7) - 1]}`, cap1 = s => s[0].toUpperCase() + s.slice(1);
const TP = { t: 'Teoria', q: 'Questões', r: 'Revisão', s: 'Simulado', e: 'Refazer erros', o: 'Outra atividade' };
const agora = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

let HJ = M.iso(new Date()), R = { v: 1, ativo: '', planos: {}, tema: '', bkp: '' }, P = null, PL = null, pode = true;
const ui = { v: 'hoje', dia: HJ, mes: HJ.slice(0, 7), abertas: new Set(), busca: '', rasc: null, novo: null, freg: '' };

// ---------- banco local (IndexedDB; localStorage se não houver) ----------
const Banco = (() => {
  let db = null; const N = 'edital-em-dia';
  const abre = () => new Promise(ok => { try { const r = indexedDB.open(N, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(db = r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null); } catch { ok(null); } });
  const le = k => new Promise(ok => { if (!db) { try { ok(JSON.parse(localStorage.getItem(N + '.' + k))); } catch { ok(null); } return; } const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result ?? null); r.onerror = () => ok(null); });
  const grava = (k, v) => new Promise((ok, no) => { if (!db) { try { localStorage.setItem(N + '.' + k, JSON.stringify(v)); ok(); } catch (e) { no(e); } return; } try { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); } catch (e) { no(e); } });
  return { abre, le, grava };
})();
let canal = null; try { canal = new BroadcastChannel('edital-em-dia'); canal.onmessage = async () => { await carrega(); refaz(); render(); }; } catch {}
async function carrega() { R = Object.assign({ v: 1, ativo: '', planos: {}, tema: '', bkp: '' }, await Banco.le('base') || {}); P = R.planos[R.ativo] || Object.values(R.planos)[0] || null; if (P) R.ativo = P.id; }
const ruim = () => { pode = false; const e = $('#semgravar'); if (e) e.hidden = false; };
const salva = () => Banco.grava('base', JSON.parse(JSON.stringify(R))).then(() => canal && canal.postMessage(1), ruim);
const vale = m => !m.fora;

// ---------- mudança de estado ----------
function refaz() { PL = P ? M.planeja(P, HJ) : null; idx(); }
const by = { m: new Map(), t: new Map(), e: new Map() };
function idx() { by.m.clear(); by.t.clear(); by.e.clear(); if (!P) return; for (const m of P.mats) { by.m.set(m.id, m); for (const t of m.ts) by.t.set(m.id + '/' + t.id, t); } for (const x of PL.base) by.e.set(x.mid + '/' + x.id, x); }
const nM = id => by.m.has(id) ? by.m.get(id).n : '', nT = (m, t) => { const x = by.t.get(m + '/' + t); return x ? E.curto(x.n) : ''; };
function abreDia() { if (!P) return; M.fechaPassado(P, HJ); M.fixaHoje(P, HJ); }
// fn muda o plano; hoje: refaz as metas de hoje que ainda não foram feitas
function muda(fn, { hoje = false, msg, desfaz = true, fica = false } = {}) {
  const antes = JSON.stringify(P); fn(P); if (hoje) M.fixaHoje(P, HJ, true); refaz(); salva(); if (!fica) render();
  const t = typeof msg === 'function' ? msg() : msg;
  if (t) aviso(t, desfaz ? () => { R.planos[R.ativo] = P = JSON.parse(antes); refaz(); salva(); render(); } : null);
}
let tAv; function aviso(txt, desfaz, rot = 'Desfazer') {
  const a = $('#aviso'); a.innerHTML = `<span>${h(txt)}</span>${desfaz ? `<button type="button">${rot}</button>` : ''}`; a.hidden = false; if (desfaz) $('button', a).onclick = () => { a.hidden = true; desfaz(); };
  clearTimeout(tAv); tAv = setTimeout(() => a.hidden = true, desfaz ? 9000 : 4500);
}

// ---------- janelas ----------
const dlg = () => $('#dlg');
function abre(html, ao, larg = 600) {
  const d = dlg(); d.style.width = `min(${larg}px,calc(100vw - 24px))`; d.innerHTML = `<form method="dialog" novalidate>${html}</form>`; const f = $('form', d);
  f.onsubmit = e => { e.preventDefault(); const r = ao(f, e.submitter ? e.submitter.value : 'ok'); if (r !== false) d.close(); };
  if (!d.open) d.showModal(); const a = $('[autofocus]', f); if (a) { a.focus(); a.select && a.select(); } return f;
}
const pe = (ok, extra = '') => `<div class="pe">${extra}<button type="button" class="bt x" data-a="fecha">Cancelar</button><button class="bt p" value="ok">${ok}</button></div>`;
const erro = (f, m) => { let e = $('.msg-e', f); if (!e) { e = document.createElement('p'); e.className = 'msg-e er'; e.setAttribute('role', 'alert'); ($('.pe', f) || f.lastElementChild).before(e); } e.textContent = m; return false; };
const V = (f, n) => f.elements[n] ? String(f.elements[n].value).trim() : '', N = (f, n) => { const v = parseFloat(V(f, n).replace(',', '.')); return isNaN(v) ? 0 : v; };
const op = (l, s) => l.map(([v, n]) => `<option value="${h(v)}"${String(v) === String(s) ? ' selected' : ''}>${h(n)}</option>`).join('');
const opM = (s, vz) => (vz !== undefined ? `<option value="">${vz}</option>` : '') + op(P.mats.filter(vale).map(m => [m.id, m.n]), s), opT = (m, s, vz = 'Matéria em geral') => `<option value="">${vz}</option>` + (by.m.has(m) ? op(by.m.get(m).ts.map(t => [t.id, E.curto(t.n)]), s) : '');
const ligaMT = f => f.elements.m && f.elements.t && f.elements.m.addEventListener('change', () => f.elements.t.innerHTML = opT(f.elements.m.value, ''));

// ---------- horários ----------
const DUR = [30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 270, 300, 360, 420, 480, 540, 600, 720];
const opD = v => op([...new Set([...DUR, v])].sort((a, b) => a - b).map(m => [m, hm(m)]), v);
const jl = j => `<div class="jl"><input type="time" value="${hr(j.i)}" aria-label="Começo" data-ji required><select aria-label="Duração" data-jm>${opD(j.m)}</select><button type="button" data-a="jx" aria-label="Tirar este horário" title="Tirar este horário">✕</button></div>`;
const je = js => `<div class="je">${js.map(jl).join('')}<button type="button" class="mais" data-a="jn">${js.length ? 'Mais um horário' : 'Estudar neste dia'}</button></div>`;
const leJ = e => M.arruma($$('.jl', e).map(l => ({ i: deHr($('[data-ji]', l).value), m: +$('[data-jm]', l).value })));
const ORD = [1, 2, 3, 4, 5, 6, 0];
const semEd = sem => `<div id="semana-p">${ORD.map(d => `<div class="sd" data-sd="${d}"><label class="ck"><input type="checkbox" data-sc id="sc${d}" ${sem[d].length ? 'checked' : ''}><span class="dl">${cap1(DL[d])}</span><span class="ds">${cap1(DS[d])}</span></label>${sem[d].length ? je(sem[d]) : '<span class="sv" style="padding:7px 0;font-size:15px">Sem estudo</span>'}</div>`).join('')}</div>`;
const leSem = r => { const s = [[], [], [], [], [], [], []]; $$('[data-sd]', r).forEach(e => s[+e.dataset.sd] = leJ(e)); return s; };
const totSem = s => s.reduce((a, j) => a + M.total(j), 0);
