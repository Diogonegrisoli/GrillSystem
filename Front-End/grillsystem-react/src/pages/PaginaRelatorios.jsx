import { useState } from 'react'
import Icone from '../components/Icone'
import { listarTodos } from '../services/clienteApi'

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 })
const dataSaoPaulo = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
const tipos = {
  estoque: { titulo: 'Produção e consumo de estoque', descricao: 'Produtos fabricados, tipo de produção e matérias-primas consumidas.', icone: 'stock' },
  vendas: { titulo: 'Desempenho de vendas', descricao: 'Produtos mais vendidos, preços e faturamento no período.', icone: 'sale' },
  compras: { titulo: 'Compras de matérias-primas', descricao: 'Quantidades adquiridas e valores gastos por matéria-prima.', icone: 'cart' },
  caixa: { titulo: 'Fluxo diário de caixa', descricao: 'Entradas, saídas e resultado diário por caixa.', icone: 'cash' },
}

function dataLocalIso(valor) {
  const texto = String(valor || '')
  if (!texto.includes('T')) return texto.slice(0, 10)
  const data = new Date(texto)
  if (Number.isNaN(data.getTime())) return texto.slice(0, 10)
  const partes = Object.fromEntries(dataSaoPaulo.formatToParts(data).filter((item) => item.type !== 'literal').map((item) => [item.type, item.value]))
  return `${partes.year}-${partes.month}-${partes.day}`
}

function noPeriodo(data, inicio, fim) {
  const dia = dataLocalIso(data)
  return Boolean(dia) && (!inicio || dia >= inicio) && (!fim || dia <= fim)
}

