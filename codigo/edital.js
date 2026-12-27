// Leitura do edital colado: limpa o texto de PDF, separa matérias e tópicos, acha banca e data da prova.
(function (raiz) {
  const MAI = 'A-ZÁÂÃÀÉÊÍÓÔÕÚÜÇ';
  const letras = s => s.replace(/[^\p{L}]/gu, '');
  const caps = s => { const l = letras(s); return l.length >= 3 && l.replace(/[^\p{Lu}]/gu, '').length / l.length > .85; };
  const limpa = s => s.replace(/\s+/g, ' ').replace(/^[\s\-–—•·▪●○*.;:)]+/, '').replace(/[\s;:,.\-–—]+$/, '').trim();
  const PEQ = /^(de|da|do|das|dos|e|em|a|o|as|os|à|ao|para|com|no|na|nos|nas|por|ou)$/i;
  const SIG = /^(TI|TIC|AFO|LRF|ICMS|IPVA|ITCMD|ITCD|ISS|ISSQN|IPTU|ITBI|IBS|CBS|II|III|IV|VI|VII|I|V|SQL|CTN|SUS|LGPD|MCASP|SPED|CF|LC|EC|ECA|RH|SP|RJ|MG|AL|DF)$/;
  const titulo = s => !caps(s) ? s : s.split(' ').map((w, i) => { const n = w.replace(/[^\p{L}]/gu, ''); return SIG.test(n) ? w : i && PEQ.test(w) ? w.toLowerCase() : w.toLowerCase().replace(/\p{L}/u, c => c.toUpperCase()); }).join(' ');

  // Começos comuns de nome de matéria, para editais que não usam maiúsculas
  const NOME = new RegExp('^(no[çc][õo]es\\s+(de|b[áa]sicas)|fundamentos\\s+de|direitos?\\s|l[íi]ngua\\s|portugu[êe]s|ingl[êe]s|espanhol|matem[áa]tica|racioc[íi]nio|estat[íi]stica|contabilidade|auditoria|legisla[çc][ãa]o|inform[áa]tica|tecnologia\\s+da|administra[çc][ãa]o|economia|finan[çc]as|or[çc]amento|gest[ãa]o|[ée]tica|atualidades|conhecimentos\\s|reda[çc][ãa]o|arquivologia|hist[óo]ria|geografia|f[íi]sica|qu[íi]mica|biologia|engenharia|seguran[çc]a|banco\\s+de\\s+dados|ci[êe]ncia|intelig[êe]ncia\\s+artificial|desenvolvimento\\s+de|redes|infraestrutura|governan[çc]a|pol[íi]ticas?\\s+p[úu]blicas?|pol[íi]tica|sa[úu]de|enfermagem|psicologia|servi[çc]o\\s+social|pedagogia|did[áa]tica|educa[çc][ãa]o|com[ée]rcio|criminologia|criminal[íi]stica|medicina|farm[áa]cia|marketing|vendas|atendimento|controle\\s+(interno|externo)|realidade\\s|processo\\s|regimento|lei\\s+org[âa]nica|estat[úu]to|reforma\\s+tribut[áa]ria|perfil\\s)', 'i');
  const SECAO = /^(conhecimentos?\s+(b[áa]sicos?|gerais|comuns|espec[íi]ficos?|complementares)|conte[úu]dos?\s+program[áa]ticos?|objetos?\s+de\s+avalia[çc][ãa]o|programas?(\s+d[ae]s?\s+provas?)?|provas?\b|blocos?\b|m[óo]dulos?\b|cargos?\b|anexos?\b|grupos?\b|parte\b|n[íi]vel\b|habilidades|das?\s+(habilidades|conhecimentos|provas?|objetos))/i;
  const semNum = s => s.replace(/^\s*(?:[IVX]+\s*[-–.)]|\d+(?:\.\d+)*\s*[-–.)]?)\s*/, '');

  function limpaPdf(bruto) {
    let t = bruto.replace(/\r/g, '').replace(/\u00ad/g, '').replace(/[\u00a0\u2007\u202f\t]/g, ' ').replace(/[\u200b\ufeff]/g, '').replace(/(\p{Ll})-\n\s*(?=\p{Ll})/gu, '$1');
    const ls = t.split('\n').map(l => l.trim()), c = {};
    for (const l of ls) if (l.length > 8 && l.length < 140) c[l.replace(/\d+/g, '#')] = (c[l.replace(/\d+/g, '#')] || 0) + 1;
    return ls.filter(l => !(c[l.replace(/\d+/g, '#')] >= 3 && !/^\d+\s/.test(l)) && !/^(p[áa]gina\s*)?\d{1,3}(\s*(de|\/)\s*\d{1,3})?$/i.test(l) && !/^https?:\/\/\S+$/.test(l));
  }

  // "1 Assunto. 1.1 Sub. 2 Outro": corta só na sequência principal
  function numerados(txt) {
    const re = new RegExp('(^|[\\s.;:])(\\d{1,2})(?:\\s*[.)\\-–])?\\s+(?=["“\'(]?[' + MAI + '])', 'g'), pts = []; let esp = 1, m;
    while ((m = re.exec(txt))) {
      const n = +m[2], ant = txt.slice(Math.max(0, m.index - 22), m.index + 1);
      if (n === esp && !/(\bn[º°o.]*|art\.?|lei|decreto|súmula|cpc|nbc\s?t\w*|\d\.)\s*$/i.test(ant)) { pts.push([m.index + m[0].indexOf(m[2]), m.index + m[0].length]); esp++; }
      re.lastIndex = m.index + m[1].length + m[2].length;
    }
    if (pts.length < 2) return null;
    const r = pts.map((p, i) => limpa(txt.slice(p[1], i + 1 < pts.length ? pts[i + 1][0] : undefined))), a = limpa(txt.slice(0, pts[0][0]));
    return (a.length > 12 ? [a] : []).concat(r).filter(Boolean);
  }
  function porFrase(txt) {
    const g = []; let n = 0; // ponto dentro de parênteses não separa
    const prot = txt.replace(/\([^()]*\)/g, x => { g.push(x); return '\u0001' + (n++) + '\u0002'; }).replace(/\b(art|arts|n|nº|inc|dec|res|cap|prof|dr|sr|etc|ex|al|p|vol)\.\s/gi, '$1\u0003 ');
    let ps = prot.split(new RegExp('\\.\\s+(?=["“\'(\\u0001]?[' + MAI + '\\d])')); if (ps.length < 3 && /;\s/.test(prot)) ps = ps.flatMap(p => p.split(/;\s+/));
    return ps.map(s => limpa(s.replace(/\u0001(\d+)\u0002/g, (_, i) => g[i]).replace(/\u0003/g, '.'))).filter(s => s.length > 2);
  }
  const BUL = /^\s*(?:[•·▪●○*]|[-–—]\s|[a-z]\)\s)/;
  function topicos(ls) {
    const junto = ls.join(' '), nu = numerados(junto); if (nu) return nu;
    if (ls.filter(l => BUL.test(l)).length >= Math.max(2, ls.length * .4)) { const r = []; for (const l of ls) BUL.test(l) || !r.length ? r.push(l) : r[r.length - 1] += ' ' + l; return r.map(limpa); }
    const curtas = ls.length > 1 && ls.every(l => l.length < 90) && ls.filter(l => /[.;]\s+\S/.test(l)).length < ls.length * .25 && ls.filter((l, i) => i && /^\p{Ll}/u.test(l)).length < ls.length * .15;
    return curtas ? ls.map(limpa) : porFrase(junto);
  }

  function le(bruto) {
    let ls = limpaPdf(bruto), antes = false;
    // edital inteiro colado: fica só do conteúdo programático em diante
    { let k = -1; ls.forEach((l, i) => { if (l.length < 120 && /(conte[úu]dos?\s+program[áa]tic|objetos?\s+de\s+avalia[çc][ãa]o)/i.test(l) && (caps(l) || /^(anexo|\d)/i.test(l))) k = i; }); if (k > 0) { antes = true; ls = ls.slice(k); } }
    let t = ls.join('\n').replace(new RegExp('([.;]\\s+)([' + MAI + '][' + MAI + '0-9 ,\\-–()\\/]{5,110}:)\\s*(?=["“(]?[\\d' + MAI + '])', 'g'), (_, a, b) => a + '\n' + b + ' ');
    const blocos = /\n\s*\n/.test(t.trim());
    ls = t.split('\n');
    const mats = []; let cur = null, vazio = true, secao = '';
    const abre = (n, resto) => { n = titulo(limpa(semNum(n))); const j = mats.find(m => m.n.toLowerCase() === n.toLowerCase()); if (j) { cur = j; } else { cur = { n, l: [] }; mats.push(cur); } if (resto && resto.trim()) cur.l.push(resto.trim()); };
    const prox = i => { for (let k = i + 1; k < ls.length; k++) if (ls[k].trim()) return ls[k].trim(); return ''; };
    for (let i = 0; i < ls.length; i++) {
      const ln = ls[i].trim(); if (!ln) { vazio = true; continue; }
      const ant = cur && cur.l.length ? cur.l[cur.l.length - 1] : '', frase = !ant || /[.;:!?)]$/.test(ant) || vazio, c = ln.match(/^(.{3,110}?)\s*:\s*(.*)$/), cab = c && semNum(c[1]), S = semNum(ln);
      if (c && caps(cab) && !SECAO.test(cab)) { abre(c[1], c[2]); vazio = false; continue; }
      if (c && !caps(cab) && frase && cab.length < 75 && !/[.;]/.test(cab) && NOME.test(cab) && !/^\d+\.\d/.test(ln) && (/^["“(]?\d|^$/.test(c[2]) || !cur || vazio || !/^\d/.test(ln)) && (!cur || !numerandoAinda(cur.l, ln)) && !SECAO.test(cab)) { abre(c[1], c[2]); vazio = false; continue; }
      if (c && caps(cab) && c[2]) { secao = titulo(limpa(cab)); abre(secao, c[2]); vazio = false; continue; }
      if (caps(S) && (letras(S).length > 5 || NOME.test(S)) && S.length < 120 && !/[.;]$/.test(S) && !(SIG.test(S))) { if (SECAO.test(S)) { cur = null; secao = titulo(limpa(S.replace(/:.*$/, ''))); } else abre(ln, ''); vazio = false; continue; }
      if (SECAO.test(S) && S.length < 90 && !/[.;]$/.test(S) && (frase || vazio) && !/^\d/.test(prox(i)) ) { cur = null; secao = titulo(limpa(S.replace(/:.*$/, ''))); vazio = false; continue; }
      if (!c && frase && S.length < 70 && !/[.;,]$/.test(S) && NOME.test(S) && !/^\d+\.\d/.test(ln) && (/^["“(]?1[\s.)-]/.test(prox(i)) || (vazio && prox(i)) || (!cur)) && !(cur && numerandoAinda(cur.l, ln))) { abre(ln, ''); vazio = false; continue; }
      // lista simples: primeira linha de cada bloco separado por linha em branco é a matéria
      if (blocos && vazio && !/^\d|[.;,:]$/.test(ln) && ln.length < 60 && !BUL.test(ln) && ls[i + 1] && ls[i + 1].trim() && !(cur && !cur.l.length)) { abre(ln, ''); vazio = false; continue; }
      if (!cur) { const j = secao && mats.find(m => m.n === secao); if (j) cur = j; else { cur = { n: secao || 'Matéria sem nome', l: [] }; mats.push(cur); } }
      cur.l.push(ln); vazio = false;
    }
    if (mats.length > 1 && mats[0].n === 'Matéria sem nome' && !numerados(mats[0].l.join(' '))) { mats.shift(); antes = true; }
    let r = mats.map(m => ({ n: m.n, ts: topicos(m.l).filter(x => letras(x).length > 1) }));
    r = r.some(m => m.ts.length) ? r.filter(m => m.ts.length) : r.map(m => ({ n: m.n, ts: ['Conteúdo de ' + m.n] }));
    return { mats: r, antes, ...pistas(bruto) };
  }
  // "3 Noções de contabilidade: ..." no meio de uma lista numerada é tópico, não matéria
  function numerandoAinda(l, ln) { const m = ln.match(/^(\d{1,2})[\s.)-]/); if (!m || +m[1] === 1) return false; return new RegExp('(^|[\\s.;])' + (+m[1] - 1) + '[\\s.)-]').test(l.join(' ')); }

  // ---------- pistas: banca, data da prova, nome ----------
  const BAN = [['Cebraspe', /cebraspe|cespe/i], ['FGV', /\bFGV\b|funda[çc][ãa]o\s+get[úu]lio/i], ['FCC', /\bFCC\b|funda[çc][ãa]o\s+carlos\s+chagas/i], ['Vunesp', /vunesp/i], ['Cesgranrio', /cesgranrio/i], ['Quadrix', /quadrix/i], ['IBFC', /\bIBFC\b/], ['Instituto AOCP', /\bAOCP\b/], ['Consulplan', /consulplan/i], ['Idecan', /\bidecan\b/i], ['Fundatec', /fundatec/i], ['IADES', /\bIADES\b/], ['Fepese', /fepese/i], ['Selecon', /\bselecon\b/i], ['Avança SP', /avan[çc]a\s*sp/i]];
  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function pistas(t) {
    const banca = (BAN.map(([n, r]) => [n, (t.match(new RegExp(r.source, r.flags + 'g')) || []).length]).sort((a, b) => b[1] - a[1]).find(x => x[1]) || [])[0] || '';
    const P = n => String(n).padStart(2, '0'); let prova = '', m;
    const re = /(\d{1,2})\s*(?:º|°)?\s*(?:\/(\d{1,2})\/(\d{4})|de\s+([a-zç]+)\s+de\s+(\d{4}))/gi;
    while ((m = re.exec(t))) { const mes = m[2] ? +m[2] : MES.indexOf(m[4].toLowerCase()) + 1; if (!mes || mes > 12) continue; const ctx = t.slice(Math.max(0, m.index - 140), m.index).toLowerCase(); if (/provas?\s+objetivas?/.test(ctx) && !/(gabarito|resultado|recurso|consulta|local|hor[áa]rio|edital\s+de\s+convoca)[^.]*$/.test(ctx.slice(ctx.search(/provas?\s+objetivas?(?!.*provas?\s+objetivas?)/)))) { prova = `${m[3] || m[5]}-${P(mes)}-${P(+m[1])}`; break; } }
    return { banca, prova };
  }

  // Formato de texto editável: "# Matéria" e um tópico por linha
  const paraTexto = mats => mats.map(m => '# ' + m.n + '\n' + m.ts.map(t => (t.n || t)).join('\n')).join('\n\n');
  function deTexto(s) { const r = []; let c = null; for (let l of s.split('\n')) { l = l.trim(); if (!l) continue; if (l[0] === '#') { c = { n: limpa(l.replace(/^#+/, '')) || 'Matéria sem nome', ts: [] }; r.push(c); } else { if (!c) { c = { n: 'Matéria sem nome', ts: [] }; r.push(c); } c.ts.push(limpa(l)); } } return r; }

  // Título curto de um tópico comprido: o que vem antes do primeiro subitem
  function curto(n) { const s = n.replace(/^\d{1,2}(?:\.\d{1,2})*\.?\s+(?=\p{Lu})/u, '').split(/\.?\s(?=\d{1,2}\.\d{1,2}(?!\d)(?:\.\d+)*\.?\s+[\p{Lu}"“(])/u)[0], p = s.length > 64 && s.indexOf(':') > 5 ? s.slice(0, s.indexOf(':')) : s; return limpa(p.length > 120 ? p.slice(0, 117).replace(/\s\S*$/, '') + '…' : p); }

  const api = { curto, le, titulo, limpa, paraTexto, deTexto, pistas };
  raiz.Edital = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
