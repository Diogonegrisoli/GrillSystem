import { useState } from 'react'
import { definirToken, requisicoes } from '../services/clienteApi'
import Icone from '../components/Icone'

export default function PaginaAcesso({ aoEntrar }) {
  const [formulario, definirFormulario] = useState({ email: '', senha: '' })
  const [mostrarSenha, definirMostrarSenha] = useState(false)
  const [carregando, definirCarregando] = useState(false)
  const [erro, definirErro] = useState('')

  async function enviar(evento) {
    evento.preventDefault(); definirCarregando(true); definirErro('')
    try {
      const resultado = await requisicoes.post('/auth/login', formulario)
      definirToken(resultado.token)
      await aoEntrar(resultado)
    } catch (motivo) { definirErro(motivo.message) } finally { definirCarregando(false) }
  }

  return (
    <main className="grid min-h-screen bg-[#f3f3f4] lg:grid-cols-[52%_48%]">
      <section className="relative hidden overflow-hidden bg-[radial-gradient(circle_at_18%_15%,#583293_0%,#342061_42%,#1e123c_100%)] lg:flex lg:items-center">
        <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(120deg,transparent_20%,#986bd0_48%,transparent_75%)]" />
        <div className="relative ml-[6.5%] max-w-sm text-white">
          <h1 className="font-display text-5xl font-bold italic tracking-tight">Grill<span className="text-brand-300">System</span></h1>
          <div className="mt-4 h-px w-32 bg-brand-300/70" />
          <p className="mt-5 text-lg leading-relaxed text-white/65">O controle financeiro e de estoque<br />em seu domínio.</p>
        </div>
      </section>
      <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <div className="mb-12 lg:hidden"><h1 className="font-display text-4xl font-bold italic text-brand-800">GrillSystem</h1></div>
          <span className="text-xs font-bold uppercase tracking-[.2em] text-brand-600">Acesso seguro</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Bem-vindo de volta</h2>
          <p className="mt-2 text-sm text-slate-500">Entre com suas credenciais para acessar o sistema.</p>
          <form className="mt-10 space-y-6" onSubmit={enviar}>
            <label className="block"><span className="text-sm font-semibold text-slate-700">E-mail</span><input type="email" value={formulario.email} autoComplete="username" required placeholder="seu@email.com" onChange={(evento) => definirFormulario({ ...formulario, email: evento.target.value })} className="mt-2 w-full border-0 border-b border-slate-400 bg-transparent px-1 py-3 text-sm transition placeholder:text-slate-400 focus:border-brand-700" /></label>
            <label className="block"><span className="text-sm font-semibold text-slate-700">Senha</span><div className="relative"><input type={mostrarSenha ? 'text' : 'password'} value={formulario.senha} autoComplete="current-password" required placeholder="Digite sua senha" onChange={(evento) => definirFormulario({ ...formulario, senha: evento.target.value })} className="mt-2 w-full border-0 border-b border-slate-400 bg-transparent px-1 py-3 pr-11 text-sm transition placeholder:text-slate-400 focus:border-brand-700" /><button type="button" onClick={() => definirMostrarSenha(!mostrarSenha)} className="absolute right-1 bottom-2.5 grid size-9 place-items-center text-slate-500 hover:text-brand-700" aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}><Icone nome="eye" tamanho={19} /></button></div></label>
            {erro && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}
            <button disabled={carregando} className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-800 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-900/20 transition hover:bg-brand-700 disabled:opacity-60">{carregando ? 'Entrando...' : 'Entrar'}</button>
          </form>
        </div>
      </section>
    </main>
  )
}
