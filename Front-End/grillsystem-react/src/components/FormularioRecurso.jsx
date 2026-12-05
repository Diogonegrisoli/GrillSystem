import { useEffect, useMemo, useState } from 'react'
import { listarPaginado, requisicoes } from '../services/clienteApi'
import Icone from './Icone'
import { aplicarMascara, campoComMascara, normalizarCampo, somenteDigitos } from '../utils/formatos'

const dataLocal = (data = new Date()) => new Date(data.getTime() - data.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const hoje = () => dataLocal()
const amanha = () => dataLocal(new Date(Date.now() + 86400000))
const dataHoraLocal = () => {
  const data = new Date()
  return new Date(data.getTime() - data.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
const camposEnderecoBase = [
  { name: 'cep', label: 'CEP' },
  { name: 'logradouro', label: 'Logradouro' },
  { name: 'numero', label: 'Número' },
  { name: 'bairro', label: 'Bairro' },
  { name: 'cidade', label: 'Cidade' },
  { name: 'estado', label: 'Estado (UF)', maxLength: 2 },
]

const classeCampo = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400'
const classeRotulo = 'text-sm font-semibold text-slate-700'

function valorInicial(campo, usuario) {
  if (campo.name === 'dataPedido' || campo.name === 'dataInicio' || campo.name === 'data') return hoje()
  if (campo.name === 'dataEmissao') return dataHoraLocal()
  if (campo.name === 'dataEntrega') return amanha()
  if (campo.name === 'funcionarioId' && usuario?.funcionarioId) return String(usuario.funcionarioId)
  if (campo.name === 'tipo' && campo.default === undefined) return ''
  return campo.default ?? (campo.type === 'checkbox' ? false : '')
}

function paraConteudo(formulario, campos) {
  const conteudo = {}
  for (const campo of campos) {
    if (campo.presentationOnly) continue
    let valor = normalizarCampo(campo.name, formulario[campo.name])
    if (campo.type === 'email' && !campo.required && valor === '') { conteudo[campo.name] = null; continue }
    if (campo.nullable && valor === '') { conteudo[campo.name] = null; continue }
    if (campo.type === 'number' || campo.type === 'lookup') valor = valor === '' ? 0 : Number(valor)
    if (campo.type === 'select' && campo.options?.some((opcao) => typeof opcao.value === 'number')) valor = valor === '' ? null : Number(valor)
    if (campo.type === 'datetime-local' && valor) valor = new Date(valor).toISOString()
    conteudo[campo.name] = valor
  }
  return conteudo
}

function Campo({ campo, valor, opcoes, formulario, aoAlterar }) {
  const desabilitado = campo.disabledWhen?.(formulario) || false
  if (campo.hidden) return null
  const propriedadesComuns = { id: `create-${campo.name}`, value: valor ?? '', disabled: desabilitado, required: campo.required && !desabilitado, onChange: (evento) => aoAlterar(campoComMascara(campo.name) ? aplicarMascara(campo.name, evento.target.value) : evento.target.value) }
  return (
    <label className={campo.wide || campo.type === 'textarea' ? 'md:col-span-2' : ''}>
      <span className={classeRotulo}>{campo.label}{campo.required && !desabilitado ? ' *' : ''}</span>
      {campo.type === 'textarea' ? <textarea {...propriedadesComuns} rows="4" className={classeCampo} /> :
        campo.type === 'select' || campo.type === 'lookup' || campo.type === 'remoteSelect' ? (
          <select {...propriedadesComuns} className={classeCampo}>
            <option value="">Selecione</option>
            {(campo.type === 'lookup' || campo.type === 'remoteSelect' ? opcoes || [] : campo.options || []).map((opcao) => <option key={opcao.value} value={opcao.value}>{opcao.label}</option>)}
          </select>
        ) : <input {...propriedadesComuns} type={campo.type || 'text'} min={campo.min} max={campo.max} step={campo.step} maxLength={campo.maxLength} className={classeCampo} />}
      {desabilitado && <small className="mt-1 block text-xs text-slate-400">Campo indisponível para o tipo selecionado.</small>}
    </label>
  )
}

function Repetidor({ tipo, itens, definirItens, consultas, semComposicao, definirSemComposicao }) {
  const ehVenda = tipo === 'vendas'
  const ehComposicao = tipo === 'composicoes'
  const ehProducao = tipo === 'producao'
  const origem = ehVenda || ehProducao ? consultas.produtos : consultas.materias
  const adicionar = () => definirItens([...itens, { id: crypto.randomUUID(), resourceId: '', quantidade: '', custoUnitario: '' }])
  const atualizar = (id, chave, valor) => definirItens(itens.map((item) => item.id === id ? { ...item, [chave]: valor } : item))
  const total = itens.reduce((soma, item) => {
    const selecionado = origem?.find((opcao) => String(opcao.value) === String(item.resourceId))
    const valorUnitario = ehVenda ? Number(selecionado?.record?.preco || 0) : Number(item.custoUnitario || 0)
    return soma + Number(item.quantidade || 0) * valorUnitario
  }, 0)
  function alternarComposicao(evento) {
    const semMateriaPrima = evento.target.checked
    definirSemComposicao(semMateriaPrima)
    if (semMateriaPrima) definirItens([])
    else if (!itens.length) adicionar()
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-bold text-slate-900">{ehVenda ? 'Produtos da venda' : ehProducao ? 'Produtos a produzir' : ehComposicao ? 'Matérias-primas da composição' : 'Itens da compra'}</h2><p className="mt-1 text-sm text-slate-500">Inclua quantos itens forem necessários.</p></div>
        {!semComposicao && <button type="button" onClick={adicionar} className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50"><Icone nome="plus" tamanho={18} />Adicionar item</button>}
      </div>
      {ehComposicao && <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-brand-200 bg-white p-4"><input type="checkbox" checked={semComposicao} onChange={alternarComposicao} className="mt-0.5 size-4 accent-brand-700" /><span><strong className="block text-sm text-slate-800">Produto de repasse — não utiliza matéria-prima</strong><small className="mt-1 block text-xs text-slate-500">Selecione esta opção quando o produto for adquirido pronto e não precisar de composição para fabricação.</small></span></label>}
      {!semComposicao && <div className="mt-5 grid gap-3">
        {itens.map((item, indice) => <div key={item.id} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_150px_150px_44px]">
          <label><span className={classeRotulo}>{ehVenda || ehProducao ? 'Produto' : 'Matéria-prima'} *</span><select required value={item.resourceId} onChange={(evento) => atualizar(item.id, 'resourceId', evento.target.value)} className={classeCampo}><option value="">Selecione</option>{(origem || []).map((opcao) => <option key={opcao.value} value={opcao.value}>{opcao.label}</option>)}</select></label>
          <label><span className={classeRotulo}>Quantidade *</span><input required min={ehVenda ? 1 : '0.001'} step={ehVenda ? 1 : '0.001'} type="number" value={item.quantidade} onChange={(evento) => atualizar(item.id, 'quantidade', evento.target.value)} className={classeCampo} /></label>
          {!ehComposicao && !ehProducao && <label><span className={classeRotulo}>{ehVenda ? 'Preço unitário' : 'Custo unitário *'}</span><input required={!ehVenda} disabled={ehVenda} min="0.01" step="0.01" type="number" value={ehVenda ? origem?.find((opcao) => String(opcao.value) === String(item.resourceId))?.record?.preco ?? '' : item.custoUnitario} onChange={(evento) => atualizar(item.id, 'custoUnitario', evento.target.value)} className={classeCampo} /></label>}
          <button type="button" onClick={() => definirItens(itens.filter((itemAtual) => itemAtual.id !== item.id))} className="mt-7 grid size-11 place-items-center rounded-xl text-red-500 hover:bg-red-50" aria-label={`Remover item ${indice + 1}`}><Icone nome="trash" tamanho={19} /></button>
        </div>)}
      </div>}
      {!ehComposicao && !ehProducao && <div className="mt-5 flex justify-end text-right"><div><small className="text-xs font-semibold uppercase tracking-wider text-slate-400">Valor total estimado</small><strong className="mt-1 block text-2xl text-brand-800">{total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong></div></div>}
    </section>
  )
}

export default function FormularioRecurso({ chaveModulo, configuracao, usuario, aoNavegar, notificar }) {
  const campos = useMemo(() => configuracao.fields.filter((campo) => !campo.createOnlyHidden), [configuracao.fields])
  const camposEndereco = useMemo(() => camposEnderecoBase.map((campo) => ({ ...campo, required: configuracao.addressRequired !== false })), [configuracao.addressRequired])
  const [formulario, definirFormulario] = useState(() => Object.fromEntries(campos.map((campo) => [campo.name, valorInicial(campo, usuario)])))
  const [endereco, definirEndereco] = useState(Object.fromEntries(camposEndereco.map((campo) => [campo.name, ''])))
  const [itens, definirItens] = useState(() => configuracao.repeater ? [{ id: crypto.randomUUID(), resourceId: '', quantidade: '', custoUnitario: '' }] : [])
  const [consultas, definirConsultas] = useState({})
  const [salvando, definirSalvando] = useState(false)
  const [erro, definirErro] = useState('')
  const [buscandoCep, definirBuscandoCep] = useState(false)
  const [semComposicao, definirSemComposicao] = useState(false)
  const [avisoEstoque, definirAvisoEstoque] = useState(null)

  useEffect(() => {
    let ativo = true
    const fontes = campos.filter((campo) => campo.type === 'lookup' || campo.type === 'remoteSelect').map((campo) => ({ key: campo.name, endpoint: campo.endpoint, label: campo.optionLabel, value: campo.optionValue, remoto: campo.type === 'remoteSelect' }))
    if (configuracao.repeater === 'vendas' || configuracao.repeater === 'producao') fontes.push({ key: 'produtos', endpoint: '/produto', label: 'descricao' })
    if (configuracao.repeater === 'compras' || configuracao.repeater === 'composicoes') fontes.push({ key: 'materias', endpoint: '/materia-prima', label: 'descricao' })
    Promise.all(fontes.map(async (fonte) => {
      const resultado = fonte.remoto ? await requisicoes.get(fonte.endpoint) : await listarPaginado(fonte.endpoint, 1, 100)
      return [fonte.key, (fonte.remoto ? resultado : resultado.itens || []).map((registro) => ({ value: registro[fonte.value] ?? registro.id, label: String(registro[fonte.label] ?? registro.id), record: registro }))]
    })).then((pares) => { if (ativo) definirConsultas(Object.fromEntries(pares)) }).catch((motivo) => { if (ativo) definirErro(motivo.message) })
    return () => { ativo = false }
  }, [configuracao.repeater, campos])

  useEffect(() => {
    if (chaveModulo !== 'caixa') return
    listarPaginado('/caixa', 1, 1).then((resultado) => {
      const anterior = resultado.itens?.[0]
      if (anterior) definirFormulario((atual) => ({ ...atual, saldoInicial: String(anterior.saldoFinal ?? 0) }))
    }).catch(() => {})
  }, [chaveModulo])

  useEffect(() => {
    const cep = somenteDigitos(endereco.cep)
    if (cep.length !== 8) return
    const temporizador = window.setTimeout(async () => {
      definirBuscandoCep(true)
      try {
        const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
        if (!resposta.ok) throw new Error('Não foi possível consultar o CEP.')
        const dados = await resposta.json()
        if (dados.erro) throw new Error('CEP não encontrado.')
        definirEndereco((atual) => ({ ...atual, logradouro: dados.logradouro || '', bairro: dados.bairro || '', cidade: dados.localidade || '', estado: dados.uf || '' }))
      } catch (motivo) { definirErro(motivo.message) } finally { definirBuscandoCep(false) }
    }, 350)
    return () => window.clearTimeout(temporizador)
  }, [endereco.cep])

  useEffect(() => {
    if (chaveModulo !== 'enderecos') return
    const cep = somenteDigitos(formulario.cep)
    if (cep.length !== 8) return
    const temporizador = window.setTimeout(async () => {
      definirBuscandoCep(true)
      try {
        const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
        const dados = await resposta.json()
        if (!resposta.ok || dados.erro) throw new Error('CEP não encontrado.')
        definirFormulario((atual) => ({ ...atual, logradouro: dados.logradouro || '', bairro: dados.bairro || '', cidade: dados.localidade || '', estado: dados.uf || '' }))
      } catch (motivo) { definirErro(motivo.message) } finally { definirBuscandoCep(false) }
    }, 350)
    return () => window.clearTimeout(temporizador)
  }, [chaveModulo, formulario.cep])

  async function salvarEndereco(idTitular) {
    if (configuracao.addressOwner === undefined || !Object.values(endereco).some((valor) => String(valor).trim())) return
    const criado = await requisicoes.post('/endereco', { ...endereco, cep: endereco.cep.replace(/\D/g, ''), estado: endereco.estado.toUpperCase() })
    await requisicoes.post(`/endereco/${criado.id}/vinculos`, { tipoTitular: configuracao.addressOwner, titularId: idTitular })
  }

  async function gerarOrdensReposicao() {
    if (!avisoEstoque?.itens?.length) return
    definirSalvando(true); definirErro('')
    try {
      for (const { item, falta } of avisoEstoque.itens) {
        const ordem = await requisicoes.post('/ordem-producao', { quantidade: falta, dataInicio: hoje(), tipo: 0 })
        await requisicoes.post('/produto-ordem-producao', { ordemProducaoId: ordem.id, produtoId: Number(item.resourceId), quantidade: falta })
      }
      definirAvisoEstoque(null)
      notificar('Ordem(ns) de produção gerada(s) para a quantidade faltante. Finalize a produção antes de registrar a venda.')
    } catch (motivo) {
      definirAvisoEstoque(null)
      definirErro(motivo.message)
    } finally { definirSalvando(false) }
  }

  async function enviar(evento) {
    evento.preventDefault(); definirSalvando(true); definirErro('')
    try {
      const conteudo = paraConteudo(formulario, campos)
      if (chaveModulo === 'producao') conteudo.quantidade = itens.reduce((total, item) => total + Number(item.quantidade || 0), 0)
      if (chaveModulo === 'clientes') {
        if (Number(conteudo.tipo) === 0) { conteudo.razaoSocial = null; conteudo.nomeFantasia = null }
        else { conteudo.nome = conteudo.razaoSocial || conteudo.nome; conteudo.dataNascimento = null }
      }
      if (configuracao.repeater && itens.length === 0 && !(configuracao.repeater === 'composicoes' && semComposicao)) throw new Error('Inclua ao menos um item antes de salvar.')
      if (chaveModulo === 'compras') {
        conteudo.itens = itens.map((item) => ({
          materiaPrimaId: Number(item.resourceId),
          quantidade: Number(item.quantidade),
          custoUnitario: Number(item.custoUnitario),
        }))
      }
      if (chaveModulo === 'vendas') {
        conteudo.itens = itens.map((item) => ({
          produtoId: Number(item.resourceId),
          quantidade: Number(item.quantidade),
        }))
      }
      if (chaveModulo === 'vendas') {
        const insuficientes = itens.map((item) => {
          const produto = consultas.produtos?.find((opcao) => String(opcao.value) === String(item.resourceId))
          const falta = Math.max(0, Number(item.quantidade || 0) - Number(produto?.record?.quantidade || 0))
          return { item, produto, falta }
        }).filter((item) => item.falta > 0)
        if (insuficientes.length) {
          definirAvisoEstoque({ itens: insuficientes })
          return
        }
      }
      const criado = await requisicoes.post(configuracao.endpoint, conteudo)
      if (chaveModulo === 'compras' && Number(criado?.valorTotal || 0) <= 0) {
        for (const item of itens) {
          await requisicoes.post('/pedido-compra-materia-prima', {
            pedidoCompraId: criado.id,
            materiaPrimaId: Number(item.resourceId),
            quantidade: Number(item.quantidade),
            custoUnitario: Number(item.custoUnitario),
          })
        }
        const compraAtualizada = await requisicoes.get(`/pedido-compra/${criado.id}`)
        if (Number(compraAtualizada?.valorTotal || 0) <= 0) {
          throw new Error('A API não gravou o valor total da compra. Reinicie o backend e tente novamente.')
        }
      }
      if (criado) await salvarEndereco(criado.id)
      if (chaveModulo === 'produtos' && !semComposicao) {
        await Promise.all(itens.map((item) => requisicoes.post('/produto-materia-prima', { produtoId: criado.id, materiaPrimaId: Number(item.resourceId), quantidadeNecessaria: Number(item.quantidade) })))
      }
      if (chaveModulo === 'producao') await Promise.all(itens.map((item) => requisicoes.post('/produto-ordem-producao', { ordemProducaoId: criado.id, produtoId: Number(item.resourceId), quantidade: Number(item.quantidade) })))
      notificar(`${configuracao.singular} cadastrado com sucesso.`)
      aoNavegar(chaveModulo)
    } catch (motivo) { definirErro(motivo.message) } finally { definirSalvando(false) }
  }

  const pagamento = Number(formulario.formaPagamento ?? formulario.tipoPagamento)
  const mostrarParcelas = chaveModulo === 'vendas' ? [2, 4].includes(pagamento) : chaveModulo === 'compras' || chaveModulo === 'pagar' ? pagamento === 1 : true

  async function alterarCampo(campo, valor) {
    definirFormulario((atual) => ({ ...atual, [campo.name]: valor }))
    if (chaveModulo === 'estoque' && campo.name === 'materiaPrimaId' && valor) {
      try {
        const custo = await requisicoes.get(`/movimentacao-estoque/custo-materia-prima/${valor}`)
        definirFormulario((atual) => ({ ...atual, custoUnitario: custo.custoUnitario }))
      } catch { definirFormulario((atual) => ({ ...atual, custoUnitario: '' })) }
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      {avisoEstoque && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="titulo-estoque-insuficiente">
        <section className="w-full max-w-lg rounded-2xl bg-white p-7 shadow-2xl">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-amber-50 text-amber-600"><Icone nome="stock" /></div>
          <h2 id="titulo-estoque-insuficiente" className="mt-5 text-center text-xl font-bold text-slate-900">Estoque insuficiente</h2>
          <p className="mt-2 text-center text-sm leading-relaxed text-slate-500">A venda não pode ser realizada porque a quantidade solicitada não está disponível.</p>
          <ul className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50 px-4">
            {avisoEstoque.itens.map(({ item, produto, falta }) => <li key={item.id} className="flex items-center justify-between gap-4 py-3 text-sm"><span className="font-semibold text-slate-700">{produto?.label || 'Produto'}</span><span className="text-right text-red-600">Disponível: {Number(produto?.record?.quantidade || 0)}<strong className="block">Faltam {falta} un.</strong></span></li>)}
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-slate-500">Você pode gerar ordens de produção para as quantidades faltantes. A venda poderá ser concluída após a reposição.</p>
          <div className="mt-6 flex flex-col-reverse justify-end gap-3 sm:flex-row"><button type="button" disabled={salvando} onClick={() => definirAvisoEstoque(null)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 disabled:opacity-50">Fechar</button><button type="button" disabled={salvando} onClick={gerarOrdensReposicao} className="rounded-xl bg-brand-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{salvando ? 'Gerando...' : 'Gerar ordem de produção'}</button></div>
        </section>
      </div>}
      <button onClick={() => aoNavegar(chaveModulo)} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-900"><Icone nome="chevron" classe="rotate-90" tamanho={18} />Voltar para a listagem</button>
      <header className="mb-7"><span className="text-xs font-bold uppercase tracking-[.18em] text-brand-500">Novo cadastro</span><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Cadastrar {configuracao.singular}</h1><p className="mt-2 text-sm text-slate-500">Preencha os dados abaixo. Campos com asterisco são obrigatórios.</p></header>
      <form onSubmit={enviar} className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <h2 className="mb-5 text-lg font-bold text-slate-900">Dados principais</h2>
          <div className="grid gap-5 md:grid-cols-2">{campos.map((campo) => {
            if (campo.name === 'parcelas' && !mostrarParcelas) return null
            return <Campo key={campo.name} campo={campo} valor={formulario[campo.name]} formulario={formulario} opcoes={consultas[campo.name]} aoAlterar={(valor) => alterarCampo(campo, valor)} />
          })}</div>
        </section>
        {configuracao.addressOwner !== undefined && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7"><div className="mb-5"><h2 className="text-lg font-bold text-slate-900">Endereço</h2><p className="mt-1 text-sm text-slate-500">{configuracao.addressRequired === false ? 'Opcional. Ao informar o CEP, o endereço será preenchido automaticamente.' : 'Ao informar o CEP, o endereço será preenchido automaticamente.'}{buscandoCep ? ' Consultando CEP...' : ''}</p></div><div className="grid gap-5 md:grid-cols-2">{camposEndereco.map((campo) => <Campo key={campo.name} campo={campo} valor={endereco[campo.name]} formulario={endereco} aoAlterar={(valor) => definirEndereco({ ...endereco, [campo.name]: valor })} />)}</div></section>}
        {configuracao.repeater && <Repetidor tipo={configuracao.repeater} itens={itens} definirItens={definirItens} consultas={consultas} semComposicao={semComposicao} definirSemComposicao={definirSemComposicao} />}
        {erro && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}
        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row"><button type="button" onClick={() => aoNavegar(chaveModulo)} className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancelar</button><button disabled={salvando} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-700/20 hover:bg-brand-800 disabled:opacity-60"><Icone nome="save" tamanho={18} />{salvando ? 'Salvando...' : 'Salvar cadastro'}</button></div>
      </form>
    </div>
  )
}
