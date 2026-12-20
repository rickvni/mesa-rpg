/* ===== MesaCore: regras do jogo e fusão de fichas =====
   Usado pelo programa do mestre, pelo app do jogador e (depois) pelo servidor online.
   Não depende de nada: roda no navegador e no Node. Não contém dados do jogo (itens, valores, encantamentos). */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.MesaCore = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ATR = ['For', 'Int', 'Des', 'Res', 'Sor'];
  const ATR_NOME = { For: 'Força', Int: 'Inteligência', Des: 'Agilidade', Res: 'Resistência', Sor: 'Sorte' };
  const SLOTS = [
    { k: 'capacete', nome: 'Capacete', aceita: 'capacetes' },
    { k: 'peitoral', nome: 'Peitoral', aceita: 'armaduras de peitoral' },
    { k: 'calca', nome: 'Calça', aceita: 'calças' },
    { k: 'arma', nome: 'Arma', aceita: 'armas' },
    { k: 'escudo', nome: 'Escudo', aceita: 'escudos ou armas de mão secundária' },
    { k: 'esp1', nome: 'Especial 1', aceita: 'itens especiais' },
    { k: 'esp2', nome: 'Especial 2', aceita: 'itens especiais' }
  ];
  const SLOT_POR_K = {}; SLOTS.forEach(s => SLOT_POR_K[s.k] = s);
  // nome que o programa antigo usava para cada espaço (jogador.equip = [{slot, item}])
  const SLOT_DE_NOME = { capacete: 'capacete', peitoral: 'peitoral', calca: 'calca', arma: 'arma', escudo: 'escudo', 'especial 1': 'esp1', 'especial 2': 'esp2' };
  const semAcento = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const slotDeNome = nome => SLOT_DE_NOME[semAcento(nome)] || null;

  const clone = x => JSON.parse(JSON.stringify(x));
  const inteiro = (v, min = 0, max = 999999) => { const n = Math.round(+v); return isFinite(n) ? Math.min(max, Math.max(min, n)) : min; };

  // ---------- tipos de item e regras de equipar ----------
  function especie(i) {
    if (!i) return null;
    if (i.tipo === 'pocao') return 'pocao';
    if (i.tipo === 'especial') return 'especial';
    const c = semAcento(i.cat);
    if (/escudo/.test(c)) return 'escudo';
    if (/capacete/.test(c)) return 'capacete';
    if (/armadura/.test(c)) return 'peitoral';
    if (/calca/.test(c)) return 'calca';
    return 'arma';
  }
  const ehArmadura = i => ['escudo', 'capacete', 'peitoral', 'calca'].includes(especie(i));
  const NOME_ESPECIE = { capacete: 'um capacete', peitoral: 'uma armadura de peitoral', calca: 'uma calça', escudo: 'um escudo', arma: 'uma arma', especial: 'um item especial', pocao: 'uma poção' };
  function slotAceita(slot, item) {
    const e = especie(item);
    switch (slot) {
      case 'capacete': case 'peitoral': case 'calca': case 'arma': return e === slot;
      case 'escudo': return e === 'escudo' || e === 'arma';
      case 'esp1': case 'esp2': return e === 'especial';
    }
    return false;
  }
  // espaço usado pelo botão "Equipar" do Inventário
  function slotPadrao(item, eq) {
    const e = especie(item);
    if (e === 'especial') return !eq.esp1 ? 'esp1' : !eq.esp2 ? 'esp2' : 'esp1';
    return ['capacete', 'peitoral', 'calca', 'escudo', 'arma'].includes(e) ? e : null;
  }
  // atributos que faltam para usar o item: [[atributo, exigido, atual], ...]
  function faltas(item, atr) {
    return ATR.filter(k => item && item.req && +item.req[k] > (atr[k] || 0)).map(k => [k, +item.req[k], atr[k] || 0]);
  }
  const reducao = v => Math.ceil(Math.max(0, +v || 0) / 4);   // regra: defesa ÷ 4, sem vírgula, arredondando para cima

  // ---------- ficha como documento ----------
  // doc = { id, r: {chave: {v, t}}, inv: {id: {...}}, cond: {id: {...}} }   (t = hora da última alteração, em ms)
  const docNovo = id => ({ id, r: {}, inv: {}, cond: {}, ev: {} });
  const reg = (doc, k, padrao) => { const x = doc.r[k]; return x === undefined ? padrao : x.v; };
  const setReg = (doc, k, v, t) => { doc.r[k] = { v, t: t == null ? Date.now() : t }; return doc; };
  const novoId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const TEXTOS = ['nome', 'classe', 'signo', 'raca', 'altura', 'peso', 'lore', 'anot'];
  const NUMEROS = ['level', 'exp', 'ajustePV', 'ajusteDef', 'ajusteMag', 'For', 'Int', 'Des', 'Res', 'Sor', 'pv', 'ouro'];

  function valores(doc) {   // leitura prática (com padrões) dos registros
    const v = { eq: {}, pa: [], enc: {} };
    TEXTOS.forEach(k => v[k] = String(reg(doc, k, '')));
    NUMEROS.forEach(k => v[k] = +reg(doc, k, 0) || 0);
    SLOTS.forEach(s => v.eq[s.k] = +reg(doc, 'eq.' + s.k, 0) || 0);
    for (let i = 0; i < 10; i++) v.pa[i] = !!reg(doc, 'pa.' + i, 0);
    Object.keys(doc.r).forEach(k => { if (k.startsWith('enc.') && doc.r[k].v) v.enc[+k.slice(4)] = true; });
    return v;
  }

  // ----- inventário -----
  const porOrdem = (a, b) => (a.em - b.em) || (a.id < b.id ? -1 : 1);
  const invAtivos = doc => Object.values(doc.inv).filter(e => !e.del).sort(porOrdem);
  function invAdd(doc, item, qtd, origem, t) {
    t = t == null ? Date.now() : t;
    const id = novoId('i'); doc.inv[id] = { id, item: +item, qtd: inteiro(qtd || 1, 1, 999), origem, em: t, t, del: false }; return id;
  }
  function invSetQtd(doc, id, qtd, t) { const e = doc.inv[id]; if (!e) return; e.qtd = Math.max(0, qtd); if (e.qtd <= 0) { e.del = true; e.qtd = Math.max(1, e.qtd); } e.t = t == null ? Date.now() : t; }
  function invDel(doc, id, t) { const e = doc.inv[id]; if (e) { e.del = true; e.t = t == null ? Date.now() : t; } }
  function invTirarUma(doc, itemN, t) {   // tira uma unidade (da entrada mais antiga). devolve true se tirou
    const e = invAtivos(doc).find(x => x.item === +itemN); if (!e) return false;
    if (e.qtd > 1) invSetQtd(doc, e.id, e.qtd - 1, t); else invDel(doc, e.id, t);
    return true;
  }
  // soma as unidades iguais para mostrar: [{item, qtd, entradas:[...]}]
  function invAgrupado(doc) {
    const m = new Map();
    invAtivos(doc).forEach(e => { if (!m.has(e.item)) m.set(e.item, { item: e.item, qtd: 0, entradas: [] }); const g = m.get(e.item); g.qtd += e.qtd; g.entradas.push(e); });
    return [...m.values()];
  }

  // ----- condições extras -----
  const condAtivas = doc => Object.values(doc.cond).filter(e => !e.del).sort(porOrdem);
  function condAdd(doc, texto, origem, t) { t = t == null ? Date.now() : t; const id = novoId('c'); doc.cond[id] = { id, texto: String(texto).slice(0, 500), origem, em: t, t, del: false }; return id; }
  function condEdit(doc, id, texto, t) { const e = doc.cond[id]; if (e) { e.texto = String(texto).slice(0, 500); e.t = t == null ? Date.now() : t; } }
  function condDel(doc, id, t) { const e = doc.cond[id]; if (e) { e.del = true; e.t = t == null ? Date.now() : t; } }

  // ---------- cálculos da ficha ----------
  function pvMax(v, classes) {
    const c = (classes || []).find(x => semAcento(x.classe) === semAcento(v.classe));
    return 10 + (v.Res || 0) * (c ? c.mult : 0) + (v.ajustePV || 0);
  }
  // soma dos equipamentos. `cat` = { n: item }. Defesa soma todos os itens (algumas armas têm Def); Defesa mágica soma a coluna "atq" das armaduras e escudos.
  function combate(v, cat) {
    let def = 0, mag = 0, ataque = null, secundaria = null;
    SLOTS.forEach(s => {
      const i = cat[v.eq[s.k]]; if (!i) return;
      def += Math.round(+i.defesa || 0);
      if (ehArmadura(i)) mag += Math.round(+i.atq || 0);
      else if (s.k === 'arma') ataque = i;
      else if (s.k === 'escudo' && especie(i) === 'arma') secundaria = i;
    });
    def += v.ajusteDef; mag += v.ajusteMag;
    return { def, mag, redDef: reducao(def), redMag: reducao(mag), ataque, secundaria };
  }
  // tabela = [{level, xp}] com a XP acumulada de cada nível (xp do nível N = EXP para chegar ao nível N)
  function xpInfo(level, exp, tabela) {
    const xp = n => { const x = (tabela || []).find(t => t.level === n); return x ? Math.round(x.xp) : null; };
    const a = xp(level), b = xp(level + 1);
    if (a == null || b == null) return { atual: a, prox: null, ganho: 0, faixa: 0, faltam: 0, pct: 100, pode: false, max: true };
    const faixa = b - a, ganho = exp - a;
    return { atual: a, prox: b, ganho, faixa, faltam: Math.max(0, b - exp), pct: Math.max(0, Math.min(100, ganho / faixa * 100)), pode: exp >= b, max: false };
  }

  // ---------- fusão (merge) ----------
  const vence = (x, y) => x.t !== y.t ? x.t > y.t : JSON.stringify(x) >= JSON.stringify(y);
  function fundirLista(a, b) {
    const out = {};
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(id => {
      const x = a[id], y = b[id];
      if (!x) out[id] = clone(y); else if (!y) out[id] = clone(x);
      else if (x.t !== y.t) out[id] = clone(x.t > y.t ? x : y);
      else out[id] = clone(x.del ? x : y.del ? y : (JSON.stringify(x) >= JSON.stringify(y) ? x : y));
    });
    return out;
  }
  function fundir(a, b) {
    const out = docNovo(a.id || b.id);
    new Set([...Object.keys(a.r), ...Object.keys(b.r)]).forEach(k => {
      const x = a.r[k], y = b.r[k];
      out.r[k] = !x ? clone(y) : !y ? clone(x) : clone(vence(x, y) ? x : y);
    });
    out.inv = fundirLista(a.inv, b.inv); out.cond = fundirLista(a.cond, b.cond); out.ev = fundirLista(a.ev || {}, b.ev || {});
    return out;
  }

  // ---------- o que cada lado pode gravar ----------
  const SO_MESTRE = /^(nome|classe|level|exp|signo|ajustePV|ajusteDef|ajusteMag|enc\..+)$/;
  function regValido(k, v) {   // devolve o valor limpo ou undefined se a chave/valor não é aceito do jogador
    if (/^(For|Int|Des|Res|Sor|pv|ouro)$/.test(k)) return inteiro(v, 0, 99999);
    if (/^(raca|altura|peso)$/.test(k)) return String(v ?? '').slice(0, 60);
    if (/^(lore|anot)$/.test(k)) return String(v ?? '').slice(0, 4000);
    if (/^eq\.(capacete|peitoral|calca|arma|escudo|esp1|esp2)$/.test(k)) return inteiro(v, 0, 9999);
    if (/^pa\.[0-9]$/.test(k)) return v ? 1 : 0;
    return undefined;
  }
  // `cat` = { n: item } (para conferir o número dos itens). `agora` = hora do servidor.
  function aplicarJogador(servidor, patch, agora, cat) {
    const out = clone(servidor), teto = agora + 60000;
    Object.entries(patch.r || {}).forEach(([k, x]) => {
      if (!x || SO_MESTRE.test(k)) return;
      let v = regValido(k, x.v); if (v === undefined) return;
      if (k.startsWith('eq.') && v) { const i = cat && cat[v]; if (!i || !slotAceita(k.slice(3), i)) return; }
      const t = Math.min(+x.t || 0, teto), at = out.r[k];
      if (!at || t > at.t) out.r[k] = { v, t };
    });
    Object.entries(patch.inv || {}).forEach(([id, e]) => {
      if (!e) return; const t = Math.min(+e.t || 0, teto), at = out.inv[id];
      if (!at) {
        if (e.origem !== 'jogador' || !(cat && cat[+e.item])) return;
        out.inv[id] = { id, item: +e.item, qtd: inteiro(e.qtd || 1, 1, 999), origem: 'jogador', em: Math.min(+e.em || t, teto), t, del: !!e.del };
      } else if (t > at.t) { at.qtd = inteiro(e.qtd || 1, 1, 999); at.del = !!e.del; at.t = t; }
    });
    Object.entries(patch.cond || {}).forEach(([id, e]) => {
      if (!e) return; const t = Math.min(+e.t || 0, teto), at = out.cond[id];
      if (!at) { if (e.origem !== 'jogador') return; out.cond[id] = { id, texto: String(e.texto || '').slice(0, 500), origem: 'jogador', em: Math.min(+e.em || t, teto), t, del: !!e.del }; }
      else if (at.origem === 'jogador' && t > at.t) { at.texto = String(e.texto || '').slice(0, 500); at.del = !!e.del; at.t = t; }
    });
    out.ev = out.ev || {};
    Object.entries(patch.ev || {}).forEach(([id, e]) => {   // histórico: o jogador só cria/atualiza os próprios registros
      if (!e || e.quem !== 'j' || !EV_TIPOS[e.tipo] || typeof id !== 'string' || id.length > 40) return;
      const t = Math.min(+e.t || 0, teto), at = out.ev[id];
      const novo = { id, t, quem: 'j', tipo: e.tipo, txt: String(e.txt || '').slice(0, 240) };
      if (e.k) novo.k = String(e.k).slice(0, 20);
      if (e.de !== undefined) novo.de = typeof e.de === 'number' ? e.de : String(e.de).slice(0, 60);
      if (e.para !== undefined) novo.para = typeof e.para === 'number' ? e.para : String(e.para).slice(0, 60);
      if (!at) { if (Object.keys(out.ev).length < 50000) out.ev[id] = novo; }
      else if (at.quem === 'j' && t > at.t) out.ev[id] = novo;
    });
    return out;
  }
  function aplicarMestre(servidor, patch, agora) {
    const teto = agora + 60000, p = clone(patch);
    Object.values(p.r || {}).forEach(x => { x.t = Math.min(+x.t || 0, teto); });
    ['inv', 'cond', 'ev'].forEach(l => Object.values(p[l] || {}).forEach(x => { x.t = Math.min(+x.t || 0, teto); }));
    p.r = p.r || {}; p.inv = p.inv || {}; p.cond = p.cond || {}; p.ev = p.ev || {};
    return fundir(servidor, p);
  }

  // ---------- diferenças e resumo em português ----------
  const ROT = { For: 'Força', Int: 'Inteligência', Des: 'Agilidade', Res: 'Resistência', Sor: 'Sorte', pv: 'PV', ouro: 'Ouro', raca: 'Raça', altura: 'Altura', peso: 'Peso', lore: 'História', anot: 'Anotações', nome: 'Nome', classe: 'Classe', level: 'Nível', exp: 'EXP', signo: 'Signo', ajustePV: 'Ajuste de PV máximo', ajusteDef: 'Ajuste de defesa', ajusteMag: 'Ajuste de defesa mágica' };
  const vReg = (d, k) => d && d.r[k] ? d.r[k].v : undefined;
  const norm0 = v => (v === undefined || v === null || v === '' ? 0 : v);
  // lista de mudanças de `a` para `b`
  function diffDoc(a, b) {
    const out = [];
    new Set([...Object.keys(a.r), ...Object.keys(b.r)]).forEach(k => {
      const x = norm0(vReg(a, k)), y = norm0(vReg(b, k));
      if (x !== y) out.push({ tipo: 'reg', k, de: x, para: y });
    });
    new Set([...Object.keys(a.inv), ...Object.keys(b.inv)]).forEach(id => {
      const x = a.inv[id], y = b.inv[id], xa = x && !x.del, ya = y && !y.del;
      if (!xa && ya) out.push({ tipo: 'inv+', e: y });
      else if (xa && !ya) out.push({ tipo: 'inv-', e: x });
      else if (xa && ya && x.qtd !== y.qtd) out.push({ tipo: 'invq', e: y, de: x.qtd, para: y.qtd });
    });
    new Set([...Object.keys(a.cond), ...Object.keys(b.cond)]).forEach(id => {
      const x = a.cond[id], y = b.cond[id], xa = x && !x.del, ya = y && !y.del;
      if (!xa && ya) out.push({ tipo: 'cond+', e: y });
      else if (xa && !ya) out.push({ tipo: 'cond-', e: x });
      else if (xa && ya && x.texto !== y.texto) out.push({ tipo: 'condx', e: y, de: x.texto, para: y.texto });
    });
    return out;
  }
  // ctx = { nomeItem(n), traco(i) }
  function descrever(difs, ctx) {
    const nome = n => (ctx && ctx.nomeItem ? ctx.nomeItem(n) : '') || ('item ' + n);
    const out = [];
    difs.forEach(d => {
      if (d.tipo === 'reg') {
        const k = d.k;
        if (k.startsWith('eq.')) {
          const s = SLOT_POR_K[k.slice(3)].nome;
          out.push(!d.para ? `tirou ${nome(d.de)} do espaço ${s}` : !d.de ? `equipou ${nome(d.para)} no espaço ${s}` : `trocou ${nome(d.de)} por ${nome(d.para)} no espaço ${s}`);
        } else if (k.startsWith('pa.')) {
          const t = ctx && ctx.traco ? ctx.traco(+k.slice(3)) : 'passiva ' + (+k.slice(3) + 1);
          out.push(d.para ? `liberou a passiva ${t}` : `desfez a passiva ${t}`);
        } else if (k.startsWith('enc.')) {
          out.push(d.para ? `encantamento liberado em ${nome(+k.slice(4))}` : `encantamento de ${nome(+k.slice(4))} bloqueado de novo`);
        } else if (k === 'lore' || k === 'anot') out.push(`alterou ${ROT[k] === 'História' ? 'a história' : 'as anotações'}`);
        else { const vz = x => (x === '' || (x === 0 && !NUMEROS.includes(k))) ? '(vazio)' : x; out.push(`${ROT[k] || k} ${vz(d.de)} → ${vz(d.para)}`); }
      }
      else if (d.tipo === 'inv+') out.push(`adicionou ${nome(d.e.item)} ×${d.e.qtd}`);
      else if (d.tipo === 'inv-') out.push(`removeu ${nome(d.e.item)}`);
      else if (d.tipo === 'invq') out.push(`${nome(d.e.item)}: ${d.de} → ${d.para}`);
      else if (d.tipo === 'cond+') out.push(`condição nova: "${d.e.texto}"`);
      else if (d.tipo === 'cond-') out.push(`condição removida: "${d.e.texto}"`);
      else if (d.tipo === 'condx') out.push(`condição alterada: "${d.para}"`);
    });
    return out;
  }
  // chaves mexidas nos dois lados desde `base` (só registros). `local` e `remoto` são os documentos antes da fusão.
  function conflitos(base, local, remoto) {
    const out = [];
    new Set([...Object.keys(local.r), ...Object.keys(remoto.r)]).forEach(k => {
      const b = norm0(vReg(base, k)), l = norm0(vReg(local, k)), r = norm0(vReg(remoto, k));
      if (l !== b && r !== b && l !== r) out.push({ k, local: l, remoto: r, venceu: vence(local.r[k], remoto.r[k]) ? 'local' : 'remoto', t: Math.max(local.r[k].t, remoto.r[k].t) });
    });
    return out;
  }


  // ---------- histórico do personagem ----------
  // Cada registro: { id, t (hora da última alteração), quem: 'j' jogador | 'm' mestre, tipo, txt, k?, de?, para? }
  // Os registros só são somados (nunca apagados). "Limpar histórico" no app só esconde na tela do jogador.
  const EV_TIPOS = { dano: 'Dano', cura: 'Cura', pv: 'PV', exp: 'EXP', nivel: 'Nível', atributo: 'Atributo', ouro: 'Ouro', item: 'Item', equip: 'Equipamento', pocao: 'Poção', passiva: 'Passiva', condicao: 'Condição', encantamento: 'Encantamento', ficha: 'Ficha', outro: 'Outro' };
  const EV_GRUPOS = [['todos', 'Tudo', null], ['vida', 'Dano e cura', ['dano', 'cura', 'pv']], ['nivel', 'Nível e EXP', ['exp', 'nivel']], ['itens', 'Itens', ['item', 'equip', 'pocao', 'encantamento', 'ouro']], ['outros', 'Outros', ['atributo', 'passiva', 'condicao', 'ficha', 'outro']]];
  const EV_REG = /^(For|Int|Des|Res|Sor|pv|ouro|exp|level|classe|signo|nome|raca|altura|peso|ajustePV|ajusteDef|ajusteMag|lore|anot|eq\.[a-z0-9]+|pa\.[0-9]|enc\.[0-9]+)$/;
  const JANELA_NUM = 12000, JANELA_TXT = 300000;   // alterações seguidas no mesmo campo viram um registro só
  // valores já registrados no histórico (o que for diferente disso gera um registro novo)
  function evSnap(doc) {
    const s = { r: {}, inv: {}, cond: {} };
    Object.keys(doc.r).forEach(k => { if (EV_REG.test(k)) s.r[k] = doc.r[k].v; });
    Object.values(doc.inv).forEach(e => { if (!e.del) s.inv[e.id] = { item: e.item, qtd: e.qtd, origem: e.origem }; });
    Object.values(doc.cond).forEach(e => { if (!e.del) s.cond[e.id] = { texto: e.texto, origem: e.origem }; });
    return s;
  }
  function evAdd(doc, e, t) {
    t = t == null ? Date.now() : t; doc.ev = doc.ev || {};
    const id = novoId('e'), o = { id, t, quem: e.quem === 'm' ? 'm' : 'j', tipo: EV_TIPOS[e.tipo] ? e.tipo : 'outro', txt: String(e.txt || '').slice(0, 240) };
    if (e.k) o.k = e.k; if (e.de !== undefined) o.de = e.de; if (e.para !== undefined) o.para = e.para;
    doc.ev[id] = o; return id;
  }
  // junta com o registro anterior do mesmo campo (se foi há pouco tempo); devolve true se juntou
  function evJuntar(doc, quem, k, t, janela, para, fmt) {
    let ult = null;
    Object.values(doc.ev || {}).forEach(e => { if (e.k === k && e.quem === quem && e.de !== undefined && t - e.t >= 0 && t - e.t <= janela && (!ult || e.t > ult.t)) ult = e; });
    if (!ult) return false;
    ult.para = para; ult.t = t; ult.txt = fmt(ult.de, para); return true;
  }
  // compara o que está no documento com o que já foi registrado e cria os registros que faltam.
  // ctx = { nomeItem(n), traco(i), ehPocao(n) }; opc = { agora, tempoDe(chave) }. Devolve { hv, novos }.
  function evRegistrar(doc, hv, quem, ctx, opc) {
    opc = opc || {}; const agora = opc.agora || Date.now(), novo = evSnap(doc);
    if (!hv) return { hv: novo, novos: 0 };
    doc.ev = doc.ev || {};
    const nome = n => ctx.nomeItem(n), tp = k => (opc.tempoDe ? opc.tempoDe(k) : 0) || agora, ehP = n => ctx.ehPocao && ctx.ehPocao(n);
    let novos = 0; const add = (e, t) => { evAdd(doc, { quem, ...e }, t); novos++; };
    const mostra = v => (v === '' || v === undefined || v === null || v === 0) ? '(vazio)' : v;
    const chaves = new Set([...Object.keys(hv.r), ...Object.keys(novo.r)]), eqItens = new Set(), listaReg = [];
    chaves.forEach(k => { const a = norm0(hv.r[k]), b = norm0(novo.r[k]); if (a !== b) listaReg.push([k, a, b]); });
    listaReg.forEach(([k, a, b]) => { if (k.startsWith('eq.')) { if (a) eqItens.add(+a); if (b) eqItens.add(+b); } });
    listaReg.forEach(([k, a, b]) => {
      const t = tp(k);
      if (k.startsWith('eq.')) {
        const s = SLOT_POR_K[k.slice(3)].nome;
        add({ tipo: 'equip', txt: !b ? `Tirou ${nome(a)} do espaço ${s}` : !a ? `Equipou ${nome(b)} no espaço ${s}` : `Trocou ${nome(a)} por ${nome(b)} no espaço ${s}` }, t);
      } else if (k.startsWith('pa.')) {
        const tr = ctx.traco ? ctx.traco(+k.slice(3)) : 'passiva ' + (+k.slice(3) + 1);
        add({ tipo: 'passiva', txt: b ? `Liberou a passiva ${tr}` : `Desfez a passiva ${tr}` }, t);
      } else if (k.startsWith('enc.')) {
        add({ tipo: 'encantamento', txt: b ? `Encantamento de ${nome(+k.slice(4))} liberado` : `Encantamento de ${nome(+k.slice(4))} escondido de novo` }, t);
      } else if (k === 'lore' || k === 'anot') {
        const txt = k === 'lore' ? 'Alterou a história' : 'Alterou as anotações';
        if (!evJuntar(doc, quem, k, t, JANELA_TXT, b, () => txt)) add({ tipo: 'ficha', txt, k, de: 1, para: 1 }, t);
      } else if (/^(For|Int|Des|Res|Sor)$/.test(k) || k === 'pv' || k === 'ouro' || k === 'exp' || k === 'level' || /^ajuste/.test(k)) {
        const tipo = k === 'pv' ? 'pv' : k === 'ouro' ? 'ouro' : k === 'exp' ? 'exp' : k === 'level' ? 'nivel' : /^ajuste/.test(k) ? 'ficha' : 'atributo';
        const rot = k === 'pv' ? (quem === 'm' ? 'PV alterado pelo mestre' : 'PV ajustado') : (ROT[k] || k);
        const fmt = (de, para) => k === 'pv' ? `${rot}: ${de} → ${para}` : `${rot} ${de} → ${para}`;
        if (!evJuntar(doc, quem, k, t, JANELA_NUM, b, fmt)) add({ tipo, txt: fmt(a, b), k, de: a, para: b }, t);
      } else {
        add({ tipo: 'ficha', txt: `${ROT[k] || k}: ${mostra(a)} → ${mostra(b)}` }, t);
      }
    });
    // inventário
    const itensId = new Set([...Object.keys(hv.inv), ...Object.keys(novo.inv)]);
    itensId.forEach(id => {
      const x = hv.inv[id], y = novo.inv[id], item = (y || x).item; if (eqItens.has(item)) return;
      const t = (doc.inv[id] && (y ? (x ? doc.inv[id].t : doc.inv[id].em) : doc.inv[id].t)) || agora, p = ehP(item), n = nome(item), tipo = p ? 'pocao' : 'item';
      if (!x && y) add({ tipo, txt: y.origem === 'mestre' ? `Recebeu do mestre: ${n} ×${y.qtd}` : `Adicionou ao inventário: ${n} ×${y.qtd}` }, t);
      else if (x && !y) add({ tipo, txt: p ? `Usou a poção ${n} (era a última)` : `Removeu do inventário: ${n}` }, t);
      else if (x.qtd !== y.qtd) {
        if (y.qtd < x.qtd) add({ tipo, txt: p ? `Usou a poção ${n} (restam ${y.qtd})` : `Removeu ${x.qtd - y.qtd} de ${n} (restam ${y.qtd})` }, t);
        else add({ tipo, txt: `Mais ${y.qtd - x.qtd} de ${n} (total ${y.qtd})` }, t);
      }
    });
    // condições extras
    new Set([...Object.keys(hv.cond), ...Object.keys(novo.cond)]).forEach(id => {
      const x = hv.cond[id], y = novo.cond[id], c = doc.cond[id], t = (c && c.t) || agora;
      if (!x && y) add({ tipo: 'condicao', txt: `Nova condição extra: "${y.texto}"` }, (c && c.em) || t);
      else if (x && !y) add({ tipo: 'condicao', txt: `Condição extra removida: "${x.texto}"` }, t);
      else if (x.texto !== y.texto) add({ tipo: 'condicao', txt: `Condição extra alterada: "${y.texto}"` }, t);
    });
    return { hv: novo, novos };
  }
  const evLista = doc => Object.values((doc && doc.ev) || {}).sort((a, b) => (b.t - a.t) || (a.id < b.id ? 1 : -1));

  // ---------- catálogo para o app (sem valor em ouro e sem encantamento) ----------
  function hashTexto(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36); }
  function montarCatalogo(itens, encantamentoDe) {
    const catalogo = [], enc = {};
    itens.forEach(i => {
      const o = { n: i.n, nome: i.nome, cat: i.cat, tipo: i.tipo };
      if (i.desc) o.desc = i.desc;
      if (i.tipo === 'pocao') o.tp = i.ench;
      else { o.defesa = i.defesa === '' ? '' : Math.round(+i.defesa || 0); o.atq = ehArmadura(i) ? Math.round(+i.atq || 0) : (i.tipo === 'equip' ? String(i.atq) : ''); o.req = i.req || {}; const e = encantamentoDe(i); if (e) enc[i.n] = e; }
      catalogo.push(o);
    });
    return { catalogo, enc };
  }
  const mapaCatalogo = lista => { const m = {}; (lista || []).forEach(i => m[i.n] = i); return m; };

  return { ATR, ATR_NOME, SLOTS, SLOT_POR_K, slotDeNome, semAcento, clone, inteiro, especie, ehArmadura, NOME_ESPECIE, slotAceita, slotPadrao, faltas, reducao,
    docNovo, reg, setReg, novoId, valores, TEXTOS, NUMEROS, invAtivos, invAdd, invSetQtd, invDel, invTirarUma, invAgrupado, condAtivas, condAdd, condEdit, condDel,
    pvMax, combate, xpInfo, fundir, fundirLista, EV_TIPOS, EV_GRUPOS, evSnap, evAdd, evRegistrar, evLista, aplicarJogador, aplicarMestre, SO_MESTRE, ROT, diffDoc, descrever, conflitos, hashTexto, montarCatalogo, mapaCatalogo };
});
