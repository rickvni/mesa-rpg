/* ===== Atualiza um pedaço da tela trocando só o que mudou =====
   Assim o botão que a pessoa está tocando não é apagado no meio do toque (o que fazia o primeiro toque se perder
   quando um campo ainda estava sendo editado), e o campo em foco, o cursor e a rolagem são mantidos. */
(function (raiz) {
  'use strict';
  const M = { forcar: null };   // campo cujo valor deve ser atualizado mesmo estando em foco (o que acabou de ser alterado)
  const foco = x => document.activeElement === x && M.forcar !== x;
  function atributos(x, y) {
    Array.from(x.attributes).forEach(a => { if (!y.hasAttribute(a.name)) x.removeAttribute(a.name); });
    Array.from(y.attributes).forEach(a => { if (x.getAttribute(a.name) !== a.value) x.setAttribute(a.name, a.value); });
  }
  function valor(x, y) {
    if (x.tagName === 'TEXTAREA') { if (!foco(x) && x.value !== y.value) x.value = y.value; return; }
    if (x.tagName === 'SELECT') {
      filhos(x, y);
      const i = Array.from(y.options).findIndex(o => o.hasAttribute('selected'));
      if (!foco(x) && i >= 0 && x.selectedIndex !== i) x.selectedIndex = i;
      return;
    }
    const t = (x.type || '').toLowerCase();
    if (t === 'checkbox' || t === 'radio') { x.checked = y.hasAttribute('checked'); return; }
    if (!foco(x)) { const v = y.getAttribute('value') || ''; if (x.value !== v) x.value = v; }
  }
  function filhos(a, b) {
    const novos = Array.from(b.childNodes); let i = 0;
    novos.forEach(y => {
      const x = a.childNodes[i++];
      if (!x) { a.appendChild(y.cloneNode(true)); return; }
      if (x.nodeType !== y.nodeType || (x.nodeType === 1 && x.nodeName !== y.nodeName)) { a.replaceChild(y.cloneNode(true), x); return; }
      if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
      atributos(x, y);
      if (x.tagName === 'INPUT' || x.tagName === 'TEXTAREA' || x.tagName === 'SELECT') valor(x, y); else filhos(x, y);
    });
    while (a.childNodes.length > novos.length) a.removeChild(a.lastChild);
  }
  M.patch = function (el, html) {
    const t = document.createElement('template'); t.innerHTML = html;
    filhos(el, t.content);
  };
  raiz.Morph = M;
})(window);
