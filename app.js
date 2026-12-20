/* ===== Aplicativo do jogador (Mesa de RPG) =====
   Guarda a ficha neste aparelho e troca informações com o mestre quando o jogador toca em Atualizar. */
(function () {
  'use strict';
  const MC = window.MesaCore, Banco = window.BancoApp;
  const CHAVE = 'mesa_jogador_v1';
  const $ = (s, e = document) => e.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const esperar = ms => new Promise(r => setTimeout(r, ms));
  const plural = (n, a, b) => n === 1 ? a : b;

  // ---------- ícones simples de interface ----------
  const UIP = {
    refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    warn: '<path d="M12 3L2.5 20h19z"/><path d="M12 10v4.5M12 17.4v.4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><path d="M12 19.5v.4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.4"/>'
  };
  const ui = (n, s = 18, cor = 'currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UIP[n]}</svg>`;

  // ---------- estado (guardado neste aparelho) ----------
  function lerEstado() {
    let s = null; try { s = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    s.perfis = s.perfis || {}; s.ativo = s.ativo || null; s.ultimoNome = s.ultimoNome || '';
    return s;
  }
  let ST = lerEstado();
  const PIN_MEM = {};                      // PIN só na memória quando o jogador não marcou "Manter conectado"
  const UI = { aba: 'cartao', campos: {}, aviso: null, msgSlot: null, msgInv: null, atualizando: false, okAte: 0, entrando: false, erroLogin: '', condEdit: null, foco: null, msgPv: null, histFiltro: 'todos' };
  let CAT = {};                            // número do item -> item do catálogo (do perfil ativo)
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(ST)); } catch (e) { UI.erroSalvar = true; } }
  const perfil = () => ST.ativo ? ST.perfis[ST.ativo] : null;
  const hashPin = (c, pin) => MC.hashTexto('pin|' + c + '|' + pin);
  const pinDe = p => PIN_MEM[p.chave] || p.pinSalvo || '';
  function montarCat(p) { CAT = {}; (p.catalogo || []).forEach(i => { CAT[i.n] = i.tipo === 'pocao' ? { ...i, ench: i.tp } : i; }); }
  const agora = () => Date.now() + ((perfil() && perfil().desvio) || 0);
  const nomeItem = n => CAT[n] ? CAT[n].nome : 'item ' + n;
  const pendentes = p => MC.diffDoc(p.base, p.doc).length;
  const ctxDesc = p => ({ nomeItem, traco: i => (p.signos[i] && p.signos[i].traco) || ('passiva ' + (i + 1)) });
  function horaTxt(ms) {
    const d = new Date(ms), h = n => String(n).padStart(2, '0'), hoje = new Date();
    return (d.toDateString() === hoje.toDateString() ? 'hoje' : `${h(d.getDate())}/${h(d.getMonth() + 1)}`) + ` ${h(d.getHours())}:${h(d.getMinutes())}`;
  }
  // só o que mudou de a para b (para não perder o que foi digitado enquanto a atualização acontecia)
  // evDesde: dos registros de histórico só entram os do jogador criados/alterados depois dessa hora
  function soMudancas(a, b, evDesde) {
    const out = MC.docNovo(b.id);
    Object.entries(b.r).forEach(([k, x]) => { const y = a.r[k]; if (!y || y.t !== x.t || y.v !== x.v) out.r[k] = MC.clone(x); });
    ['inv', 'cond'].forEach(l => Object.entries(b[l]).forEach(([id, x]) => { const y = a[l][id]; if (!y || JSON.stringify(y) !== JSON.stringify(x)) out[l][id] = MC.clone(x); }));
    Object.entries(b.ev || {}).forEach(([id, x]) => { if (x.quem === 'j' && x.t > (evDesde || 0)) out.ev[id] = MC.clone(x); });
    return out;
  }
  const V = () => MC.valores(perfil().doc);
  function setR(k, v) { MC.setReg(perfil().doc, k, v, agora()); salvar(); }
  // histórico: compara a ficha com o que já foi registrado e cria os registros que faltam
  const ctxHist = p => ({ nomeItem, traco: i => (p.signos && p.signos[i] && p.signos[i].traco) || ('passiva ' + (i + 1)), ehPocao: n => !!(CAT[n] && CAT[n].tipo === 'pocao') });
  function histJog() { const p = perfil(); if (!p) return; p.hv = MC.evRegistrar(p.doc, p.hv || null, 'j', ctxHist(p), { agora: agora() }).hv; }
  const semEv = doc => { const c = MC.clone(doc); c.ev = {}; return c; };
  function mudou() { histJog(); salvar(); renderCab(); renderCorpo(); }

  // ---------- entrar, sair ----------
  function abrir(chave, aviso) {
    ST.ativo = chave; const p = perfil(); montarCat(p); if (!p.hv) p.hv = MC.evSnap(p.doc);
    UI.aba = 'cartao'; UI.campos = {}; UI.msgSlot = null; UI.msgInv = null; UI.condEdit = null; UI.okAte = 0;
    UI.aviso = aviso ? { tipo: 'info', icone: 'info', html: aviso, fechavel: true } : null; UI.aviso2 = null;
    salvar(); renderTudo();
  }
  function aplicarResposta(p, r) {
    p.enc = r.enc || {}; p.signos = r.signo || [];
    if (r.catalogo) { p.catalogo = r.catalogo; p.config = r.config || p.config; }
    p.catVersao = r.catVersao; p.desvio = r.agora - Date.now();
    montarCat(p);
  }
  async function entrar(nome, pin, manter) {
    nome = nome.trim(); pin = pin.trim();
    UI.erroLogin = ''; UI.manter = manter; UI.nomeDigitado = nome;
    if (!nome) { UI.erroLogin = 'Digite o nome do personagem.'; return renderTudo(); }
    if (!/^\d{4}$/.test(pin)) { UI.erroLogin = 'O PIN tem 4 números.'; return renderTudo(); }
    UI.entrando = true; renderTudo();
    let r = null;
    try { r = await Banco.jogadorEntrar(nome, pin); }
    catch (e) {
      UI.entrando = false;
      if (e.codigo === 'sem-conexao') {
        const c = MC.semAcento(nome), p = ST.perfis[c];
        if (p && p.pinHash === hashPin(c, pin)) {          // entrada sem internet: só com a ficha já guardada neste aparelho
          p.manter = manter; p.pinSalvo = manter ? pin : ''; PIN_MEM[c] = pin;
          return abrir(c, 'Sem conexão: abri a ficha que está salva neste aparelho. Toque em Atualizar quando a internet voltar.');
        }
        UI.erroLogin = p ? 'Sem conexão. Sem internet só entra quem já entrou neste aparelho, com o mesmo nome e PIN.' : 'Sem conexão. Verifique a internet e tente de novo. Sem internet só entra quem já entrou antes neste aparelho.';
      } else if (e.codigo === 'login') UI.erroLogin = 'Nome ou PIN incorretos.';
      else if (e.codigo === 'vazio') UI.erroLogin = 'O mestre ainda não preparou a mesa. Peça para ele tocar em Atualizar no programa dele e tente de novo.';
      else if (e.codigo === 'bloqueado') UI.erroLogin = e.message;
      else UI.erroLogin = 'Não consegui entrar: ' + e.message;
      return renderTudo();
    }
    UI.entrando = false;
    const c = MC.semAcento(r.nome);
    let p = ST.perfis[c];
    if (!p || p.id !== r.id) p = ST.perfis[c] = { chave: c, id: r.id };
    const pendente = p.doc && p.base ? soMudancas(p.base, p.doc, p.evEnvAte || 0) : null;   // alterações ainda não enviadas ficam guardadas
    const temPend = !!pendente && (Object.keys(pendente.r).length + Object.keys(pendente.inv).length + Object.keys(pendente.cond).length + Object.keys(pendente.ev).length) > 0;
    Object.assign(p, { nome: r.nome, pinHash: hashPin(c, pin), manter, pinSalvo: manter ? pin : '' });
    p.base = semEv(r.doc); p.doc = temPend ? MC.fundir(r.doc, pendente) : MC.clone(r.doc); p.hv = MC.evSnap(p.doc); p.limpos = p.limpos || [];
    aplicarResposta(p, r); p.ultima = r.agora;
    ST.ultimoNome = r.nome; PIN_MEM[c] = pin;
    abrir(c, temPend ? 'As alterações que você fez e ainda não tinha enviado continuam guardadas. Toque em Atualizar para enviar.' : null);
  }
  function sair(forcar) {
    const p = perfil(); if (!p) return;
    const n = pendentes(p);
    if (!forcar && n > 0 && !confirm(`Você tem ${n} ${plural(n, 'alteração', 'alterações')} que ainda não ${plural(n, 'foi enviada', 'foram enviadas')} ao mestre.\n\nElas ficam guardadas neste aparelho, mas só chegam ao mestre depois que você entrar de novo e tocar em Atualizar.\n\nSair agora?`)) return;
    p.manter = false; p.pinSalvo = ''; delete PIN_MEM[p.chave]; ST.ativo = null; UI.aviso = null; UI.nomeDigitado = p.nome; salvar(); renderTudo();
  }

  // ---------- Atualizar (envia as alterações e busca as do mestre) ----------
  function listaRecebida(difs, p) {
    const ctx = ctxDesc(p), L = [];
    const itens = difs.filter(d => d.tipo === 'inv+'), rem = difs.filter(d => d.tipo === 'inv-'), qts = difs.filter(d => d.tipo === 'invq');
    const nq = e => nomeItem(e.item) + (e.qtd > 1 ? ' ×' + e.qtd : '');
    if (itens.length) L.push(itens.length === 1 ? `1 item novo: ${nq(itens[0].e)}` : `${itens.length} itens novos: ${itens.map(d => nq(d.e)).join(', ')}`);
    if (rem.length) L.push(rem.length === 1 ? `1 item retirado: ${nomeItem(rem[0].e.item)}` : `${rem.length} itens retirados: ${rem.map(d => nomeItem(d.e.item)).join(', ')}`);
    qts.forEach(d => L.push(`${nomeItem(d.e.item)}: ${d.de} → ${d.para}`));
    const cn = difs.filter(d => d.tipo === 'cond+').length, cr = difs.filter(d => d.tipo === 'cond-').length, cx = difs.filter(d => d.tipo === 'condx').length;
    if (cn) L.push(`${cn} ${plural(cn, 'condição extra nova', 'condições extras novas')}`);
    if (cr) L.push(`${cr} ${plural(cr, 'condição removida', 'condições removidas')}`);
    if (cx) L.push(`${cx} ${plural(cx, 'condição alterada', 'condições alteradas')}`);
    const regs = difs.filter(d => d.tipo === 'reg');
    const eLib = regs.filter(d => d.k.startsWith('enc.') && d.para).map(d => nomeItem(+d.k.slice(4))), eBlq = regs.filter(d => d.k.startsWith('enc.') && !d.para).map(d => nomeItem(+d.k.slice(4)));
    if (eLib.length) L.push(`${plural(eLib.length, 'o encantamento', 'os encantamentos')} de ${eLib.join(', ')}`);
    if (eBlq.length) L.push(`encantamento escondido de novo: ${eBlq.join(', ')}`);
    MC.descrever(regs.filter(d => !d.k.startsWith('enc.')), ctx).forEach(t => L.push(t));
    return L;
  }
  function valorConflito(k, v) {
    if (k.startsWith('eq.')) return v ? nomeItem(+v) : 'vazio';
    if (k.startsWith('pa.')) return v ? 'liberada' : 'não liberada';
    if (k === 'lore' || k === 'anot') return 'o texto';
    return v === '' ? '(vazio)' : v;
  }
  function rotuloConflito(k, p) {
    if (k.startsWith('eq.')) return 'o espaço ' + MC.SLOT_POR_K[k.slice(3)].nome;
    if (k.startsWith('pa.')) return 'a passiva ' + ctxDesc(p).traco(+k.slice(3));
    return MC.ROT[k] || k;
  }
  async function atualizar() {
    const p = perfil(); if (!p || UI.atualizando) return;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const n0 = pendentes(p);
    UI.atualizando = true; UI.aviso = null; UI.okAte = 0; renderCab();
    histJog();
    const inicio = agora(), enviado = MC.clone(p.doc), baseAnt = MC.clone(p.base);
    enviado.ev = {}; Object.entries(p.doc.ev || {}).forEach(([id, e]) => { if (e.quem === 'j' && e.t > (p.evEnvAte || 0)) enviado.ev[id] = e; });   // só os registros ainda não enviados
    try {
      const [r] = await Promise.all([Banco.jogadorAtualizar(p.nome, pinDe(p), enviado, p.catVersao), esperar(350)]);
      const durante = soMudancas(enviado, p.doc, inicio);                       // o que foi digitado enquanto esperava
      p.doc = MC.fundir(r.doc, durante); p.base = semEv(r.doc); p.evEnvAte = inicio; p.hv = MC.evSnap(p.doc);
      aplicarResposta(p, r); p.ultima = r.agora; montarCat(p);
      const recebido = listaRecebida(MC.diffDoc(enviado, r.doc), p);
      const confl = MC.conflitos(baseAnt, enviado, r.antes || r.doc).map(c => {
        const quem = c.venceu === 'local' ? 'sua alteração' : 'a alteração do mestre', hora = horaTxt(c.t).replace('hoje ', '');
        const val = valorConflito(c.k, c.venceu === 'local' ? c.local : c.remoto);
        return `O mestre também mudou ${esc(rotuloConflito(c.k, p))}. Ficou a alteração mais recente: <b>${esc(String(val))}</b> (${c.venceu === 'local' ? 'sua' : 'do mestre'}, ${esc(hora)}).`;
      });
      let html = `<b>Atualizado às ${horaTxt(r.agora).replace('hoje ', '')}.</b>`;
      if (n0) html += ` Você enviou ${n0} ${plural(n0, 'alteração', 'alterações')}.`;
      html += recebido.length ? ` Você recebeu:<ul>${recebido.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ' Nada novo do mestre.';
      UI.aviso = { tipo: 'ok', icone: 'check', html, fechavel: true };
      UI.msgPv = null;
      if (confl.length) UI.aviso2 = { tipo: 'info', icone: 'info', html: confl.join('<br>'), fechavel: true }; else UI.aviso2 = null;
      UI.okAte = Date.now() + 5000; setTimeout(() => { if (UI.okAte && UI.okAte <= Date.now()) { UI.okAte = 0; renderCab(); } }, 5100);
    } catch (e) {
      UI.aviso2 = null;
      if (e.codigo === 'sem-conexao') UI.aviso = { tipo: 'err', icone: 'wifi', html: 'Sem conexão. Suas alterações estão salvas neste aparelho. Toque em Atualizar quando a internet voltar.', fechavel: true };
      else if (e.codigo === 'login') {
        UI.atualizando = false; sair(true);
        UI.erroLogin = 'O mestre mudou o seu nome ou PIN, ou tirou o seu acesso. Entre de novo com os dados atuais. O que você fez e ainda não enviou fica guardado.';
        return renderTudo();
      } else if (e.codigo === 'vazio') UI.aviso = { tipo: 'err', icone: 'warn', html: 'O mestre ainda não preparou a mesa. Tente de novo mais tarde.', fechavel: true };
      else UI.aviso = { tipo: 'err', icone: 'warn', html: 'Não consegui atualizar: ' + esc(e.message), fechavel: true };
    }
    UI.atualizando = false; salvar(); renderCab(); renderCorpo();
  }

  // ---------- blocos de HTML ----------
  const campo = (rot, id, o = {}) => `<label class="campo"${o.estilo ? ` style="${o.estilo}"` : ''}>${rot}<input id="${id}" type="${o.tipo || 'text'}"${o.num ? ' inputmode="numeric" pattern="[0-9]*"' : ''} value="${esc(o.v ?? '')}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.attrs ? ' ' + o.attrs : ''}></label>`;
  const area = (rot, id, v, ph, attrs) => `<label class="campo">${rot}<textarea id="${id}" placeholder="${esc(ph || '')}" ${attrs || ''}>${esc(v)}</textarea></label>`;
  const barra = (pct, cor) => `<div class="barra" role="img" aria-label="${Math.round(pct)}%"><div style="width:${Math.max(0, Math.min(100, pct))}%;background:${cor}"></div></div>`;
  const msgBox = (tipo, icone, html, fechar) => `<div class="msg ${tipo}" role="${tipo === 'err' ? 'alert' : 'status'}">${ui(icone, 16)}<span>${html}</span>${fechar ? `<button class="fechar" data-a="fecharAviso" data-v="${fechar}" aria-label="Fechar aviso">${ui('x', 16)}</button>` : ''}</div>`;
  const cartao = (inner, cls) => `<section class="cartao${cls ? ' ' + cls : ''}">${inner}</section>`;
  const h2 = t => `<h2 class="h2">${t}</h2>`;
  const defI = i => Math.round(+i.defesa || 0);
  const REQS = ['For', 'Des', 'Int', 'Res', 'Sor'];
  function statChips(i) {
    if (i.tipo !== 'equip') return '';
    const c = [];
    if (MC.ehArmadura(i)) c.push(`<span class="chip">${icoStat('atDef', 'Defesa', 18)}Def ${defI(i)}</span>`, `<span class="chip">${icoStat('atDefMag', 'Defesa mágica', 18)}Defesa mágica ${Math.round(+i.atq || 0)}</span>`);
    else { c.push(`<span class="chip">${icoStat('atAtq', 'Ataque', 18)}Atq ${esc(i.atq)}</span>`); if (defI(i) > 0) c.push(`<span class="chip">${icoStat('atDef', 'Defesa', 18)}Def ${defI(i)}</span>`); }
    return `<div class="chips">${c.join('')}</div>`;
  }
  function reqChips(i, v) {
    const r = REQS.filter(k => i.req && +i.req[k] > 0); if (!r.length) return '';
    const falta = MC.faltas(i, v).map(f => f[0]);
    return `<div class="chips"><span class="peq-txt">Requer:</span>${r.map(k => { const no = falta.includes(k); return `<span class="chip req${no ? ' falta' : ''}">${ico(ATR_ICO[k], 16, no ? '#ec8b7b' : '#d4a24c')}${k} ${i.req[k]}</span>`; }).join('')}</div>`;
  }
  function avisoFalta(i, v) {
    const f = MC.faltas(i, v); if (!f.length) return '';
    return `<p class="aviso-falta">${ui('warn', 16, '#ec8b7b')}<span>Você ainda não tem o atributo necessário: ${f.map(([k, req, at]) => `<b>${k} ${req}</b> (atual ${at})`).join(', ')}.</span></p>`;
  }
  const encBloco = (i, p) => p.enc && p.enc[i.n] ? `<div class="enc"><b>${ui('info', 14, '#d4a24c')}Encantamento</b>${esc(p.enc[i.n])}</div>` : '';
  function itemTitulo(i, qtd, sempreQtd) {
    const cat = i.tipo === 'pocao' ? 'Poção' + (i.tp ? ' · ' + i.tp : '') : i.cat;
    return `<div class="item-tit"><div class="caixa">${icoItem(i, 40)}</div><div class="tx"><h3>${esc(i.nome)} <small>#${i.n}</small>${qtd && (qtd > 1 || sempreQtd) ? `<span class="q">×${qtd}</span>` : ''}</h3><span class="cat">${esc(cat)}</span></div></div>`;
  }
  const descP = i => i.desc ? `<p class="item-desc">${esc(i.desc)}</p>` : '';

  // ---------- telas ----------
  const ABAS = [['cartao', 'Cartão', 'heroi', 'Cartão do personagem'], ['equip', 'Equipar', 'armadura', 'Equipamentos'], ['inv', 'Inventário', 'bolsa', 'Inventário'], ['signos', 'Signos', 'estrela', 'Signos'], ['cond', 'Condições', 'redemoinho', 'Condições extras'], ['hist', 'Histórico', 'livro', 'Histórico do personagem']];

  function telaEntrar() {
    const nota = Banco.modo === 'teste' ? `<div class="nota-teste">${msgBox('info', 'info', 'Modo de teste: este aplicativo está usando o banco de teste deste computador. Para testar junto com o programa do mestre, use o botão <b>Abrir celular de teste</b> lá no programa.')}</div>` : '';
    return `<div class="entrar">
      <div>${ico('d20', 84)}</div>
      <div><h1>Mesa de RPG</h1><p class="intro">Entre com o nome do seu personagem e o PIN que o mestre te deu.</p></div>
      ${nota}
      <form id="formEntrar" autocomplete="off" novalidate>
        ${campo('Nome do personagem', 'e-nome', { v: UI.nomeDigitado || ST.ultimoNome, attrs: 'autocomplete="username" autocapitalize="words" spellcheck="false"' })}
        ${campo('PIN', 'e-pin', { tipo: 'password', num: true, attrs: 'class="pin" maxlength="4" autocomplete="current-password"' })}
        <label class="manter"><input type="checkbox" id="e-manter"${UI.manter === false ? '' : ' checked'}>Manter conectado neste aparelho</label>
        ${UI.erroLogin ? msgBox('err', 'warn', esc(UI.erroLogin)) : ''}
        <button class="btn grande larg" type="submit"${UI.entrando ? ' disabled' : ''}>${UI.entrando ? 'Entrando...' : 'Entrar'}</button>
      </form>
      <p class="med-txt" style="text-align:center">Esqueceu o PIN? Peça ao mestre para gerar um novo.</p>
      <p class="rodape">Suas alterações ficam salvas neste aparelho. Toque em Atualizar para enviar e receber.</p></div>`;
  }

  function abaCartao(p) {
    const v = V(), cb = MC.combate(v, CAT), pvm = MC.pvMax(v, p.config.classes), xp = MC.xpInfo(v.level, v.exp, p.config.xp);
    const cl = (p.config.classes || []).find(c => MC.semAcento(c.classe) === MC.semAcento(v.classe)), mult = cl ? cl.mult : 0;
    const aj = v.ajustePV ? ` ${v.ajustePV > 0 ? '+' : '−'} ${Math.abs(v.ajustePV)} (ajuste do mestre)` : '';
    const atr = (k, nome) => `<div class="atr"><span class="nome">${icoAtr(k, 26)}<span><b>${k}</b><small>${nome}</small></span></span>
      <button class="btn g quad" data-a="atr" data-k="${k}" data-d="-1" aria-label="Diminuir ${nome}">${ui('minus', 18)}</button>
      <input id="atr-${k}" aria-label="${nome}" type="number" inputmode="numeric" value="${v[k]}" data-c="atr" data-k="${k}">
      <button class="btn g quad" data-a="atr" data-k="${k}" data-d="1" aria-label="Aumentar ${nome}">${ui('plus', 18)}</button></div>`;
    const ataque = cb.ataque ? `<div class="bloco larga"><span class="t">${icoStat('atAtq', 'Ataque', 22)}Ataque</span><b>${esc(String(cb.ataque.atq))}</b><span class="s">${esc(cb.ataque.nome)}</span>${cb.secundaria ? `<span class="s">Mão secundária: ${esc(cb.secundaria.nome)} (${esc(String(cb.secundaria.atq))})</span>` : ''}</div>`
      : `<div class="bloco larga"><span class="t">${icoStat('atAtq', 'Ataque', 22)}Ataque</span><b>—</b><span class="s">Nenhuma arma equipada</span></div>`;
    const ajD = v.ajusteDef ? `${v.ajusteDef > 0 ? '+' : '−'}${Math.abs(v.ajusteDef)} na defesa` : '', ajM = v.ajusteMag ? `${v.ajusteMag > 0 ? '+' : '−'}${Math.abs(v.ajusteMag)} na defesa mágica` : '';
    const ajTxt = ajD || ajM ? ` O mestre aplicou um ajuste: ${[ajD, ajM].filter(Boolean).join(' e ')}.` : '';
    const xpTxt = xp.max ? `Nível ${v.level}: o mestre ainda não cadastrou a próxima faixa de EXP.`
      : xp.pode ? `<b style="color:var(--ok)">Você já pode subir para o nível ${v.level + 1}!</b> O mestre atualiza o seu nível. (O nível ${v.level + 1} começa em ${xp.prox} de EXP.)`
        : `Nível ${v.level} → ${v.level + 1}: <b style="color:var(--tx)">${xp.ganho}</b> de ${xp.faixa} (faltam ${xp.faltam}). Para chegar ao nível ${v.level + 1} o total acumulado é ${xp.prox}.`;
    return [
      cartao(`<div class="heroi"><div class="foto">${ico('heroi', 42)}</div><div style="min-width:0"><p class="nome">${esc(p.nome)}</p><p class="sub">${esc(v.classe || 'Sem classe')} · Nível ${v.level}${v.signo ? ' · Signo de ' + esc(signoBonito(v.signo)) : ''}</p></div></div>
        <p class="trava">${ui('lock', 14)}<span>Nome, classe, nível, signo e EXP são definidos pelo mestre.</span></p>`),
      cartao(`${h2('Vida')}<div class="pv"><input id="pv" aria-label="PV atual" type="number" inputmode="numeric" value="${v.pv}" data-c="pv"><span class="max">/ ${pvm}</span></div>
        ${barra(pvm > 0 ? v.pv / pvm * 100 : 0, '#c4503f')}
        <div class="linha">${campo('Dano recebido', 'pv-dano', { tipo: 'number', num: true, v: UI.campos['pv-dano'] || '', ph: '0', estilo: 'flex:1;min-width:0', attrs: 'data-i="campo" data-enter="dano" min="1"' })}<button class="btn r" data-a="dano" style="flex:none;width:124px;padding:0 8px">Aplicar dano</button></div>
        <div class="linha">${campo('Cura recebida', 'pv-cura', { tipo: 'number', num: true, v: UI.campos['pv-cura'] || '', ph: '0', estilo: 'flex:1;min-width:0', attrs: 'data-i="campo" data-enter="cura" min="1"' })}<button class="btn" data-a="cura" style="flex:none;width:124px;padding:0 8px">Aplicar cura</button></div>
        ${UI.msgPv ? msgBox(UI.msgPv.tipo, UI.msgPv.icone, UI.msgPv.html) : ''}
        <p class="peq-txt">PV máximo = 10 + Resistência × ${mult} (${esc(v.classe || 'sem classe')})${aj} = ${pvm}. Muda sozinho quando a Resistência mudar.</p>`),
      cartao(`${h2('Atributos')}${[['For', 'Força'], ['Int', 'Inteligência'], ['Des', 'Agilidade'], ['Res', 'Resistência'], ['Sor', 'Sorte']].map(([k, n]) => atr(k, n)).join('')}`),
      cartao(`${h2('Combate')}<div class="grade2">${ataque}
        <div class="bloco"><span class="t">${icoStat('atDef', 'Defesa', 22)}Defesa</span><b>${cb.def}</b><span class="red">Redução de dano: <b>${cb.redDef}</b></span></div>
        <div class="bloco"><span class="t">${icoStat('atDefMag', 'Defesa mágica', 22)}Defesa mágica</span><b>${cb.mag}</b><span class="red">Redução de dano: <b>${cb.redMag}</b></span></div></div>
        <p class="peq-txt">Soma dos itens equipados. Redução de dano = defesa ÷ 4, sem vírgula, arredondando para cima.${ajTxt}</p>`),
      cartao(`${h2('Ouro')}<div class="ouro"><input id="ouro" aria-label="Ouro" type="number" inputmode="numeric" value="${v.ouro}" data-c="ouro"><b>G</b></div><p class="peq-txt">Ouro do personagem. O mestre também pode ajustar.</p>`),
      cartao(`${h2('Ficha')}${campo('Raça', 'f-raca', { v: v.raca, ph: 'Ex.: Anão', attrs: 'data-c="reg" data-k="raca" maxlength="60"' })}
        <div class="grade2">${campo('Altura', 'f-altura', { v: v.altura, ph: 'Ex.: 1,32 m', attrs: 'data-c="reg" data-k="altura" maxlength="60"' })}${campo('Peso', 'f-peso', { v: v.peso, ph: 'Ex.: 78 kg', attrs: 'data-c="reg" data-k="peso" maxlength="60"' })}</div>
        ${area('História (lore)', 'f-lore', v.lore, 'Escreva a história do seu personagem', 'data-i="txt" data-c="txt" data-k="lore" maxlength="4000" style="min-height:96px"')}`),
      cartao(`${h2('Anotações')}${area('Só você e o mestre veem', 'f-anot', v.anot, 'Escreva o que quiser lembrar', 'data-i="txt" data-c="txt" data-k="anot" maxlength="4000"')}`),
      cartao(`${h2('Experiência')}<div class="exp-total"><b>${v.exp}</b><span class="peq-txt">EXP total</span></div>${barra(xp.max ? 0 : xp.pct, '#d4a24c')}<p class="med-txt">${xpTxt}</p>`)
    ].join('');
  }
  const signoBonito = s => { const t = String(s || '').toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };

  const SLOT_ICO = { capacete: 'capacete', peitoral: 'peitoral', calca: 'calca', arma: 'espadaUma', escudo: 'escudo', esp1: 'reliquia', esp2: 'reliquia' };
  function slotCard(s, p, v) {
    const n = v.eq[s.k], i = n ? CAT[n] : null, id = 'num-' + s.k;
    const dig = UI.campos[id] !== undefined ? UI.campos[id] : (n || '');
    const m = UI.msgSlot && UI.msgSlot.s === s.k ? msgBox(UI.msgSlot.tipo, UI.msgSlot.icone, UI.msgSlot.html) : '';
    return cartao(`<div class="slot-cab">${ico(SLOT_ICO[s.k], 28)}<h2>${s.nome}</h2>${i ? `<button class="btn g peq" data-a="desequipar" data-s="${s.k}">Desequipar</button>` : ''}</div>
      <div class="linha">${campo('Nº do item', id, { tipo: 'number', num: true, v: dig, ph: 'Nº', estilo: 'flex:none;width:104px', attrs: `data-i="campo" data-s="${s.k}" data-enter="equipar"` })}<button class="btn" data-a="equipar" data-s="${s.k}">Equipar</button></div>
      ${m}
      ${i ? `${itemTitulo(i)}${descP(i)}${statChips(i)}${reqChips(i, v)}${avisoFalta(i, v)}${encBloco(i, p)}` : n ? `<div class="vazio">O item #${n} não está no catálogo.</div>` : '<div class="vazio">Espaço vazio</div>'}`);
  }
  function abaEquip(p) {
    const v = V();
    return `<p class="med-txt">Digite o número do item e toque em Equipar. O item que estava no espaço volta para o Inventário.</p>` + MC.SLOTS.map(s => slotCard(s, p, v)).join('');
  }

  const GRUPOS = [['arma', 'Armas'], ['armadura', 'Armaduras e escudos'], ['pocao', 'Poções'], ['outros', 'Demais itens']];
  const grupoDe = i => { const e = MC.especie(i); return e === 'arma' ? 'arma' : e === 'pocao' ? 'pocao' : e === 'especial' ? 'outros' : 'armadura'; };
  function previaInv(txt) {
    if (!String(txt).trim()) return 'Digite o número do item. Se a quantidade ficar vazia, entra 1.';
    const n = Math.round(+txt), i = CAT[n]; if (!i) return `<span style="color:var(--bad)">Não existe item com o número ${esc(txt)}.</span>`;
    return `Prévia: <b style="color:var(--tx)">#${i.n} · ${esc(i.nome)}</b> (${esc(i.tipo === 'pocao' ? 'Poção' : i.cat)}). Se a quantidade ficar vazia, entra 1.`;
  }
  function abaInv(p) {
    const v = V(), grupos = MC.invAgrupado(p.doc).filter(g => CAT[g.item]);
    const caixa = cartao(`${h2('Adicionar item')}<div class="linha">${campo('Nº do item', 'inv-n', { tipo: 'number', num: true, v: UI.campos['inv-n'] || '', estilo: 'flex:none;width:92px', attrs: 'data-i="campo" data-enter="invAdd"' })}${campo('Qtd', 'inv-q', { tipo: 'number', num: true, v: UI.campos['inv-q'] || '', ph: '1', estilo: 'flex:none;width:70px', attrs: 'data-i="campo" data-enter="invAdd"' })}<button class="btn" style="flex:1;padding:0 10px" data-a="invAdd">Adicionar</button></div>
      ${UI.msgInv && UI.msgInv.topo ? msgBox(UI.msgInv.tipo, UI.msgInv.icone, UI.msgInv.html) : ''}<p class="peq-txt" id="previa">${previaInv(UI.campos['inv-n'] || '')}</p>`);
    const secs = GRUPOS.map(([g, titulo]) => {
      const lista = grupos.filter(x => grupoDe(CAT[x.item]) === g); if (!lista.length) return '';
      const cards = lista.map(x => {
        const i = CAT[x.item], poc = g === 'pocao', n = i.n;
        const botoes = poc ? `<div class="botoes um"><button class="btn r" data-a="invUma" data-n="${n}">Remover 1</button></div>`
          : x.qtd > 1 ? `<div class="botoes tres"><button class="btn" data-a="invEquipar" data-n="${n}" style="padding:0 4px">Equipar</button><button class="btn r" data-a="invUma" data-n="${n}" style="padding:0 4px">Remover 1</button><button class="btn r" data-a="invTudo" data-n="${n}" style="padding:0 4px">Remover tudo</button></div>`
            : `<div class="botoes"><button class="btn" data-a="invEquipar" data-n="${n}">Equipar</button><button class="btn r" data-a="invTudo" data-n="${n}">Remover</button></div>`;
        return cartao(`${itemTitulo(i, x.qtd, poc)}${poc || g === 'outros' ? descP(i) : ''}${statChips(i)}${reqChips(i, v)}${avisoFalta(i, v)}${encBloco(i, p)}${botoes}`);
      }).join('');
      return `<section class="sec"><h2 class="sec-tit">${titulo}<span class="n">${lista.length}</span></h2>${cards}</section>`;
    }).join('');
    const geral = UI.msgInv && UI.msgInv.geral ? msgBox(UI.msgInv.tipo, UI.msgInv.icone, UI.msgInv.html) : '';
    return caixa + geral + (secs || '<div class="vazio">Seu inventário está vazio. Itens que o mestre enviar aparecem aqui depois de Atualizar.</div>') +
      '<p class="peq-txt">Encantamentos só aparecem aqui quando o mestre liberar. O valor em ouro dos itens não é mostrado.</p>';
  }

  function abaSignos(p) {
    const v = V();
    if (!v.signo) return cartao(`${h2('Signo')}<p class="med-txt">O mestre ainda não definiu o signo do seu personagem. Depois que ele definir, toque em Atualizar.</p>`);
    if (!p.signos.length) return cartao(`<div class="signo-cab">${ico('estrela', 44)}<div><p class="nome">Signo de ${esc(signoBonito(v.signo))}</p></div></div><p class="med-txt">As passivas deste signo ainda não chegaram. Toque em Atualizar.</p>`);
    return cartao(`<div class="signo-cab">${ico('estrela', 44)}<div><p class="nome">Signo de ${esc(signoBonito(v.signo))}</p><p class="med-txt" style="margin-top:3px">${p.signos.length} passivas possíveis</p></div></div><p class="med-txt">As passivas apagadas ainda não foram liberadas. Toque em Liberar na passiva que o seu personagem tem.</p>`) +
      p.signos.map((t, i) => { const on = v.pa[i];
        return `<div class="passiva${on ? ' on' : ''}"><div class="bt"><button class="btn${on ? '' : ' g'}" data-a="passiva" data-i="${i}" aria-pressed="${on}">${on ? ui('check', 16) + 'Liberada' : 'Liberar'}</button></div>
        <div class="tx"><h3>${esc(t.traco)}</h3><p>${esc(t.efeito)}</p><p class="desv">Desvantagem: ${esc(t.desvantagem)}</p></div></div>`; }).join('');
  }

  function abaCond(p) {
    const lista = MC.condAtivas(p.doc);
    const linhas = lista.map((c, k) => {
      const meu = c.origem === 'jogador', edit = UI.condEdit === c.id;
      return `<div class="cond"><b class="num">${k + 1}</b><div class="meio">${edit
        ? `<div class="edita">${area('Editar condição', 'cond-edit', c.texto, '', 'maxlength="500"')}<div class="botoes"><button class="btn" data-a="condSalvar" data-id="${c.id}">Salvar</button><button class="btn g" data-a="condCancelar">Cancelar</button></div></div>`
        : `<p>${esc(c.texto)}</p><div class="quem"><span class="pill">${meu ? 'você' : 'mestre'}</span>${meu ? '' : `${ui('lock', 13)}só o mestre altera`}</div>`}</div>
        ${meu && !edit ? `<div class="acoes"><button class="btn g quad" data-a="condEditar" data-id="${c.id}" aria-label="Editar linha ${k + 1}">${ui('edit', 18)}</button><button class="btn g quad" data-a="condDel" data-id="${c.id}" aria-label="Remover linha ${k + 1}">${ui('x', 18)}</button></div>` : ''}</div>`;
    }).join('');
    return cartao(`${h2('Nova condição')}${area('Texto da condição', 'cond-novo', UI.campos['cond-novo'] || '', 'Ex.: Sob efeito da Poção Olho de Águia (restam 2 turnos)', 'data-i="campo" maxlength="500" style="min-height:72px"')}<button class="btn larg" data-a="condAdd">Adicionar</button>`) +
      (linhas || '<div class="vazio">Nenhuma condição extra no momento.</div>') +
      '<p class="peq-txt">As linhas são numeradas sozinhas. Quando uma sai, as outras sobem de número.</p>';
  }

  const TIPO_COR = { dano: 'bad', cura: 'ok', pv: 'bad', exp: 'ac', nivel: 'ac', atributo: 'ac', ouro: 'ac', item: 'mut', equip: 'mut', pocao: 'ok', passiva: 'ac', condicao: 'bad', encantamento: 'ac', ficha: 'mut', outro: 'mut' };
  function diaRotulo(ms) {
    const d = new Date(ms), hoje = new Date(), ont = new Date(Date.now() - 86400000), h = n => String(n).padStart(2, '0');
    return d.toDateString() === hoje.toDateString() ? 'Hoje' : d.toDateString() === ont.toDateString() ? 'Ontem' : `${h(d.getDate())}/${h(d.getMonth() + 1)}/${d.getFullYear()}`;
  }
  function abaHist(p) {
    const limpos = new Set(p.limpos || []), todos = MC.evLista(p.doc).filter(e => !limpos.has(e.id));
    const g = MC.EV_GRUPOS.find(x => x[0] === UI.histFiltro) || MC.EV_GRUPOS[0];
    const lista = g[2] ? todos.filter(e => g[2].includes(e.tipo)) : todos, PAG = 20, nPag = Math.max(1, Math.ceil(lista.length / PAG)), pag = Math.min(nPag, Math.max(1, UI.histPag || 1)), vis = lista.slice((pag - 1) * PAG, pag * PAG);
    const filtro = `<div class="filtro" role="group" aria-label="Filtrar o histórico">${MC.EV_GRUPOS.map(([k, l]) => `<button class="chip-b${g[0] === k ? ' on' : ''}" data-a="histFiltro" data-v="${k}" aria-pressed="${g[0] === k}">${l}</button>`).join('')}</div>`;
    let dia = '', html = '';
    vis.forEach(e => {
      const d = diaRotulo(e.t), hh = new Date(e.t), h = n => String(n).padStart(2, '0');
      if (d !== dia) { dia = d; html += `<h2 class="ev-dia">${d}</h2>`; }
      html += `<div class="ev"><span class="hora">${h(hh.getHours())}:${h(hh.getMinutes())}</span><div class="meio"><span class="tipo ${TIPO_COR[e.tipo] || 'mut'}">${esc(MC.EV_TIPOS[e.tipo] || 'Outro')}</span><p>${esc(e.txt)}</p></div><span class="quem">${e.quem === 'm' ? 'mestre' : 'você'}</span></div>`;
    });
    const vazio = `<div class="vazio">${todos.length ? 'Nenhum registro neste filtro.' : 'Ainda não há registros. Dano, cura, EXP, itens e outras mudanças do personagem aparecem aqui.'}</div>`;
    return cartao(`<p class="med-txt">Tudo que aconteceu com o seu personagem: o que você fez e o que o mestre fez (o do mestre chega quando você toca em Atualizar).</p>${filtro}`) +
      (vis.length ? `<div class="evlista">${html}</div>` : vazio) +
      (nPag > 1 ? `<div class="filtro" role="group" aria-label="Páginas do histórico"><button class="chip-b" data-a="histPag" data-n="${pag - 1}"${pag <= 1 ? ' disabled' : ''}>‹</button>${[...new Set([1, nPag, pag - 1, pag, pag + 1].filter(n => n >= 1 && n <= nPag))].sort((a, b) => a - b).map(n => `<button class="chip-b${n === pag ? ' on' : ''}" data-a="histPag" data-n="${n}">${n}</button>`).join('')}<button class="chip-b" data-a="histPag" data-n="${pag + 1}"${pag >= nPag ? ' disabled' : ''}>›</button></div><p class="peq-txt">Página ${pag} de ${nPag} (página 1 = mais recentes)</p>` : '') +
      cartao(`<button class="btn g larg" data-a="histLimpar"${todos.length ? '' : ' disabled'}>Limpar histórico</button><p class="peq-txt">Limpar esconde os registros só aqui, neste aparelho. O mestre guarda o histórico completo.</p>`);
  }
  const ABA_FN = { cartao: abaCartao, equip: abaEquip, inv: abaInv, signos: abaSignos, cond: abaCond, hist: abaHist };

  // ---------- desenho ----------
  function railHtml() {
    return `<nav class="rail" aria-label="Menu do aplicativo"><div class="logo">${ico('d20', 32)}</div>${ABAS.map(([k, l, ic]) => `<button class="aba" data-a="aba" data-v="${k}"${UI.aba === k ? ' aria-current="page"' : ''} aria-label="${l}">${ico(ic, 28, UI.aba === k ? '#1a1209' : '#d4a24c')}<span>${l}</span></button>`).join('')}
      <button class="aba sair" data-a="sair" aria-label="Sair">${ico('porta', 28, '#a89a85')}<span>Sair</span></button></nav>`;
  }
  function renderCab() {
    const el = $('#cab'), p = perfil(); if (!el || !p) return;
    const n = pendentes(p), titulo = (ABAS.find(a => a[0] === UI.aba) || ABAS[0])[3];
    const botao = UI.atualizando ? `<button class="btn g btn-atu carrega" disabled style="border-color:var(--ac)">${ui('refresh', 18)}Atualizando...</button>`
      : UI.okAte > Date.now() ? `<button class="btn ok btn-atu" data-a="atualizar">${ui('check', 18)}Atualizado</button>`
        : `<button class="btn btn-atu" data-a="atualizar" aria-label="${n ? `Atualizar, ${n} ${plural(n, 'alteração', 'alterações')} para enviar` : 'Atualizar'}">${ui('refresh', 18)}Atualizar${n ? `<span class="selo">${n}</span>` : ''}</button>`;
    const status = UI.atualizando ? '<p class="status"><i></i><span>Enviando as suas alterações e buscando as do mestre.</span></p>'
      : n ? `<p class="status pend"><i></i><span>${n} ${plural(n, 'alteração para enviar', 'alterações para enviar')}. Toque em Atualizar.</span></p>`
        : `<p class="status"><i></i><span>Última atualização: ${p.ultima ? horaTxt(p.ultima) : 'ainda não houve'}.</span></p>`;
    Morph.patch(el, `<div class="cab-topo"><h1>${titulo}</h1>${botao}</div>${status}` +
      (UI.aviso ? msgBox(UI.aviso.tipo, UI.aviso.icone, UI.aviso.html, UI.aviso.fechavel ? '1' : '') : '') + (UI.aviso2 ? msgBox(UI.aviso2.tipo, UI.aviso2.icone, UI.aviso2.html, '2') : ''));
  }
  function renderCorpo() {
    const el = $('#corpo'), sc = $('#principal'), p = perfil(); if (!el || !p) return;
    const y = sc.scrollTop; Morph.patch(el, ABA_FN[UI.aba](p)); sc.scrollTop = y;
    if (UI.foco) { const f = document.getElementById(UI.foco); if (f) { f.focus(); try { const l = f.value.length; f.setSelectionRange(l, l); } catch (e) { } } UI.foco = null; }
  }
  function renderTudo() {
    const raiz = $('#app'), p = perfil();
    if (!p) { raiz.innerHTML = telaEntrar(); return; }
    raiz.innerHTML = `${railHtml()}<main class="principal" id="principal"><header class="cab" id="cab"></header><div class="corpo" id="corpo"></div></main>`;
    renderCab(); renderCorpo();
  }

  // ---------- ações ----------
  const clampInt = (v, min, max) => Math.min(max, Math.max(min, Math.round(+v) || 0));
  function pvMaxAtual() { const p = perfil(); return MC.pvMax(V(), p.config.classes); }
  function equiparNoSlot(s, n) {   // devolve {tipo, icone, html}; só mexe na ficha se der certo
    const p = perfil(), v = V(), i = CAT[n], slot = MC.SLOT_POR_K[s], atual = v.eq[s] ? CAT[v.eq[s]] : null;
    const err = html => ({ tipo: 'err', icone: 'warn', html });
    if (!(n >= 1)) return err('Digite um número de item válido.');
    if (!i) return err(`Não existe item com o número ${esc(n)}.`);
    if (!MC.slotAceita(s, i)) return err(`O item #${i.n} (${esc(i.nome)}) é ${MC.NOME_ESPECIE[MC.especie(i)]}. Este espaço aceita só ${slot.aceita}.${atual ? ` ${esc(atual.nome)} continua equipado.` : ''}`);
    if (v.eq[s] === n) return { tipo: 'info', icone: 'info', html: `${esc(i.nome)} já está equipado neste espaço.` };
    const t = agora();
    MC.invTirarUma(p.doc, n, t);
    if (v.eq[s]) MC.invAdd(p.doc, v.eq[s], 1, 'jogador', t);
    MC.setReg(p.doc, 'eq.' + s, n, t);
    return { tipo: 'ok', icone: 'check', html: `Equipado: ${esc(i.nome)} (${slot.nome}).${atual ? ` ${esc(atual.nome)} voltou para o Inventário.` : ''}` };
  }
  const A = {
    aba(el) { UI.aba = el.dataset.v; UI.msgPv = null; UI.msgSlot = null; UI.msgInv = null; UI.condEdit = null; if (UI.aviso && UI.aviso.tipo !== 'err') UI.aviso = null; if (UI.aviso2) UI.aviso2 = null; renderTudo(); const sc = $('#principal'); if (sc) sc.scrollTop = 0; },
    atualizar: () => atualizar(),
    sair: () => sair(false),
    fecharAviso(el) { if (el.dataset.v === '2') UI.aviso2 = null; else UI.aviso = null; renderCab(); },
    dano() {
      const el = $('#pv-dano'), p = perfil(), n = Math.round(+el.value), v = V();
      UI.campos['pv-dano'] = el.value;
      if (!el.value.trim() || !(n >= 1)) { UI.msgPv = { tipo: 'err', icone: 'warn', html: 'Digite o dano recebido (um número a partir de 1).' }; return renderCorpo(); }
      histJog();
      const antes = v.pv, depois = Math.max(0, antes - n), t = agora();
      setR('pv', depois);
      MC.evAdd(p.doc, { quem: 'j', tipo: 'dano', txt: `Recebeu ${n} de dano (PV ${antes} → ${depois})` }, t); p.hv.r.pv = depois;
      UI.msgPv = { tipo: 'ok', icone: 'check', html: `Dano aplicado: −${n}. PV ${antes} → ${depois}.` }; UI.campos['pv-dano'] = ''; el.value = ''; mudou();
    },
    cura() {
      const el = $('#pv-cura'), p = perfil(), n = Math.round(+el.value), v = V(), max = pvMaxAtual();
      UI.campos['pv-cura'] = el.value;
      if (!el.value.trim() || !(n >= 1)) { UI.msgPv = { tipo: 'err', icone: 'warn', html: 'Digite a cura recebida (um número a partir de 1).' }; return renderCorpo(); }
      if (v.pv >= max) { UI.msgPv = { tipo: 'info', icone: 'info', html: `O PV já está no máximo (${max}). Nada foi aplicado.` }; UI.campos['pv-cura'] = ''; el.value = ''; return renderCorpo(); }
      histJog();
      const antes = v.pv, depois = Math.min(max, antes + n), t = agora();
      setR('pv', depois);
      MC.evAdd(p.doc, { quem: 'j', tipo: 'cura', txt: `Recebeu ${n} de cura (PV ${antes} → ${depois}${antes + n > max ? ', máximo' : ''})` }, t); p.hv.r.pv = depois;
      UI.msgPv = { tipo: 'ok', icone: 'check', html: `Cura aplicada: +${depois - antes}. PV ${antes} → ${depois}${antes + n > max ? ' (o máximo)' : ''}.` }; UI.campos['pv-cura'] = ''; el.value = ''; mudou();
    },
    histFiltro(el) { UI.histFiltro = el.dataset.v; UI.histPag = 1; renderCorpo(); },
    histPag(el) { UI.histPag = +el.dataset.n; renderCorpo(); },
    histLimpar() {
      const p = perfil(), vis = MC.evLista(p.doc).filter(e => !(p.limpos || []).includes(e.id)); if (!vis.length) return;
      if (!confirm('Limpar o histórico deste aparelho?\n\nOs registros somem só da sua tela. O mestre continua com o histórico completo do seu personagem.')) return;
      p.limpos = [...new Set([...(p.limpos || []), ...vis.map(e => e.id)])]; salvar(); renderCorpo();
    },
    atr(el) {
      const k = el.dataset.k, v = V(); setR(k, clampInt(v[k] + (+el.dataset.d), 0, 999)); ajustarPV(); mudou();
    },
    equipar(el) {
      const s = el.dataset.s, campoEl = document.getElementById('num-' + s), txt = campoEl ? campoEl.value.trim() : '';
      if (!txt) { UI.msgSlot = { s, tipo: 'err', icone: 'warn', html: 'Digite o número do item.' }; return renderCorpo(); }
      const r = equiparNoSlot(s, Math.round(+txt)); UI.msgSlot = { s, ...r };
      if (r.tipo === 'ok') { UI.campos['num-' + s] = undefined; if (campoEl) campoEl.value = String(Math.round(+txt)); } else UI.campos['num-' + s] = txt;
      mudou();
    },
    desequipar(el) {
      const s = el.dataset.s, v = V(), n = v.eq[s]; if (!n) return;
      const t = agora(), p = perfil(); MC.setReg(p.doc, 'eq.' + s, 0, t); MC.invAdd(p.doc, n, 1, 'jogador', t);
      UI.msgSlot = { s, tipo: 'ok', icone: 'check', html: `Desequipado: ${esc(nomeItem(n))}. Ele está no Inventário.` }; UI.campos['num-' + s] = undefined; mudou();
    },
    invAdd() {
      const nEl = $('#inv-n'), qEl = $('#inv-q'), p = perfil();
      const n = Math.round(+nEl.value), qv = qEl.value.trim(), q = qv === '' ? 1 : Math.round(+qv);
      const err = html => { UI.msgInv = { topo: true, tipo: 'err', icone: 'warn', html }; UI.campos['inv-n'] = nEl.value; UI.campos['inv-q'] = qEl.value; renderCorpo(); };
      if (!nEl.value.trim()) return err('Digite o número do item.');
      if (!CAT[n]) return err(`Não existe item com o número ${esc(n)}.`);
      if (!(q >= 1 && q <= 999)) return err('A quantidade precisa ser de 1 a 999.');
      MC.invAdd(p.doc, n, q, 'jogador', agora());
      UI.msgInv = { topo: true, tipo: 'ok', icone: 'check', html: `Adicionado: ${esc(CAT[n].nome)} ×${q}.` }; UI.campos['inv-n'] = ''; UI.campos['inv-q'] = ''; nEl.value = ''; qEl.value = ''; UI.foco = 'inv-n'; mudou();
    },
    invEquipar(el) {
      const n = +el.dataset.n, i = CAT[n], v = V(), s = MC.slotPadrao(i, v.eq);
      if (!s) { UI.msgInv = { geral: true, tipo: 'err', icone: 'warn', html: 'Esse item não pode ser equipado.' }; return renderCorpo(); }
      const r = equiparNoSlot(s, n); UI.msgInv = { geral: true, ...r }; mudou();
    },
    invUma(el) { MC.invTirarUma(perfil().doc, +el.dataset.n, agora()); UI.msgInv = null; mudou(); },
    invTudo(el) { const p = perfil(), t = agora(); MC.invAtivos(p.doc).filter(e => e.item === +el.dataset.n).forEach(e => MC.invDel(p.doc, e.id, t)); UI.msgInv = null; mudou(); },
    passiva(el) { const i = +el.dataset.i; setR('pa.' + i, V().pa[i] ? 0 : 1); mudou(); },
    condAdd() {
      const el = $('#cond-novo'), t = el.value.trim(); if (!t) { el.focus(); return; }
      MC.condAdd(perfil().doc, t, 'jogador', agora()); UI.campos['cond-novo'] = ''; el.value = ''; mudou();
    },
    condEditar(el) { UI.condEdit = el.dataset.id; UI.foco = 'cond-edit'; renderCorpo(); },
    condCancelar() { UI.condEdit = null; renderCorpo(); },
    condSalvar(el) {
      const t = ($('#cond-edit').value || '').trim(); if (!t) return;
      MC.condEdit(perfil().doc, el.dataset.id, t, agora()); UI.condEdit = null; mudou();
    },
    condDel(el) { if (!confirm('Remover esta condição?')) return; MC.condDel(perfil().doc, el.dataset.id, agora()); mudou(); }
  };
  function ajustarPV() { const v = V(), m = pvMaxAtual(); if (v.pv > m) setR('pv', Math.max(0, m)); }
  const C = {   // campos que gravam quando o jogador termina de digitar
    pv(el) { UI.msgPv = null; setR('pv', clampInt(el.value, 0, pvMaxAtual())); mudou(); },
    atr(el) { setR(el.dataset.k, clampInt(el.value, 0, 999)); ajustarPV(); mudou(); },
    ouro(el) { setR('ouro', clampInt(el.value, 0, 99999)); mudou(); },
    reg(el) { setR(el.dataset.k, el.value.slice(0, 60)); mudou(); },
    txt(el) { gravarTexto(el); }
  };
  function gravarTexto(el) {
    const k = el.dataset.k, v = el.value.slice(0, 4000);
    if (MC.reg(perfil().doc, k, '') !== v) { setR(k, v); histJog(); salvar(); renderCab(); }
  }

  // ---------- eventos ----------
  const raiz = $('#app');
  raiz.addEventListener('click', ev => { const el = ev.target.closest('[data-a]'); if (el && A[el.dataset.a] && !el.disabled) A[el.dataset.a](el); });
  raiz.addEventListener('change', ev => { const el = ev.target.closest('[data-c]'); if (el && C[el.dataset.c]) { clearTimeout(UI.deb); Morph.forcar = ev.target; try { C[el.dataset.c](el); } finally { Morph.forcar = null; } } });
  raiz.addEventListener('input', ev => {
    const el = ev.target.closest('[data-i]'); if (!el) return;
    if (el.dataset.i === 'txt') { clearTimeout(UI.deb); UI.deb = setTimeout(() => gravarTexto(el), 500); return; }
    if (el.dataset.i === 'campo') { UI.campos[el.id] = el.value; if (el.id === 'inv-n' || el.id === 'inv-q') { const pv = $('#previa'); if (pv) pv.innerHTML = previaInv($('#inv-n').value); } }
  });
  raiz.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter') return; const el = ev.target.closest('[data-enter]');
    if (el && el.tagName !== 'TEXTAREA' && A[el.dataset.enter]) { ev.preventDefault(); Morph.forcar = el; try { A[el.dataset.enter]({ dataset: { s: el.dataset.s } }); } finally { Morph.forcar = null; } }
  });
  raiz.addEventListener('submit', ev => {
    if (ev.target.id !== 'formEntrar') return; ev.preventDefault();
    entrar($('#e-nome').value, $('#e-pin').value, $('#e-manter').checked);
  });

  // ---------- início ----------
  (function iniciar() {
    const p = perfil();
    if (p && (!p.manter || !p.catalogo)) { ST.ativo = null; }          // sem "Manter conectado": pede o login de novo
    if (perfil()) { montarCat(perfil()); if (!perfil().hv) perfil().hv = MC.evSnap(perfil().doc); }
    renderTudo();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && Banco.modo !== 'celular-de-teste') navigator.serviceWorker.register('sw.js').catch(() => { });
  })();
  window.MesaApp = { estado: () => ST, ui: UI, atualizar, entrar, sair };
})();