function formatar(valor, formato) {
  if (valor === null || valor === undefined || valor === '') return '—'
  if (formato === 'currency') return moeda.format(Number(valor))
  if (formato === 'number') return numero.format(Number(valor))
  if (formato === 'date') return new Date(`${String(valor).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR')
  return String(valor)
}

function adicionar(mapa, chave, base, quantidade, valor = 0) {
  const atual = mapa.get(chave) || { ...base, quantidade: 0, valor: 0 }
  atual.quantidade += Number(quantidade || 0)
  atual.valor += Number(valor || 0)
  mapa.set(chave, atual)
}

async function relatorioEstoque(filtros) {
  const [produtos, materias, ordens, vinculos, movimentos, itensCompra, composicoes] = await Promise.all([
    listarTodos('/produto'), listarTodos('/materia-prima'), listarTodos('/ordem-producao'),
    listarTodos('/produto-ordem-producao'), listarTodos('/movimentacao-estoque'), listarTodos('/pedido-compra-materia-prima'), listarTodos('/produto-materia-prima'),
  ])
  const produtosMapa = new Map(produtos.map((item) => [item.id, item.descricao]))
  const materiasMapa = new Map(materias.map((item) => [item.id, item.descricao]))
  const produtoFiltro = Number(filtros.produtoId || 0)
  const ordensValidas = ordens.filter((ordem) => Number(ordem.status) === 2 && noPeriodo(ordem.dataFim || ordem.dataInicio, filtros.inicio, filtros.fim))
    .filter((ordem) => !produtoFiltro || vinculos.some((item) => item.ordemProducaoId === ordem.id && item.produtoId === produtoFiltro))
  const ordensMapa = new Map(ordensValidas.map((ordem) => [ordem.id, ordem]))
  const producao = new Map(); const porTipo = new Map()
  vinculos.filter((item) => ordensMapa.has(item.ordemProducaoId) && (!produtoFiltro || item.produtoId === produtoFiltro)).forEach((item) => {
    const ordem = ordensMapa.get(item.ordemProducaoId)
    const quantidade = Number(item.quantidade || ordem.quantidade || 0)
    adicionar(producao, item.produtoId, { produto: produtosMapa.get(item.produtoId) || `Produto #${item.produtoId}` }, quantidade)
    adicionar(porTipo, ordem.tipo, { tipo: Number(ordem.tipo) === 0 ? 'Puxada' : 'Empurrada' }, quantidade)
  })
  const custosMedios = new Map()
  itensCompra.forEach((item) => {
    const atual = custosMedios.get(item.materiaPrimaId) || { quantidade: 0, valor: 0 }
    atual.quantidade += Number(item.quantidade || 0)
    atual.valor += Number(item.quantidade || 0) * Number(item.custoUnitario || 0)
    custosMedios.set(item.materiaPrimaId, atual)
  })
  const consumo = new Map()
  if (produtoFiltro) {
    vinculos.filter((item) => ordensMapa.has(item.ordemProducaoId) && item.produtoId === produtoFiltro).forEach((vinculo) => {
      const quantidadeProduzida = Number(vinculo.quantidade || ordensMapa.get(vinculo.ordemProducaoId)?.quantidade || 0)
      composicoes.filter((item) => item.produtoId === produtoFiltro).forEach((item) => {
        const quantidade = Number(item.quantidadeNecessaria || 0) * quantidadeProduzida
        const media = custosMedios.get(item.materiaPrimaId); const custo = media?.quantidade ? media.valor / media.quantidade : 0
        adicionar(consumo, item.materiaPrimaId, { materiaPrima: materiasMapa.get(item.materiaPrimaId) || `Matéria-prima #${item.materiaPrimaId}`, custoUnitario: custo }, quantidade, quantidade * custo)
      })
    })
  } else {
    movimentos.filter((item) => Number(item.origem) === 2 && ordensMapa.has(item.ordemProducaoId)).forEach((item) => {
      const media = custosMedios.get(item.materiaPrimaId)
      const custo = Number(item.custoUnitario || 0) || (media?.quantidade ? media.valor / media.quantidade : 0)
      adicionar(consumo, item.materiaPrimaId, { materiaPrima: materiasMapa.get(item.materiaPrimaId) || `Matéria-prima #${item.materiaPrimaId}`, custoUnitario: custo }, item.quantidade, Number(item.quantidade || 0) * custo)
    })
  }
  const produtosLinhas = [...producao.values()].sort((a, b) => b.quantidade - a.quantidade)
  const tiposLinhas = [...porTipo.values()].sort((a, b) => b.quantidade - a.quantidade)
  const consumoLinhas = [...consumo.values()].sort((a, b) => b.valor - a.valor)
  return {
    resumos: [
      ['Total produzido', numero.format(produtosLinhas.reduce((s, x) => s + x.quantidade, 0))],
      ['Produto mais produzido', produtosLinhas[0]?.produto || 'Sem produção'],
      ['Tipo predominante', tiposLinhas[0]?.tipo || 'Sem produção'],
      ['Custo de matéria-prima', moeda.format(consumoLinhas.reduce((s, x) => s + x.valor, 0))],
    ],
    tabelas: [
      { titulo: 'Produtos mais produzidos', colunas: [['produto', 'Produto'], ['quantidade', 'Quantidade', 'number']], linhas: produtosLinhas },
      { titulo: 'Produção por tipo', colunas: [['tipo', 'Tipo da ordem'], ['quantidade', 'Quantidade', 'number']], linhas: tiposLinhas },
      { titulo: 'Matérias-primas consumidas', colunas: [['materiaPrima', 'Matéria-prima'], ['quantidade', 'Quantidade', 'number'], ['custoUnitario', 'Custo unitário', 'currency'], ['valor', 'Custo consumido', 'currency']], linhas: consumoLinhas },
    ],
  }
}

