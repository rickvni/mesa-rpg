/* ===== Ligação com o banco online (Supabase) =====
   Fala com a função "mesa" do servidor. Usada pelo programa do mestre e pelo aplicativo do jogador.
   Erros viram objetos com .codigo: 'sem-conexao' (internet/servidor fora), 'login', 'vazio', 'bloqueado', 'senha'... */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.MesaBancoOnline = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function criar(cfg, f) {
    const url = String(cfg.url || '').replace(/\/+$/, ''), chave = String(cfg.chave || ''), busca = f || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    const erro = (codigo, msg) => Object.assign(new Error(msg), { codigo });
    async function chamar(op, dados, limiteMs) {
      if (!url || !chave) throw erro('sem-conexao', 'A conexão com o banco online ainda não foi configurada.');
      const ctl = typeof AbortController === 'function' ? new AbortController() : null, t = ctl ? setTimeout(() => ctl.abort(), limiteMs || 30000) : null;
      let resp, txt;
      try {
        resp = await busca(url + '/functions/v1/mesa', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: chave, Authorization: 'Bearer ' + chave }, body: JSON.stringify({ op, ...dados }), signal: ctl ? ctl.signal : undefined });
        txt = await resp.text();
      } catch (e) { throw erro('sem-conexao', 'Sem conexão com o servidor.'); }
      finally { if (t) clearTimeout(t); }
      let j; try { j = JSON.parse(txt); } catch (e) { throw erro('sem-conexao', 'O servidor não respondeu direito (código ' + resp.status + ').'); }
      if (!j || j.ok !== true) { const e = (j && j.erro) || {}; throw erro(e.codigo || 'erro', e.mensagem || 'Erro no servidor.'); }
      return j.res;
    }
    return {
      chamar,
      jogadorEntrar: (nome, pin) => chamar('jogadorEntrar', { nome, pin }),
      jogadorAtualizar: (nome, pin, doc, catVersao) => chamar('jogadorAtualizar', { nome, pin, doc, catVersao }),
      mestreVerificar: senha => chamar('mestreVerificar', { senha }),
      mestreAtualizar: (senha, pacote) => chamar('mestreAtualizar', { senha, pacote }, 90000)
    };
  }
  return { criar };
});
