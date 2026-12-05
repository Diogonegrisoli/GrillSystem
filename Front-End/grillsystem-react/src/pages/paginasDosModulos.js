import PaginaCaixa from './PaginaCaixa'
import PaginaCategoriasFinanceiras from './PaginaCategoriasFinanceiras'
import PaginaClientes from './PaginaClientes'
import PaginaCompras from './PaginaCompras'
import PaginaContasPagar from './PaginaContasPagar'
import PaginaContasReceber from './PaginaContasReceber'
import PaginaEnderecos from './PaginaEnderecos'
import PaginaEstoque from './PaginaEstoque'
import PaginaFornecedores from './PaginaFornecedores'
import PaginaFuncionarios from './PaginaFuncionarios'
import PaginaItensCompra from './PaginaItensCompra'
import PaginaItensProducao from './PaginaItensProducao'
import PaginaItensVenda from './PaginaItensVenda'
import PaginaMateriasPrimas from './PaginaMateriasPrimas'
import PaginaProducao from './PaginaProducao'
import PaginaProdutos from './PaginaProdutos'
import PaginaPerfis from './PaginaPerfis'
import PaginaUsuarios from './PaginaUsuarios'
import PaginaVendas from './PaginaVendas'
import PaginaRelatorios from './PaginaRelatorios'

export const paginasDosModulos = Object.freeze({
  caixa: PaginaCaixa,
  categorias: PaginaCategoriasFinanceiras,
  clientes: PaginaClientes,
  compras: PaginaCompras,
  enderecos: PaginaEnderecos,
  estoque: PaginaEstoque,
  fornecedores: PaginaFornecedores,
  funcionarios: PaginaFuncionarios,
  itensCompra: PaginaItensCompra,
  itensProducao: PaginaItensProducao,
  itensVenda: PaginaItensVenda,
  materias: PaginaMateriasPrimas,
  pagar: PaginaContasPagar,
  perfis: PaginaPerfis,
  producao: PaginaProducao,
  produtos: PaginaProdutos,
  receber: PaginaContasReceber,
  relatorios: PaginaRelatorios,
  usuarios: PaginaUsuarios,
  vendas: PaginaVendas,
})