async function relatorioVendas(filtros) {
  const [pedidos, itens, produtos] = await Promise.all([listarTodos('/pedido-venda'), listarTodos('/produto-pedido-venda'), listarTodos('/produto')])
  const nomes = new Map(produtos.map((item) => [item.id, item.descricao]))
  const produtoFiltro = Number(filtros.produtoId || 0)
  const pedidosIds = new Set(pedidos.filter((item) => Number(item.status) !== 4 && noPeriodo(item.dataPedido, filtros.inicio, filtros.fim)).map((item) => item.id))
  const agrupado = new Map(); const pedidosComItem = new Set()
  itens.filter((item) => pedidosIds.has(item.pedidoVendaId) && (!produtoFiltro || item.produtoId === produtoFiltro)).forEach((item) => {
    const valor = Number(item.quantidade || 0) * Number(item.precoUnitario || 0)
    adicionar(agrupado, item.produtoId, { produto: nomes.get(item.produtoId) || `Produto #${item.produtoId}` }, item.quantidade, valor)
    pedidosComItem.add(item.pedidoVendaId)
  })
  const linhas = [...agrupado.values()].map((item) => ({ ...item, precoUnitario: item.quantidade ? item.valor / item.quantidade : 0 })).sort((a, b) => b.quantidade - a.quantidade)
  return { resumos: [['Pedidos', pedidosComItem.size], ['Itens vendidos', numero.format(linhas.reduce((s, x) => s + x.quantidade, 0))], ['Produto mais vendido', linhas[0]?.produto || 'Sem vendas'], ['Valor total vendido', moeda.format(linhas.reduce((s, x) => s + x.valor, 0))]], tabelas: [{ titulo: 'Vendas por produto', colunas: [['produto', 'Produto'], ['quantidade', 'Quantidade', 'number'], ['precoUnitario', 'Preço médio unitário', 'currency'], ['valor', 'Valor total', 'currency']], linhas }] }
}

async function relatorioCompras(filtros) {
  const [pedidos, itens, materias] = await Promise.all([listarTodos('/pedido-compra'), listarTodos('/pedido-compra-materia-prima'), listarTodos('/materia-prima')])
  const nomes = new Map(materias.map((item) => [item.id, item.descricao]))
  const materiaFiltro = Number(filtros.materiaPrimaId || 0)
  const pedidosIds = new Set(pedidos.filter((item) => noPeriodo(item.dataPedido, filtros.inicio, filtros.fim)).map((item) => item.id))
  const agrupado = new Map(); const pedidosComItem = new Set()
  itens.filter((item) => pedidosIds.has(item.pedidoCompraId) && (!materiaFiltro || item.materiaPrimaId === materiaFiltro)).forEach((item) => {
    const valor = Number(item.quantidade || 0) * Number(item.custoUnitario || 0)
    adicionar(agrupado, item.materiaPrimaId, { materiaPrima: nomes.get(item.materiaPrimaId) || `Matéria-prima #${item.materiaPrimaId}` }, item.quantidade, valor)
    pedidosComItem.add(item.pedidoCompraId)
  })
  const linhas = [...agrupado.values()].map((item) => ({ ...item, custoUnitario: item.quantidade ? item.valor / item.quantidade : 0 })).sort((a, b) => b.valor - a.valor)
  return { resumos: [['Pedidos de compra', pedidosComItem.size], ['Quantidade comprada', numero.format(linhas.reduce((s, x) => s + x.quantidade, 0))], ['Maior investimento', linhas[0]?.materiaPrima || 'Sem compras'], ['Total gasto', moeda.format(linhas.reduce((s, x) => s + x.valor, 0))]], tabelas: [{ titulo: 'Compras por matéria-prima', colunas: [['materiaPrima', 'Matéria-prima'], ['quantidade', 'Quantidade', 'number'], ['custoUnitario', 'Custo médio unitário', 'currency'], ['valor', 'Total gasto', 'currency']], linhas }] }
}

