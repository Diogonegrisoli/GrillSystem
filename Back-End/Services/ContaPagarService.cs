using GrillSystem.Data;
using GrillSystem.Dto;
using GrillSystem.Infrastructure;
using GrillSystem.Models;
using GrillSystem.Validacao;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

namespace GrillSystem.Services;

public class ContaPagarService
{
    private readonly AppDbContext _context;

    public ContaPagarService(AppDbContext context) => _context = context;

    public Task<ResultadoPaginadoDto<ContaPagar>> ListAll(
        PaginacaoDto paginacao,
        CancellationToken cancellationToken = default) =>
        _context.ContasPagar.AsNoTracking().Include(x => x.Parcelas)
            .OrderBy(x => x.Status).ThenBy(x => x.DataVencimento)
            .PaginarAsync(paginacao, cancellationToken);

    public async Task<ContaPagar> GetId(int id, CancellationToken cancellationToken = default) =>
        await _context.ContasPagar.AsNoTracking().Include(x => x.Parcelas)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
        ?? throw new KeyNotFoundException($"A conta a pagar com o id {id} não foi localizada.");

    public async Task<ContaPagar> Create(
        ContaPagarDto data,
        CancellationToken cancellationToken = default)
    {
        DateTime emissao = Validacoes.DataEmissao(data.DataEmissao);
        TipoPagamento tipoPagamento = data.TipoPagamento
            ?? throw new ValidationException("O tipo de pagamento deve ser informado.");
        if (data.DataPagamento.HasValue)
        {
            throw new RegraNegocioException("Registre o pagamento da parcela pelo caixa.");
        }
        Validacoes.PeriodoValido(
            emissao,
            data.DataVencimento,
            data.DataPagamento,
            "data de emissão",
            "data de vencimento",
            "data de pagamento");
        if (data.DataPagamento.HasValue && data.DataPagamento.Value.Date > DateTime.Today)
        {
            throw new RegraNegocioException("A data de pagamento não pode ser futura.");
        }

        decimal total;
        int parcelas;
        if (data.PedidoCompraId.HasValue)
        {
            total = await ObterTotalPedido(data.PedidoCompraId.Value, cancellationToken);
            if (await _context.ContasPagar.AnyAsync(
                    x => x.PedidoCompraId == data.PedidoCompraId.Value,
                    cancellationToken))
                throw new ConflitoNegocioException("O pedido já possui uma conta a pagar.");
            parcelas = await _context.PedidosCompra.Where(x => x.Id == data.PedidoCompraId.Value)
                .Select(x => x.Parcelas).SingleAsync(cancellationToken);
        }
        else
        {
            total = data.Valor ?? throw new ValidationException(
                "Informe o valor para cadastrar uma conta a pagar avulsa.");
            parcelas = tipoPagamento == TipoPagamento.Credito ? data.Parcelas : 1;
        }
        var conta = new ContaPagar(
            total,
            tipoPagamento,
            emissao,
            data.DataVencimento,
            data.DataPagamento,
            data.PedidoCompraId)
        {
            Observacao = data.Observacao.Trim(),
            CategoriaFinanceiraId = await ObterCategoria(data.PedidoCompraId, data.CategoriaFinanceiraId, cancellationToken)
        };
        foreach (var (numero, valor, vencimento) in Parcelamento.Gerar(
            total, parcelas, DateOnly.FromDateTime(data.DataVencimento)))
        {
            conta.Parcelas.Add(new ContaPagarParcelada
            {
                NumeroParcela = numero,
                ValorParcela = valor,
                DataVencimento = vencimento
            });
        }
        _context.ContasPagar.Add(conta);
        await _context.SaveChangesAsync(cancellationToken);
        return conta;
    }

