import { useCallback, useEffect, useState } from 'react'
import LayoutPrincipal from './components/LayoutPrincipal'
import { definirToken, obterToken, requisicoes } from './services/clienteApi'
import PaginaAcesso from './pages/PaginaAcesso'
import PaginaNaoEncontrada from './pages/PaginaNaoEncontrada'
import PaginaPainel from './pages/PaginaPainel'
import { paginasDosModulos } from './pages/paginasDosModulos'

function obterRotaAtual() {
  return window.location.hash.replace(/^#\/?/, '') || 'dashboard'
}

export default function App() {
  const [sessao, definirSessao] = useState({ carregando: Boolean(obterToken()), usuario: null })
  const [rota, definirRota] = useState(obterRotaAtual())
  const [aviso, definirAviso] = useState(null)

  const sair = useCallback(() => {
    definirToken(null)
    definirSessao({ carregando: false, usuario: null })
    window.location.hash = ''
  }, [])

  const carregarUsuario = useCallback(async () => {
    if (!obterToken()) { definirSessao({ carregando: false, usuario: null }); return }
    try {
      const usuario = await requisicoes.get('/auth/me')
      definirSessao({ carregando: false, usuario })
    } catch {
      sair()
    }
  }, [sair])

  // A sessão armazenada precisa ser validada na API quando a aplicação inicia.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { carregarUsuario() }, [carregarUsuario])
  useEffect(() => {
    const alterar = () => definirRota(obterRotaAtual())
    const naoAutorizado = () => sair()
    window.addEventListener('hashchange', alterar)
    window.addEventListener('imperiosys:unauthorized', naoAutorizado)
    return () => { window.removeEventListener('hashchange', alterar); window.removeEventListener('imperiosys:unauthorized', naoAutorizado) }
  }, [sair])

  function navegar(proximaRota) {
    window.location.hash = `/${proximaRota}`
    definirRota(proximaRota)
  }

  function notificar(mensagem, tipo = 'success') {
    definirAviso({ mensagem, tipo })
    window.clearTimeout(notificar.temporizador)
    notificar.temporizador = window.setTimeout(() => definirAviso(null), 4500)
  }

  if (sessao.carregando) return <div className="grid min-h-screen place-items-center bg-slate-50"><div className="text-center"><span className="mx-auto block size-9 animate-spin rounded-full border-4 border-brand-100 border-t-brand-700" /><strong className="mt-4 block text-sm text-slate-600">Carregando GrillSystem...</strong></div></div>
  if (!sessao.usuario) return <PaginaAcesso aoEntrar={carregarUsuario} />

  const [chaveModulo, acao] = rota.split('/')
  const PaginaModulo = paginasDosModulos[chaveModulo]
  const pagina = rota === 'dashboard'
    ? <PaginaPainel usuario={sessao.usuario} aoNavegar={navegar} />
    : PaginaModulo && (!acao || acao === 'novo')
      ? <PaginaModulo acao={acao} usuario={sessao.usuario} aoNavegar={navegar} notificar={notificar} />
      : <PaginaNaoEncontrada aoNavegar={navegar} />

  return (
    <LayoutPrincipal rota={rota} usuario={sessao.usuario} aoNavegar={navegar} aoSair={sair}>
      {pagina}
      {aviso && <div className={`fixed right-5 bottom-5 z-50 flex max-w-md items-center gap-3 rounded-xl px-5 py-4 text-sm font-medium text-white shadow-2xl ${aviso.tipo === 'error' ? 'bg-red-600' : 'bg-emerald-600'}`} role="status">{aviso.mensagem}<button className="ml-auto text-xl" onClick={() => definirAviso(null)}>×</button></div>}
    </LayoutPrincipal>
  )
}