async function relatorioCaixa(filtros) {
  const caixas = await listarTodos('/caixa')
  const caixaFiltro = Number(filtros.caixaId || 0)
  const selecionados = caixas.filter((item) => !caixaFiltro || item.id === caixaFiltro)
  const lotes = await Promise.all(selecionados.map(async (caixa) => ({ caixa, movimentos: await listarTodos(`/caixa/${caixa.id}/movimentacoes`) })))
  const agrupado = new Map(); const detalhes = []
  lotes.forEach(({ caixa, movimentos }) => movimentos.filter((item) => noPeriodo(item.dataMovimentacao, filtros.inicio, filtros.fim)).forEach((item) => {
    const data = dataLocalIso(item.dataMovimentacao); const chave = `${data}-${caixa.id}`
    const atual = agrupado.get(chave) || { data, caixa: caixa.descricao || `Caixa #${caixa.id}`, entradas: 0, saidas: 0, resultado: 0 }
    if (Number(item.tipoMovimentacao) === 0) atual.entradas += Number(item.valor || 0)
    else atual.saidas += Number(item.valor || 0)
    atual.resultado = atual.entradas - atual.saidas; agrupado.set(chave, atual)
    detalhes.push({ data, caixa: atual.caixa, tipo: Number(item.tipoMovimentacao) === 0 ? 'Entrada' : 'Saída', descricao: item.descricao, valor: item.valor })
  }))
  const linhas = [...agrupado.values()].sort((a, b) => b.data.localeCompare(a.data) || a.caixa.localeCompare(b.caixa))
  detalhes.sort((a, b) => b.data.localeCompare(a.data) || a.caixa.localeCompare(b.caixa))
  const entradas = linhas.reduce((s, x) => s + x.entradas, 0); const saidas = linhas.reduce((s, x) => s + x.saidas, 0)
  return { resumos: [['Caixas analisados', selecionados.length], ['Total de entradas', moeda.format(entradas)], ['Total de saídas', moeda.format(saidas)], ['Resultado do período', moeda.format(entradas - saidas)]], tabelas: [{ titulo: 'Movimentação diária por caixa', colunas: [['data', 'Data', 'date'], ['caixa', 'Caixa'], ['entradas', 'Entradas', 'currency'], ['saidas', 'Saídas', 'currency'], ['resultado', 'Resultado', 'currency']], linhas }, { titulo: 'Detalhamento das movimentações', colunas: [['data', 'Data', 'date'], ['caixa', 'Caixa'], ['tipo', 'Tipo'], ['descricao', 'Descrição'], ['valor', 'Valor', 'currency']], linhas: detalhes }] }
}

const geradores = { estoque: relatorioEstoque, vendas: relatorioVendas, compras: relatorioCompras, caixa: relatorioCaixa }

function Tabela({ tabela }) {
  return <section className="overflow-hidden rounded-xl border border-slate-200"><h3 className="border-b border-slate-200 bg-slate-50 px-5 py-3 font-bold text-slate-800">{tabela.titulo}</h3><div className="overflow-x-auto"><table className="w-full min-w-160 text-left"><thead><tr>{tabela.colunas.map(([, rotulo]) => <th key={rotulo} className="border-b border-slate-200 px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">{rotulo}</th>)}</tr></thead><tbody>{tabela.linhas.length ? tabela.linhas.map((linha, indice) => <tr key={indice} className="border-b border-slate-100">{tabela.colunas.map(([chave, , formato]) => <td key={chave} className="px-5 py-3 text-sm text-slate-700">{formatar(linha[chave], formato)}</td>)}</tr>) : <tr><td colSpan={tabela.colunas.length} className="p-8 text-center text-sm text-slate-500">Nenhum dado encontrado para os filtros informados.</td></tr>}</tbody></table></div></section>
}

