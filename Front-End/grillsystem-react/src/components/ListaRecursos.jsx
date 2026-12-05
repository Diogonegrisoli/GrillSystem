import { useCallback, useEffect, useMemo, useState } from 'react'
import { listarPaginado, listarTodos, requisicoes } from '../services/clienteApi'
import Icone from './Icone'
import { aplicarMascara, campoComMascara, normalizarCampo } from '../utils/formatos'

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const numeroDecimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 })
const classeCampo = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:bg-slate-100'

function formatar(valor, coluna) {
  if (valor === null || valor === undefined || valor === '') return '—'
  if (coluna.format === 'currency') return moeda.format(valor)
  if (coluna.format === 'decimal') return numeroDecimal.format(valor)
  if (coluna.format === 'date') return new Date(`${String(valor).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR')
  if (coluna.format === 'datetime') return new Date(valor).toLocaleString('pt-BR')
  if (coluna.format === 'document') { const digitos = String(valor).replace(/\D/g, ''); return digitos.length === 11 ? digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : digitos.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') }
  if (coluna.format === 'array') return Array.isArray(valor) ? valor.join(', ') : valor
  if (coluna.format === 'arrayCount') return Array.isArray(valor) ? valor.length : Number(valor) || 0
  if (coluna.format === 'active') return <Etiqueta tom={Number(valor) === 0 ? 'green' : 'amber'}>{Number(valor) === 0 ? 'Ativo' : 'Inativo'}</Etiqueta>
  if (coluna.format === 'blocked') return <Etiqueta tom={valor ? 'red' : 'green'}>{valor ? 'Bloqueado' : 'Liberado'}</Etiqueta>
  if (coluna.options) return <Etiqueta tom="purple">{coluna.options[Number(valor)] ?? valor}</Etiqueta>
  return String(valor)
}

function Etiqueta({ tom, children }) {
  const cores = { green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-red-700', purple: 'bg-brand-50 text-brand-700' }
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${cores[tom]}`}>{children}</span>
}