    public async Task<ContaPagar> Update(
        int id,
        ContaPagarUpdateDto data,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
        var conta = await _context.ContasPagar.Include(x => x.Parcelas)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"A conta a pagar com o id {id} não foi localizada.");
        TipoPagamento tipoPagamento = data.TipoPagamento
            ?? throw new ValidationException("O tipo de pagamento deve ser informado.");
        if (data.DataPagamento.HasValue || conta.Status == StatusContaPagar.Pago)
        {
            throw new RegraNegocioException("Pagamentos são registrados pelo caixa e não podem ser editados diretamente.");
        }
        if (conta.Parcelas.Any(x => x.Situacao != SituacaoParcela.Pendente))
        {
            throw new RegraNegocioException("Uma conta com parcela liquidada não pode ser alterada.");
        }
        if (conta.PedidoCompraId != data.PedidoCompraId)
        {
            throw new RegraNegocioException("A conta não pode ser transferida para outro pedido.");
        }
        Validacoes.PeriodoValido(
            conta.DataEmissao,
            data.DataVencimento,
            data.DataPagamento,
            "data de emissão",
            "data de vencimento",
            "data de pagamento");
        if (data.DataPagamento.HasValue && data.DataPagamento.Value.Date > DateTime.Today)
        {
            throw new RegraNegocioException("A data de pagamento não pode ser futura.");
        }
        if (data.PedidoCompraId.HasValue && await _context.ContasPagar.AnyAsync(
                x => x.PedidoCompraId == data.PedidoCompraId.Value && x.Id != id,
                cancellationToken))
        {
            throw new ConflitoNegocioException("O pedido já possui outra conta a pagar.");
        }