export default function PaginaRelatorios() {
  const [selecionado, definirSelecionado] = useState(null)
  const [filtros, definirFiltros] = useState({ inicio: '', fim: '', produtoId: '', materiaPrimaId: '', caixaId: '' })
  const [opcoes, definirOpcoes] = useState({ produtos: [], materias: [], caixas: [] })
  const [resultado, definirResultado] = useState(null)
  const [carregando, definirCarregando] = useState(false)
  const [erro, definirErro] = useState('')
  const [emitidoEm, definirEmitidoEm] = useState('')

  async function selecionar(chave) {
    definirSelecionado(chave); definirResultado(null); definirErro(''); definirCarregando(true)
    try {
      if (['estoque', 'vendas'].includes(chave) && !opcoes.produtos.length) {
        const produtos = await listarTodos('/produto')
        definirOpcoes((atual) => ({ ...atual, produtos }))
      }
      if (chave === 'compras' && !opcoes.materias.length) {
        const materias = await listarTodos('/materia-prima')
        definirOpcoes((atual) => ({ ...atual, materias }))
      }
      if (chave === 'caixa' && !opcoes.caixas.length) {
        const caixas = await listarTodos('/caixa')
        definirOpcoes((atual) => ({ ...atual, caixas }))
      }
    } catch (motivo) { definirErro(motivo.message) } finally { definirCarregando(false) }
  }

  async function gerar(evento) {
    evento.preventDefault(); definirErro('')
    if (filtros.inicio && filtros.fim && filtros.inicio > filtros.fim) { definirErro('A data inicial não pode ser posterior à data final.'); return }
    definirCarregando(true)
    try {
      definirResultado(await geradores[selecionado](filtros))
      // oxlint-disable-next-line react/purity
      definirEmitidoEm(new Date().toLocaleString('pt-BR'))
    } catch (motivo) { definirErro(motivo.message); definirResultado(null) } finally { definirCarregando(false) }
  }

  const tipo = selecionado ? tipos[selecionado] : null
  return <div className="mx-auto max-w-7xl"><header className="mb-7"><span className="text-xs font-bold uppercase tracking-[.18em] text-brand-500">Análises gerenciais</span><h1 className="mt-2 text-3xl font-bold text-slate-950">Relatórios</h1><p className="mt-2 text-sm text-slate-500">Acompanhe produção, vendas, compras e fluxo de caixa com filtros específicos.</p></header>
    <section className="no-print grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Object.entries(tipos).map(([chave, item]) => <button key={chave} onClick={() => selecionar(chave)} className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${selecionado === chave ? 'border-brand-500 ring-4 ring-brand-100' : 'border-slate-200'}`}><div className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icone nome={item.icone} /></div><h2 className="mt-4 font-bold text-slate-900">{item.titulo}</h2><p className="mt-1 text-sm text-slate-500">{item.descricao}</p></button>)}</section>
    {tipo && <form onSubmit={gerar} className="no-print mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"><label><span className="text-sm font-semibold text-slate-700">Data inicial</span><input type="date" value={filtros.inicio} onChange={(e) => definirFiltros({ ...filtros, inicio: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" /></label><label><span className="text-sm font-semibold text-slate-700">Data final</span><input type="date" value={filtros.fim} onChange={(e) => definirFiltros({ ...filtros, fim: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" /></label>{['estoque', 'vendas'].includes(selecionado) && <label><span className="text-sm font-semibold text-slate-700">Produto</span><select value={filtros.produtoId} onChange={(e) => definirFiltros({ ...filtros, produtoId: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3"><option value="">Todos os produtos</option>{opcoes.produtos.map((item) => <option key={item.id} value={item.id}>{item.descricao}</option>)}</select></label>}{selecionado === 'compras' && <label><span className="text-sm font-semibold text-slate-700">Matéria-prima</span><select value={filtros.materiaPrimaId} onChange={(e) => definirFiltros({ ...filtros, materiaPrimaId: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3"><option value="">Todas as matérias-primas</option>{opcoes.materias.map((item) => <option key={item.id} value={item.id}>{item.descricao}</option>)}</select></label>}{selecionado === 'caixa' && <label><span className="text-sm font-semibold text-slate-700">Caixa</span><select value={filtros.caixaId} onChange={(e) => definirFiltros({ ...filtros, caixaId: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3"><option value="">Todos os caixas</option>{opcoes.caixas.map((item) => <option key={item.id} value={item.id}>{item.descricao || `Caixa #${item.id}`}</option>)}</select></label>}<div className="flex items-end"><button disabled={carregando} className="w-full rounded-xl bg-brand-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{carregando ? 'Gerando...' : 'Gerar relatório'}</button></div></div></form>}
    {erro && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{erro}</p>}
    {resultado && <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5"><div><h2 className="text-xl font-bold text-slate-900">{tipo.titulo}</h2><p className="mt-1 text-sm text-slate-500">Emitido em {emitidoEm}</p></div><button onClick={() => window.print()} className="no-print inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white"><Icone nome="report" tamanho={18} />Imprimir / salvar PDF</button></header><div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{resultado.resumos.map(([rotulo, valor]) => <article key={rotulo} className="rounded-xl bg-brand-50 p-4"><small className="font-bold uppercase tracking-wide text-brand-500">{rotulo}</small><strong className="mt-2 block text-xl text-brand-900">{valor}</strong></article>)}</div><div className="mt-6 grid gap-6">{resultado.tabelas.map((tabela) => <Tabela key={tabela.titulo} tabela={tabela} />)}</div></section>}
  </div>
}
