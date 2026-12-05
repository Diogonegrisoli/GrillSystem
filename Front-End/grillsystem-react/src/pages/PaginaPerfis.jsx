import { useCallback, useEffect, useState } from 'react'
import Icone from '../components/Icone'
import { navegacao } from '../config/modulos'
import { requisicoes } from '../services/clienteApi'

const telas = navegacao.map(({ key, label }) => ({ key, label }))
const vazio = { nome: '', permissoes: [] }

export default function PaginaPerfis({ notificar }) {
  const [perfis, definirPerfis] = useState([])
  const [editando, definirEditando] = useState(null)
  const [formulario, definirFormulario] = useState(vazio)
  const [erro, definirErro] = useState('')

  const carregar = useCallback(async () => {
    try { definirPerfis(await requisicoes.get('/perfil')) } catch (motivo) { definirErro(motivo.message) }
  }, [])
  // A listagem precisa ser sincronizada com a API ao abrir a página.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { carregar() }, [carregar])

  function abrir(perfil = null) {
    definirEditando(perfil || { id: null })
    definirFormulario(perfil ? { nome: perfil.nome, permissoes: [...perfil.permissoes] } : { ...vazio, permissoes: [] })
    definirErro('')
  }

  function alternar(tela) {
    definirFormulario((atual) => ({ ...atual, permissoes: atual.permissoes.includes(tela) ? atual.permissoes.filter((item) => item !== tela) : [...atual.permissoes, tela] }))
  }

  async function salvar(evento) {
    evento.preventDefault(); definirErro('')
    try {
      if (editando.id) await requisicoes.put(`/perfil/${editando.id}`, formulario)
      else await requisicoes.post('/perfil', formulario)
      notificar('Perfil e permissões salvos com sucesso.'); definirEditando(null); carregar()
    } catch (motivo) { definirErro(motivo.message) }
  }

  async function excluir(perfil) {
    if (!window.confirm(`Excluir o perfil ${perfil.nome}?`)) return
    try { await requisicoes.delete(`/perfil/${perfil.id}`); notificar('Perfil excluído com sucesso.'); carregar() } catch (motivo) { notificar(motivo.message, 'error') }
  }

  return <>
    <header className="mb-7 flex flex-wrap items-end justify-between gap-5"><div><span className="text-xs font-bold uppercase tracking-[.18em] text-brand-500">Segurança</span><h1 className="mt-2 text-3xl font-bold text-slate-950">Perfis e permissões</h1><p className="mt-2 text-sm text-slate-500">Consulte e defina as telas disponíveis para cada perfil.</p></div><button onClick={() => abrir()} className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-3 text-sm font-semibold text-white"><Icone nome="plus" tamanho={18} />Criar perfil</button></header>
    {erro && !editando && <p className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{erro}</p>}
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{perfis.map((perfil) => <article key={perfil.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><h2 className="font-bold text-slate-900">{perfil.nome}</h2><p className="mt-1 text-sm text-slate-500">{perfil.permissoes.length} tela(s) liberada(s)</p></div><div className="flex"><button onClick={() => abrir(perfil)} className="grid size-9 place-items-center rounded-lg text-brand-700 hover:bg-brand-50" title="Editar"><Icone nome="edit" tamanho={17} /></button>{perfil.id > 7 && <button onClick={() => excluir(perfil)} className="grid size-9 place-items-center rounded-lg text-red-600 hover:bg-red-50" title="Excluir"><Icone nome="trash" tamanho={17} /></button>}</div></div><div className="mt-4 flex flex-wrap gap-1.5">{perfil.permissoes.length ? perfil.permissoes.map((item) => <span key={item} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{telas.find((tela) => tela.key === item)?.label || item}</span>) : <span className="text-xs text-slate-400">Nenhuma permissão configurada</span>}</div></article>)}</section>
    {editando && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"><section className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-7 shadow-2xl"><div className="flex justify-between"><div><small className="font-bold uppercase tracking-wider text-brand-500">Controle de acesso</small><h2 className="mt-1 text-xl font-bold">{editando.id ? 'Editar perfil' : 'Criar perfil'}</h2></div><button onClick={() => definirEditando(null)} className="grid size-10 place-items-center rounded-xl hover:bg-slate-100"><Icone nome="close" /></button></div><form onSubmit={salvar} className="mt-6"><label><span className="text-sm font-semibold text-slate-700">Nome do perfil *</span><input required maxLength="80" value={formulario.nome} onChange={(evento) => definirFormulario({ ...formulario, nome: evento.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" /></label><fieldset className="mt-6"><div className="flex items-center justify-between gap-3"><legend className="text-sm font-semibold text-slate-700">Telas permitidas</legend><button type="button" onClick={() => definirFormulario((atual) => ({ ...atual, permissoes: [] }))} disabled={!formulario.permissoes.length} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40">Limpar seleções</button></div><div className="mt-3 grid gap-2 sm:grid-cols-2">{telas.map((tela) => <label key={tela.key} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50"><input type="checkbox" checked={formulario.permissoes.includes(tela.key)} onChange={() => alternar(tela.key)} className="size-4 accent-brand-700" /><span className="text-sm text-slate-700">{tela.label}</span></label>)}</div></fieldset>{erro && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{erro}</p>}<footer className="mt-7 flex justify-end gap-3"><button type="button" onClick={() => definirEditando(null)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold">Cancelar</button><button className="rounded-xl bg-brand-700 px-5 py-3 text-sm font-semibold text-white">Salvar perfil</button></footer></form></section></div>}
  </>
}
