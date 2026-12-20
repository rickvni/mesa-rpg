/* ===== Banco de teste: faz o papel do Supabase no seu computador =====
   Guarda tudo no armazenamento do navegador (chave mesa_banco_teste_v1).
   As funções abaixo têm os mesmos nomes e respostas que o banco online terá depois. */
(function (raiz, fabrica) {
  const Core = (typeof module === 'object' && module.exports) ? require('./banco_core.js') : raiz.MesaCore;
  if (typeof module === 'object' && module.exports) module.exports = fabrica(Core);
  else raiz.MesaBancoTeste = fabrica(Core);
})(typeof self !== 'undefined' ? self : this, function (Core) {
  'use strict';
  const CHAVE = 'mesa_banco_teste_v1';

  class ErroBanco extends Error { constructor(codigo, mensagem) { super(mensagem || codigo); this.codigo = codigo; } }

  // armazém do navegador (localStorage) ou da memória (testes no Node)
  function armazemNavegador() {
    return {
      ler() { try { return JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { return null; } },
      gravar(o) { localStorage.setItem(CHAVE, JSON.stringify(o)); }
    };
  }
  function armazemMemoria() { let x = null; return { ler: () => x && JSON.parse(JSON.stringify(x)), gravar: o => { x = JSON.parse(JSON.stringify(o)); } }; }

  class BancoTeste {
    constructor(armazem) { this.arm = armazem || armazemNavegador(); }
    _ler() {
      const e = this.arm.ler() || {};
      return { v: 1, catalogo: [], catVersao: '', config: { xp: [], classes: [] }, signos: [], encTextos: {}, jogadores: {}, semInternet: false, ...e };
    }
    _gravar(e) { this.arm.gravar(e); }
    _hora() { return Date.now(); }

    // ---------- lado do mestre ----------
    // fichas: [{id, nome, pin, doc}]. catalogo/config/signos/encTextos: enviados quando mudam.
    async mestreAtualizar(p) {
      const E = this._ler(), agora = this._hora();
      if (p.catalogo) {
        E.catalogo = p.catalogo; E.config = p.config || E.config; E.signos = p.signos || E.signos; E.encTextos = p.encTextos || {};
        E.catVersao = Core.hashTexto(JSON.stringify([E.catalogo, E.config, E.signos]));
      }
      const ids = new Set(), saida = [];
      (p.fichas || []).forEach(f => {
        ids.add(f.id);
        let rec = E.jogadores[f.id];
        if (!rec) rec = E.jogadores[f.id] = { id: f.id, nome: f.nome, pin: f.pin, doc: Core.docNovo(f.id) };
        rec.nome = f.nome; rec.pin = String(f.pin || '');   // nome (login) e PIN: só o mestre define
        const antes = Core.clone(rec.doc); antes.ev = {};
        rec.doc = Core.aplicarMestre(rec.doc, f.doc, agora);
        saida.push({ id: f.id, doc: Core.clone(rec.doc), antes });
      });
      Object.keys(E.jogadores).forEach(id => { if (!ids.has(id)) delete E.jogadores[id]; });
      this._gravar(E);
      return { agora, fichas: saida, catVersao: E.catVersao };
    }
    // estado geral (usado só pelo painel de testes do mestre)
    async estado() { const E = this._ler(); return { jogadores: Object.keys(E.jogadores).length, itens: E.catalogo.length, semInternet: E.semInternet }; }
    async definirSemInternet(v) { const E = this._ler(); E.semInternet = !!v; this._gravar(E); return true; }

    // ---------- lado do jogador ----------
    _autenticar(E, nome, pin) {
      if (E.semInternet) throw new ErroBanco('sem-conexao', 'Sem conexão.');
      if (!E.catalogo.length) throw new ErroBanco('vazio', 'O programa do mestre ainda não enviou os dados. No programa do mestre, clique em Atualizar com os jogadores.');
      const n = Core.semAcento(nome), rec = Object.values(E.jogadores).find(r => Core.semAcento(r.nome) === n);
      if (!rec || String(rec.pin) !== String(pin)) throw new ErroBanco('login', 'Nome ou PIN incorretos.');
      return rec;
    }
    _resposta(E, rec, agora, catVersaoCliente) {
      const doc = rec.doc, v = Core.valores(doc), enc = {};
      Object.keys(v.enc).forEach(n => { if (E.encTextos[n]) enc[n] = E.encTextos[n]; });    // só o que o mestre liberou
      const signo = (E.signos || []).filter(s => Core.semAcento(s.signo) === Core.semAcento(v.signo));
      const r = { agora, id: rec.id, nome: rec.nome, doc: Core.clone(doc), enc, signo, catVersao: E.catVersao };
      if (catVersaoCliente !== E.catVersao) { r.catalogo = E.catalogo; r.config = E.config; }
      return r;
    }
    async jogadorEntrar(nome, pin) {
      const E = this._ler(), rec = this._autenticar(E, nome, pin);
      return this._resposta(E, rec, this._hora(), null);
    }
    // doc = ficha do jogador (com as alterações dele). Devolve a ficha fundida e a versão anterior do servidor.
    async jogadorAtualizar(nome, pin, doc, catVersaoCliente) {
      const E = this._ler(), rec = this._autenticar(E, nome, pin), agora = this._hora();
      const antes = Core.clone(rec.doc); antes.ev = {};
      rec.doc = Core.aplicarJogador(rec.doc, doc || Core.docNovo(rec.id), agora, Core.mapaCatalogo(E.catalogo));
      this._gravar(E);
      const r = this._resposta(E, rec, agora, catVersaoCliente); r.antes = antes;
      return r;
    }
  }
  return { BancoTeste, ErroBanco, armazemNavegador, armazemMemoria, CHAVE };
});
