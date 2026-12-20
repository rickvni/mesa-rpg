/* ===== Ligação do aplicativo com o banco de dados =====
   O aplicativo só conhece duas operações: jogadorEntrar(nome, pin) e jogadorAtualizar(nome, pin, doc, catVersao).
   Elas funcionam de três jeitos, escolhidos aqui:
   1. Celular de teste dentro do programa do mestre: as chamadas vão por mensagem para o programa do mestre.
   2. Página aberta sozinha no modo teste: usa o banco de teste guardado neste navegador.
   3. Banco online (Supabase): endereço e chave pública no config.js. */
(function () {
  const cfg = { ...(window.MESA_CONFIG || { modo: 'teste' }) };
  if (/[?&]modo=teste/.test(location.search)) cfg.modo = 'teste';   // abrir o app sozinho no computador com o banco de teste: index.html?modo=teste
  const embutido = window.parent !== window && /[?&]teste=1/.test(location.search);
  const erro = (codigo, msg) => Object.assign(new Error(msg), { codigo });
  const esperar = ms => new Promise(r => setTimeout(r, ms));

  // ---- 1. por mensagem (celular de teste) ----
  const pend = {}; let seq = 0;
  window.addEventListener('message', ev => {
    const m = ev.data; if (!m || m.mesa !== 'banco-resp' || !pend[m.id]) return;
    const p = pend[m.id]; delete pend[m.id]; clearTimeout(p.t);
    if (m.ok) p.res(m.res); else p.rej(erro(m.erro.codigo, m.erro.mensagem));
  });
  const viaPonte = (op, ...args) => new Promise((res, rej) => {
    const id = ++seq, t = setTimeout(() => { delete pend[id]; rej(erro('sem-conexao', 'Sem conexão.')); }, 10000);
    pend[id] = { res, rej, t };
    window.parent.postMessage({ mesa: 'banco', id, op, args: JSON.parse(JSON.stringify(args)) }, '*');
  });

  // ---- 2. banco de teste local ----
  let local = null;
  const viaLocal = async (op, ...args) => {
    if (!local) local = new window.MesaBancoTeste.BancoTeste();
    await esperar(250);
    return local[op](...args);
  };

  // ---- 3. banco online (etapa 4) ----
  let online = null;
  const viaOnline = async (op, ...args) => {
    if (!online) online = window.MesaBancoOnline.criar(cfg);
    return online[op](...args);
  };

  const via = embutido ? viaPonte : cfg.modo === 'teste' ? viaLocal : viaOnline;
  window.BancoApp = {
    modo: embutido ? 'celular-de-teste' : cfg.modo,
    jogadorEntrar: (nome, pin) => via('jogadorEntrar', nome, pin),
    jogadorAtualizar: (nome, pin, doc, catVersao) => via('jogadorAtualizar', nome, pin, doc, catVersao)
  };
})();
