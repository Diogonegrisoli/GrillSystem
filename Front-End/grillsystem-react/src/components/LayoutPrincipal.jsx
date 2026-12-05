import { useState } from 'react'
import { navegacao } from '../config/modulos'
import Icone from './Icone'

function permitido(itemMenu, perfis, permissoes) {
  if (itemMenu.key === 'relatorios') return true
  if (permissoes.length) return permissoes.includes(itemMenu.key)
  if (itemMenu.role) return perfis.includes(itemMenu.role)
  if (itemMenu.roles) return itemMenu.roles.some((perfil) => perfis.includes(perfil))
  return true
}

export default function LayoutPrincipal({ rota, usuario, aoNavegar, aoSair, children }) {
  const [aberto, definirAberto] = useState(false)
  const [confirmarSaida, definirConfirmarSaida] = useState(false)
  const perfis = usuario?.perfis || []
  const permissoes = usuario?.permissoes || []
  const rotaAtiva = rota.split('/')[0]
  return (
    <div className="min-h-screen bg-slate-50">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-brand-950 text-white shadow-2xl transition-transform lg:translate-x-0 ${aberto ? 'translate-x-0' : '-translate-x-full'}`}>
        <button onClick={() => aoNavegar('dashboard')} className="border-b border-white/10 px-6 py-6 text-left"><span className="font-display text-2xl font-bold italic">Grill<span className="text-brand-300">System</span></span><small className="mt-1 block text-[10px] uppercase tracking-[.18em] text-white/45">Gestão integrada</small></button>
        <nav className="scrollbar-hidden flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {navegacao.filter((itemMenu) => permitido(itemMenu, perfis, permissoes)).map((itemMenu) => <button key={itemMenu.key} onClick={() => { aoNavegar(itemMenu.key); definirAberto(false) }} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${rotaAtiva === itemMenu.key ? 'bg-brand-600 text-white shadow-lg shadow-black/20' : 'text-white/65 hover:bg-white/8 hover:text-white'}`}><Icone nome={itemMenu.icon} tamanho={20} /><span>{itemMenu.label}</span></button>)}
        </nav>
        <button onClick={() => definirConfirmarSaida(true)} className="m-3 flex items-center gap-3 rounded-xl border-t border-white/10 px-4 py-3 text-sm font-medium text-red-200 hover:bg-white/8"><Icone nome="logout" tamanho={20} />Sair</button>
      </aside>
      {aberto && <button className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-sm lg:hidden" onClick={() => definirAberto(false)} aria-label="Fechar menu" />}
      <div className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-20 flex h-18 items-center border-b border-slate-200 bg-white/90 px-4 backdrop-blur md:px-8">
          <button onClick={() => definirAberto(true)} className="grid size-10 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden"><Icone nome="menu" /></button>
          <div className="ml-auto flex items-center gap-3"><div className="hidden text-right sm:block"><strong className="block text-sm text-slate-800">{usuario?.nomeFuncionario || 'Usuário'}</strong><small className="text-xs text-slate-500">{perfis.join(' • ')}</small></div><div className="grid size-10 place-items-center rounded-full bg-brand-700 font-bold text-white">{(usuario?.nomeFuncionario || 'U')[0].toUpperCase()}</div></div>
        </header>
        <main className="p-4 md:p-8 lg:p-10">{children}</main>
      </div>
      {confirmarSaida && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="titulo-saida"><section className="w-full max-w-md rounded-2xl bg-white p-7 text-center shadow-2xl"><div className="mx-auto grid size-14 place-items-center rounded-full bg-red-50 text-red-600"><Icone nome="logout" /></div><h2 id="titulo-saida" className="mt-5 text-xl font-bold text-slate-900">Deseja sair do sistema?</h2><p className="mt-2 text-sm text-slate-500">Sua sessão será encerrada e você voltará para a tela de acesso.</p><div className="mt-6 flex justify-center gap-3"><button onClick={() => definirConfirmarSaida(false)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold">Cancelar</button><button onClick={aoSair} className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700">Sair</button></div></section></div>}
    </div>
  )
}