        int parcelas;
        if (data.PedidoCompraId.HasValue)
        {
            conta.Valor = await ObterTotalPedido(data.PedidoCompraId.Value, cancellationToken);
            parcelas = await _context.PedidosCompra.Where(x => x.Id == data.PedidoCompraId.Value)
                .Select(x => x.Parcelas).SingleAsync(cancellationToken);
        }
        else
        {
            conta.Valor = data.Valor ?? throw new ValidationException(
                "Informe o valor da conta a pagar avulsa.");
            parcelas = tipoPagamento == TipoPagamento.Credito ? data.Parcelas : 1;
        }
        conta.TipoPagamento = tipoPagamento;
        conta.CategoriaFinanceiraId = await ObterCategoria(data.PedidoCompraId, data.CategoriaFinanceiraId, cancellationToken);
        conta.Observacao = data.Observacao.Trim();
        conta.DataVencimento = data.DataVencimento;
        conta.DataPagamento = null;
        conta.Status = data.Status;
        var plano = Parcelamento.Gerar(
            conta.Valor, parcelas, DateOnly.FromDateTime(data.DataVencimento));
        if (conta.Parcelas.Count != plano.Count)
        {
            _context.ContasPagarParceladas.RemoveRange(conta.Parcelas);
            conta.Parcelas.Clear();
            await _context.SaveChangesAsync(cancellationToken);
            foreach (var (numero, valor, vencimento) in plano)
            {
                conta.Parcelas.Add(new ContaPagarParcelada
                {
                    NumeroParcela = numero, ValorParcela = valor, DataVencimento = vencimento
                });
            }
        }
        else
        {
            foreach (var parcela in conta.Parcelas)
            {
                var novo = plano[parcela.NumeroParcela - 1];
                parcela.ValorParcela = novo.Valor;
                parcela.DataVencimento = novo.Vencimento;
            }
        }
        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return conta;
    }

    private async Task<int> ObterCategoria(
        int? pedidoCompraId,
        int? categoriaInformadaId,
        CancellationToken cancellationToken)
    {
        if (pedidoCompraId.HasValue)
        {
            var categoria = await _context.CategoriasFinanceiras.FirstOrDefaultAsync(
                x => x.Nome == "Aquisição de estoque" && x.Tipo == TipoCategoria.Despesa,
                cancellationToken);
            if (categoria is null)
            {
                categoria = new CategoriaFinanceira("Aquisição de estoque", TipoCategoria.Despesa);
                _context.CategoriasFinanceiras.Add(categoria);
                await _context.SaveChangesAsync(cancellationToken);
            }
            return categoria.Id;
        }

        if (!categoriaInformadaId.HasValue || !await _context.CategoriasFinanceiras.AnyAsync(
                x => x.Id == categoriaInformadaId.Value && x.Tipo == TipoCategoria.Despesa,
                cancellationToken))
            throw new ValidationException("Informe uma categoria de despesa válida.");
        return categoriaInformadaId.Value;
    }

    public async Task<ContaPagar> Delete(int id, CancellationToken cancellationToken = default)
    {
        var conta = await _context.ContasPagar.Include(x => x.Parcelas)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"A conta a pagar com o id {id} não foi localizada.");
        if (conta.Status == StatusContaPagar.Pago)
        {
            throw new RegraNegocioException("Uma conta paga não pode ser excluída.");
        }
        if (conta.Parcelas.Any(x => x.Situacao != SituacaoParcela.Pendente))
            throw new RegraNegocioException("A conta possui pagamentos e não pode ser excluída.");
        _context.ContasPagarParceladas.RemoveRange(conta.Parcelas);
        _context.ContasPagar.Remove(conta);
        await _context.SaveChangesAsync(cancellationToken);
        return conta;
    }

    public async Task Concluir(
        int id,
        BaixaContaDto baixa,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
        var conta = await _context.ContasPagar.Include(x => x.Parcelas)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"A conta a pagar com o id {id} não foi localizada.");
        if (conta.Status == StatusContaPagar.Cancelado)
            throw new RegraNegocioException("Uma conta cancelada não pode ser concluída.");
        if (conta.Status == StatusContaPagar.Pago) return;

        var parcelasPendentes = conta.Parcelas
            .Where(x => x.Situacao == SituacaoParcela.Pendente).OrderBy(x => x.NumeroParcela).ToList();
        if (parcelasPendentes.Count == 0)
            throw new RegraNegocioException("A conta não possui parcelas pendentes para pagar.");

        decimal valorTotal = parcelasPendentes.Sum(x => x.ValorParcela);
        if (valorTotal <= 0)
            throw new RegraNegocioException("O valor do pagamento deve ser maior que zero.");
        int caixasAtualizados = await _context.Caixas
            .Where(x => x.Id == baixa.CaixaId
                && x.Situacao == SituacaoCaixa.Aberto
                && x.SaldoFinal >= valorTotal)
            .ExecuteUpdateAsync(
                atualizacao => atualizacao.SetProperty(
                    caixa => caixa.SaldoFinal,
                    caixa => caixa.SaldoFinal - valorTotal),
                cancellationToken);
        if (caixasAtualizados == 0)
            throw new RegraNegocioException("O caixa selecionado está fechado, não existe ou não possui saldo suficiente.");

        DateOnly hoje = DateOnly.FromDateTime(DateTime.Today);
        string descricao = string.IsNullOrWhiteSpace(baixa.Descricao)
            ? $"Pagamento da conta #{conta.Id}" : baixa.Descricao.Trim();
        foreach (var parcela in parcelasPendentes)
        {
            parcela.Situacao = SituacaoParcela.Liquidada;
            parcela.DataPagamento = hoje;
            _context.MovimentacoesCaixa.Add(new MovimentacaoCaixa
            {
                CaixaId = baixa.CaixaId,
                TipoMovimentacao = TipoMovimentacaoCaixa.Saida,
                DataMovimentacao = DateTime.UtcNow,
                Valor = parcela.ValorParcela,
                Descricao = $"{descricao} — parcela {parcela.NumeroParcela}",
                ParcelaPagarId = parcela.Id
            });
        }
        conta.Status = StatusContaPagar.Pago;
        conta.DataPagamento = DateTime.Now;
        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    private async Task<decimal> ObterTotalPedido(int pedidoId, CancellationToken cancellationToken)
    {
        decimal? total = await _context.PedidosCompra
            .Where(x => x.Id == pedidoId)
            .Select(x => (decimal?)x.ValorTotal)
            .FirstOrDefaultAsync(cancellationToken);
        if (!total.HasValue)
        {
            throw new KeyNotFoundException($"O pedido de compra com o id {pedidoId} não foi localizado.");
        }
        if (total.Value <= 0)
        {
            throw new RegraNegocioException("Inclua os itens do pedido antes de gerar a conta a pagar.");
        }
        return total.Value;
    }
}