function DialogoEdicao({ configuracao, registro, aoFechar, aoSalvar }) {
  const campos = useMemo(() => [...(configuracao.editFields || configuracao.fields.filter((campo) => !campo.createOnly)), ...(configuracao.editExtra || [])], [configuracao])
  const [formulario, definirFormulario] = useState(() => Object.fromEntries(campos.map((campo) => [campo.name, campo.name === 'perfil' ? registro.perfis?.[0] ?? '' : campoComMascara(campo.name) ? aplicarMascara(campo.name, registro[campo.name] ?? '') : campo.type === 'date' ? String(registro[campo.name] || '').slice(0, 10) : campo.type === 'datetime-local' ? String(registro[campo.name] || '').slice(0, 16) : registro[campo.name] ?? ''])))
  const [consultas, definirConsultas] = useState({})
  const [composicao, definirComposicao] = useState([])
  const [materias, definirMaterias] = useState([])
  const [erro, definirErro] = useState('')
  const [salvando, definirSalvando] = useState(false)
  const [semComposicao, definirSemComposicao] = useState(false)

  useEffect(() => {
    Promise.all(campos.filter((campo) => campo.type === 'lookup' || campo.type === 'remoteSelect').map(async (campo) => {
      const resultado = campo.type === 'remoteSelect' ? await requisicoes.get(campo.endpoint) : await listarPaginado(campo.endpoint, 1, 100)
      return [campo.name, (campo.type === 'remoteSelect' ? resultado : resultado.itens || []).map((item) => ({ value: item[campo.optionValue] ?? item.id, label: item[campo.optionLabel] ?? item.id }))]
    })).then((pares) => definirConsultas(Object.fromEntries(pares)))
  }, [campos])

  useEffect(() => {
    if (!configuracao.editRelation) return
    Promise.all([listarTodos(configuracao.editRelation.endpoint), listarTodos('/produto')]).then(([relacoes, produtos]) => {
      const nomes = relacoes.filter((item) => item[configuracao.editRelation.ownerKey] === registro.id).map((item) => {
        const produto = produtos.find((opcao) => opcao.id === item.produtoId)
        return `${produto?.descricao || `Produto #${item.produtoId}`} (${item.quantidade || registro.quantidade} un.)`
      })
      definirFormulario((atual) => ({ ...atual, [configuracao.editRelation.field]: nomes.join(', ') }))
    }).catch((motivo) => definirErro(motivo.message))
  }, [configuracao.editRelation, registro.id, registro.quantidade])

  useEffect(() => {
    if (configuracao.repeater !== 'composicoes') return
    Promise.all([listarTodos('/produto-materia-prima'), listarTodos('/materia-prima')]).then(([relacoes, opcoes]) => {
      const composicaoProduto = relacoes.filter((item) => item.produtoId === registro.id)
      definirMaterias(opcoes.map((item) => ({ value: item.id, label: item.descricao })))
      definirComposicao(composicaoProduto.map((item) => ({ id: item.id, resourceId: String(item.materiaPrimaId), quantidade: String(item.quantidadeNecessaria) })))
      definirSemComposicao(composicaoProduto.length === 0)
    }).catch((motivo) => definirErro(motivo.message))
  }, [configuracao.repeater, registro.id])

  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => {
    if (configuracao.endpoint !== '/endereco') return
    const cep = String(formulario.cep || '').replace(/\D/g, '')
    if (cep.length !== 8) return
    const temporizador = window.setTimeout(async () => {
      try {
        const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
        const dados = await resposta.json()
        if (!resposta.ok || dados.erro) return
        definirFormulario((atual) => ({ ...atual, logradouro: dados.logradouro || '', bairro: dados.bairro || '', cidade: dados.localidade || '', estado: dados.uf || '' }))
      } catch { /* O preenchimento manual permanece disponível. */ }
    }, 350)
    return () => window.clearTimeout(temporizador)
  }, [configuracao.endpoint, formulario.cep])

  async function enviar(evento) {
    evento.preventDefault(); definirSalvando(true); definirErro('')
    try {
      const conteudo = {}
      for (const campo of campos) {
        if (campo.presentationOnly) continue
        let valor = normalizarCampo(campo.name, formulario[campo.name])
        if (campo.type === 'email' && !campo.required && valor === '') valor = null
        else if (campo.nullable && valor === '') valor = null
        else if (campo.type === 'number' || campo.type === 'lookup') valor = Number(valor)
        if (campo.type === 'select' && campo.options?.some((opcao) => typeof opcao.value === 'number')) valor = Number(valor)
        if (campo.type === 'datetime-local' && valor) valor = new Date(valor).toISOString()
        conteudo[campo.name] = valor
      }
      if (configuracao.repeater === 'composicoes' && composicao.length === 0 && !semComposicao) throw new Error('Inclua ao menos uma matéria-prima na composição ou marque o produto como de repasse.')
      await requisicoes.put(`${configuracao.endpoint}/${registro.id}`, conteudo)
      if (configuracao.repeater === 'composicoes') {
        const atuais = await listarTodos('/produto-materia-prima')
        const atuaisDoProduto = atuais.filter((item) => item.produtoId === registro.id)
        await Promise.all(atuaisDoProduto.filter((item) => !composicao.some((editado) => editado.id === item.id)).map((item) => requisicoes.delete(`/produto-materia-prima/${item.id}`)))
        await Promise.all(composicao.map((item) => {
          const corpo = { produtoId: registro.id, materiaPrimaId: Number(item.resourceId), quantidadeNecessaria: Number(item.quantidade) }
          return item.id ? requisicoes.put(`/produto-materia-prima/${item.id}`, corpo) : requisicoes.post('/produto-materia-prima', corpo)
        }))
      }
      aoSalvar()
    } catch (motivo) { definirErro(motivo.message) } finally { definirSalvando(false) }
  }

  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm">
    <section className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white shadow-2xl">
      <header className="flex items-center justify-between border-b border-slate-200 p-6"><div><small className="font-bold uppercase tracking-wider text-brand-500">Edição</small><h2 className="mt-1 text-xl font-bold">Editar {configuracao.singular}</h2></div><button onClick={aoFechar} className="grid size-10 place-items-center rounded-xl hover:bg-slate-100"><Icone nome="close" /></button></header>
      <form onSubmit={enviar} className="p-6">
        <div className="grid gap-5 md:grid-cols-2">{campos.map((campo) => <label key={campo.name} className={campo.type === 'textarea' || campo.wide ? 'md:col-span-2' : ''}><span className="text-sm font-semibold text-slate-700">{campo.label}</span>{campo.type === 'textarea' ? <textarea rows="4" required={campo.required} disabled={campo.readOnly} value={formulario[campo.name]} onChange={(evento) => definirFormulario({ ...formulario, [campo.name]: evento.target.value })} className={classeCampo} /> : ['select', 'lookup', 'remoteSelect'].includes(campo.type) ? <select required={campo.required} disabled={campo.readOnly} value={formulario[campo.name]} onChange={(evento) => definirFormulario({ ...formulario, [campo.name]: evento.target.value })} className={classeCampo}><option value="">Selecione</option>{(campo.type === 'select' ? campo.options || [] : consultas[campo.name] || []).map((opcao) => <option key={opcao.value} value={opcao.value}>{opcao.label}</option>)}</select> : <input required={campo.required} disabled={campo.readOnly} type={campo.type || 'text'} value={formulario[campo.name]} onChange={(evento) => definirFormulario({ ...formulario, [campo.name]: campoComMascara(campo.name) ? aplicarMascara(campo.name, evento.target.value) : evento.target.value })} className={classeCampo} />}</label>)}</div>
        {configuracao.repeater === 'composicoes' && <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5"><div className="flex items-center justify-between gap-3"><div><h3 className="font-bold text-slate-900">Composição do produto</h3><p className="mt-1 text-sm text-slate-500">Defina as matérias-primas e quantidades necessárias.</p></div>{!semComposicao && <button type="button" onClick={() => definirComposicao([...composicao, { id: null, resourceId: '', quantidade: '' }])} className="rounded-xl border border-brand-200 bg-white px-4 py-2 text-sm font-semibold text-brand-700">Adicionar item</button>}</div><label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-brand-200 bg-white p-4"><input type="checkbox" checked={semComposicao} onChange={(evento) => { definirSemComposicao(evento.target.checked); if (evento.target.checked) definirComposicao([]); else if (!composicao.length) definirComposicao([{ id: null, resourceId: '', quantidade: '' }]) }} className="mt-0.5 size-4 accent-brand-700" /><span><strong className="block text-sm text-slate-800">Produto de repasse — não utiliza matéria-prima</strong><small className="mt-1 block text-xs text-slate-500">Use para produtos adquiridos prontos, sem fabricação interna.</small></span></label>{!semComposicao && <div className="mt-4 grid gap-3">{composicao.map((item, indice) => <div key={item.id || `novo-${indice}`} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-[1fr_150px_44px]"><select required value={item.resourceId} onChange={(evento) => definirComposicao(composicao.map((atual, posicao) => posicao === indice ? { ...atual, resourceId: evento.target.value } : atual))} className={classeCampo}><option value="">Matéria-prima</option>{materias.map((materia) => <option key={materia.value} value={materia.value}>{materia.label}</option>)}</select><input required type="number" min="0.001" step="0.001" value={item.quantidade} onChange={(evento) => definirComposicao(composicao.map((atual, posicao) => posicao === indice ? { ...atual, quantidade: evento.target.value } : atual))} placeholder="Quantidade" className={classeCampo} /><button type="button" onClick={() => definirComposicao(composicao.filter((_, posicao) => posicao !== indice))} className="mt-2 grid size-11 place-items-center rounded-xl text-red-600 hover:bg-red-50"><Icone nome="trash" tamanho={18} /></button></div>)}</div>}</section>}
        {erro && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{erro}</p>}
        <footer className="mt-7 flex justify-end gap-3"><button type="button" onClick={aoFechar} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold">Cancelar</button><button disabled={salvando} className="rounded-xl bg-brand-700 px-5 py-3 text-sm font-semibold text-white">{salvando ? 'Salvando...' : 'Salvar alterações'}</button></footer>
      </form>
    </section>
  </div>
}

export default function ListaRecursos({ chaveModulo, configuracao, notificar, aoNavegar }) {
  const [resultado, definirResultado] = useState({ itens: [], pagina: 1, totalPaginas: 1, totalItens: 0 })
  const [pesquisa, definirPesquisa] = useState('')
  const [carregando, definirCarregando] = useState(true)
  const [erro, definirErro] = useState('')
  const [editando, definirEditando] = useState(null)
  const [confirmacao, definirConfirmacao] = useState(null)
  const [saldoFechamento, definirSaldoFechamento] = useState('')
  const [caixasBaixa, definirCaixasBaixa] = useState([])
  const [caixaBaixaId, definirCaixaBaixaId] = useState('')
  const [carregandoCaixas, definirCarregandoCaixas] = useState(false)
  const carregar = useCallback(async (pagina = 1) => {
    definirCarregando(true); definirErro('')
    try {
      const dados = await listarPaginado(configuracao.endpoint, pagina, 20)
      if (configuracao.listRelation) {
        try {
          const relacao = configuracao.listRelation
          const [relacoes, destinos] = await Promise.all([
            listarTodos(relacao.endpoint),
            listarTodos(relacao.targetEndpoint),
          ])
          const nomes = new Map(destinos.map((item) => [item.id, item.descricao || item.nome || `#${item.id}`]))
          dados.itens = (dados.itens || []).map((registro) => {
            const itens = relacoes.filter((item) => item[relacao.ownerKey] === registro.id)
            return {
              ...registro,
              [relacao.summaryField]: itens.map((item) => `${nomes.get(item[relacao.targetKey]) || `#${item[relacao.targetKey]}`}${relacao.includeQuantity ? ` (${item.quantidade} un.)` : ''}`).join(', ') || '—',
              [relacao.quantityField]: itens.reduce((total, item) => total + Number(item.quantidade || 0), 0),
            }
          })
        } catch {
          // A listagem principal continua disponível mesmo se o detalhamento falhar.
        }
      }
      definirResultado(dados)
    } catch (motivo) { definirErro(motivo.message) } finally { definirCarregando(false) }
  }, [configuracao])
  // A listagem vem da API e deve ser recarregada ao trocar de módulo.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { carregar() }, [carregar])
  const linhas = useMemo(() => { const texto = pesquisa.toLowerCase().trim(); return texto ? (resultado.itens || []).filter((item) => configuracao.searchKeys.some((chave) => String(item[chave] ?? '').toLowerCase().includes(texto))) : resultado.itens || [] }, [configuracao.searchKeys, pesquisa, resultado.itens])
  async function abrirConfirmacao(registro, acao) {
    definirConfirmacao({ registro, acao })
    if (chaveModulo === 'caixa') definirSaldoFechamento(String(registro.saldoFinal ?? registro.saldoInicial ?? 0))
    if (!acao?.requiresCashbox) return
    definirCarregandoCaixas(true); definirCaixasBaixa([]); definirCaixaBaixaId('')
    try {
      const caixas = (await listarTodos('/caixa')).filter((caixa) => Number(caixa.situacao) === 0)
      definirCaixasBaixa(caixas)
      if (caixas.length) definirCaixaBaixaId(String(caixas[0].id))
    } catch (motivo) {
      notificar(motivo.message, 'error'); definirConfirmacao(null)
    } finally { definirCarregandoCaixas(false) }
  }
  async function executar() {
    if (confirmacao.acao?.requiresCashbox && !caixaBaixaId) { notificar('Abra ou selecione um caixa para registrar a baixa.', 'error'); return }
    try {
      if (confirmacao.acao) {
        const corpo = chaveModulo === 'caixa'
          ? { saldoFinal: Number(saldoFechamento) }
          : confirmacao.acao.requiresCashbox
            ? { caixaId: Number(caixaBaixaId) }
            : confirmacao.acao.body?.(confirmacao.registro)
        await requisicoes.post(confirmacao.acao.path(confirmacao.registro), corpo)
      } else await requisicoes.delete(`${configuracao.endpoint}/${confirmacao.registro.id}`)
      notificar(confirmacao.acao?.success || `${configuracao.singular} excluído com sucesso.`); definirConfirmacao(null); carregar(resultado.pagina)
    } catch (motivo) { notificar(motivo.message, 'error'); definirConfirmacao(null) }
  }
  return <>
    <header className="mb-7 flex flex-wrap items-end justify-between gap-5"><div><span className="text-xs font-bold uppercase tracking-[.18em] text-brand-500">{configuracao.singular}</span><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">{configuracao.title}</h1><p className="mt-2 text-sm text-slate-500">{resultado.totalItens} registro(s) encontrado(s)</p></div><button onClick={() => aoNavegar(`${chaveModulo}/novo`)} className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-700/20 hover:bg-brand-800"><Icone nome="plus" tamanho={19} />Cadastrar {configuracao.singular}</button></header>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap gap-3 border-b border-slate-200 p-4 md:p-5"><label className="relative min-w-64 flex-1"><Icone nome="search" tamanho={18} classe="absolute top-3 left-3 text-slate-400" /><input value={pesquisa} onChange={(evento) => definirPesquisa(evento.target.value)} placeholder={`Pesquisar ${configuracao.singular.toLowerCase()}...`} className="w-full rounded-xl border border-slate-200 py-2.5 pr-4 pl-10 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-100" /></label><button onClick={() => carregar(resultado.pagina)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50">Atualizar</button></div>
      {erro ? <div className="grid min-h-72 place-items-center p-8 text-center"><div><strong className="text-red-700">Não foi possível carregar os dados</strong><p className="mt-2 text-sm text-slate-500">{erro}</p></div></div> : <div className="overflow-x-auto"><table className="w-full min-w-200 border-collapse text-left"><thead><tr className="bg-slate-50">{configuracao.columns.map((coluna) => <th key={coluna.key} className="border-b border-slate-200 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500">{coluna.label}</th>)}<th className="border-b border-slate-200 px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-slate-500">Ações</th></tr></thead><tbody>{carregando ? <tr><td colSpan={configuracao.columns.length + 1} className="p-14 text-center text-sm text-slate-500">Carregando...</td></tr> : linhas.length === 0 ? <tr><td colSpan={configuracao.columns.length + 1} className="p-14 text-center text-sm text-slate-500">Nenhum registro encontrado.</td></tr> : linhas.map((registro) => <tr key={registro.id} className="border-b border-slate-100 hover:bg-brand-50/30">{configuracao.columns.map((coluna) => <td key={coluna.key} className="px-5 py-4 text-sm text-slate-700">{formatar(registro[coluna.key], coluna)}</td>)}<td className="px-5 py-4"><div className="flex justify-end gap-1">{(configuracao.actions || []).filter((acao) => !acao.visible || acao.visible(registro)).map((acao) => <button key={acao.label} title={acao.label} onClick={() => abrirConfirmacao(registro, acao)} className="grid size-9 place-items-center rounded-lg text-brand-700 hover:bg-brand-50"><Icone nome={acao.icon || 'save'} tamanho={17} /></button>)}{configuracao.canEdit !== false && <button title="Editar" onClick={() => definirEditando(registro)} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Icone nome="edit" tamanho={17} /></button>}{configuracao.canDelete !== false && <button title="Excluir" onClick={() => definirConfirmacao({ registro })} className="grid size-9 place-items-center rounded-lg text-red-500 hover:bg-red-50"><Icone nome="trash" tamanho={17} /></button>}</div></td></tr>)}</tbody></table></div>}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-4 text-sm text-slate-500"><span>Página {resultado.pagina} de {Math.max(resultado.totalPaginas, 1)}</span><div className="flex gap-2"><button disabled={resultado.pagina <= 1} onClick={() => carregar(resultado.pagina - 1)} className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40">Anterior</button><button disabled={resultado.pagina >= resultado.totalPaginas} onClick={() => carregar(resultado.pagina + 1)} className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40">Próxima</button></div></footer>
    </section>
    {editando && <DialogoEdicao configuracao={configuracao} registro={editando} aoFechar={() => definirEditando(null)} aoSalvar={() => { definirEditando(null); notificar(`${configuracao.singular} atualizado com sucesso.`); carregar(resultado.pagina) }} />}
    {confirmacao && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm"><section className="w-full max-w-md rounded-2xl bg-white p-7 text-center shadow-2xl"><div className="mx-auto grid size-14 place-items-center rounded-full bg-red-50 text-red-600"><Icone nome={confirmacao.acao ? 'save' : 'trash'} /></div><h2 className="mt-5 text-xl font-bold">Confirmar operação</h2><p className="mt-2 text-sm leading-relaxed text-slate-500">{confirmacao.acao?.confirm || `Deseja excluir este ${configuracao.singular.toLowerCase()}?`}</p>{chaveModulo === 'caixa' && confirmacao.acao && <label className="mt-5 block text-left"><span className="text-sm font-semibold text-slate-700">Saldo final *</span><input type="number" min="0" step="0.01" value={saldoFechamento} onChange={(evento) => definirSaldoFechamento(evento.target.value)} className={classeCampo} /></label>}{confirmacao.acao?.requiresCashbox && <label className="mt-5 block text-left"><span className="text-sm font-semibold text-slate-700">Caixa da movimentação *</span><select disabled={carregandoCaixas || !caixasBaixa.length} required value={caixaBaixaId} onChange={(evento) => definirCaixaBaixaId(evento.target.value)} className={classeCampo}><option value="">{carregandoCaixas ? 'Carregando caixas...' : caixasBaixa.length ? 'Selecione' : 'Nenhum caixa aberto'}</option>{caixasBaixa.map((caixa) => <option key={caixa.id} value={caixa.id}>{caixa.descricao || `Caixa #${caixa.id}`} — saldo {moeda.format(Number(caixa.saldoFinal || 0))}</option>)}</select>{!carregandoCaixas && !caixasBaixa.length && <small className="mt-2 block text-xs text-red-600">Abra um caixa antes de realizar a baixa.</small>}</label>}<div className="mt-6 flex justify-center gap-3"><button onClick={() => definirConfirmacao(null)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold">Cancelar</button><button disabled={carregandoCaixas || (confirmacao.acao?.requiresCashbox && !caixaBaixaId)} onClick={executar} className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Confirmar</button></div></section></div>}
  </>
}
