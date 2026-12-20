// Configuração do aplicativo do jogador.
// modo "online": fala com o servidor (Supabase). A chave abaixo é PÚBLICA por desenho: ela sozinha não abre nenhuma tabela.
// modo "teste": usa o banco de teste deste computador (nada vai para a internet). Também dá para usar index.html?modo=teste
window.MESA_CONFIG = {
  modo: 'online',
  url: 'https://eiaaksntifmoierofiwl.supabase.co',
  chave: 'sb_publishable_m7c_r_7VVMizfPJvJg5L2w_iR_xjbk8'
};
