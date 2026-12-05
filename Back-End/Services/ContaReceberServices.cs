using GrillSystem.Data;
using GrillSystem.Dto;
using GrillSystem.Infrastructure;
using GrillSystem.Models;
using GrillSystem.Validacao;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

namespace GrillSystem.Services;

public class ContaReceberServices
{
    private readonly AppDbContext _context;

    public ContaReceberServices(AppDbContext context) => _context = context;

    public Task<ResultadoPaginadoDto<ContaReceber>> ListAll(
        PaginacaoDto paginacao,
        CancellationToken cancellationToken = default) =>
        _context.ContasReceber.AsNoTracking()
            .OrderBy(x => x.StatusPagamento).ThenBy(x => x.DataVencimento)
            .PaginarAsync(paginacao, cancellationToken);

    public async Task<ContaReceber> GetId(int id, CancellationToken cancellationToken = default) =>
        await _context.ContasReceber.AsNoTracking().Include(x => x.Parcelas)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
        ?? throw new KeyNotFoundException($"A conta a receber com o id {id} não foi localizada.");

    public async Task<ContaReceber> Create(
        ContaReceberDto data,
        CancellationToken cancellationToken = default)
    {
        DateOnly emissao = DateOnly.FromDateTime(DateTime.Today);
        TipoPagamentoReceber tipoPagamento = data.TipoPagamento
            ?? throw new ValidationException("O tipo de pagamento deve ser informado.");
        if (data.DataRecebimento.HasValue)
            throw new RegraNegocioException("Registre o recebimento da parcela pelo caixa.");
        ValidarDatas(emissao, data.DataVencimento, data.DataRecebimento);
        decimal total = await ObterTotalPedido(data.PedidoVendaId, cancellationToken);
        if (await _context.ContasReceber.AnyAsync(
                x => x.PedidoVendaId == data.PedidoVendaId,
                cancellationToken))
        {
            throw new ConflitoNegocioException("O pedido já possui uma conta a receber.");
        }

        var status = data.DataRecebimento.HasValue ? StatusPagamento.Pago : StatusPagamento.Pendente;
        var conta = new ContaReceber(
            total,
            data.DataVencimento,
            status,
            data.DataRecebimento,
            tipoPagamento,
            data.PedidoVendaId)
        {
            Observacao = data.Observacao.Trim()
        };
        var pedido = await _context.PedidosVenda.AsNoTracking()
            .SingleAsync(x => x.Id == data.PedidoVendaId, cancellationToken);
        foreach (var (numero, valor, vencimento) in Parcelamento.Gerar(total, pedido.Parcelas, data.DataVencimento))
        {
            conta.Parcelas.Add(new ContaReceberParcelada
            {
                NumeroParcela = numero, ValorParcela = valor, DataVencimento = vencimento
            });
        }
        _context.ContasReceber.Add(conta);
        await _context.SaveChangesAsync(cancellationToken);
        return conta;
    }

    public async Task<ContaReceber> Update(
        int id,
        ContaReceberUpdateDto data,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
        var conta = await _context.ContasReceber.Include(x => x.Parcelas)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"A conta a receber com o id {id} não foi localizada.");
        TipoPagamentoReceber tipoPagamento = data.TipoPagamento
            ?? throw new ValidationException("O tipo de pagamento deve ser informado.");
        if (data.DataRecebimento.HasValue || conta.StatusPagamento == StatusPagamento.Pago)
            throw new RegraNegocioException("Recebimentos são registrados pelo caixa.");
        if (conta.Parcelas.Any(x => x.Situacao != SituacaoParcela.Pendente))
            throw new RegraNegocioException("Uma conta com parcela liquidada não pode ser alterada.");
        if (conta.PedidoVendaId != data.PedidoVendaId)
            throw new RegraNegocioException("A conta não pode ser transferida para outro pedido.");
        ValidarDatas(conta.DataEmissao, data.DataVencimento, data.DataRecebimento);
        if (await _context.ContasReceber.AnyAsync(
                x => x.PedidoVendaId == data.PedidoVendaId && x.Id != id,
                cancellationToken))
        {
            throw new ConflitoNegocioException("O pedido já possui outra conta a receber.");
        }

        conta.Valor = await ObterTotalPedido(data.PedidoVendaId, cancellationToken);
        conta.DataVencimento = data.DataVencimento;
        conta.DataRecebimento = null;
        conta.StatusPagamento = data.DataVencimento < DateOnly.FromDateTime(DateTime.Today)
            ? StatusPagamento.Atrasado : StatusPagamento.Pendente;
        conta.TipoPagamento = tipoPagamento;
        conta.Observacao = data.Observacao.Trim();
        var pedido = await _context.PedidosVenda.AsNoTracking()
            .SingleAsync(x => x.Id == data.PedidoVendaId, cancellationToken);
        var plano = Parcelamento.Gerar(conta.Valor, pedido.Parcelas, data.DataVencimento);
        if (conta.Parcelas.Count != plano.Count)
        {
            _context.ContasReceberParceladas.RemoveRange(conta.Parcelas);
            conta.Parcelas.Clear();
            await _context.SaveChangesAsync(cancellationToken);
            foreach (var (numero, valor, vencimento) in plano)
            {
                conta.Parcelas.Add(new ContaReceberParcelada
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

    public async Task<ContaReceber> Delete(int id, CancellationToken cancellationToken = default)
    {
        var conta = await _context.ContasReceber.Include(x => x.Parcelas)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"A conta a receber com o id {id} não foi localizada.");
        if (conta.StatusPagamento == StatusPagamento.Pago)
        {
            throw new RegraNegocioException("Uma conta recebida não pode ser excluída.");
        }
        if (conta.Parcelas.Any(x => x.Situacao != SituacaoParcela.Pendente))
            throw new RegraNegocioException("A conta possui recebimentos e não pode ser excluída.");
        _context.ContasReceberParceladas.RemoveRange(conta.Parcelas);
        _context.ContasReceber.Remove(conta);
        await _context.SaveChangesAsync(cancellationToken);
        return conta;
    }

    public async Task Concluir(
        int id,
        BaixaContaDto baixa,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
        var conta = await _context.ContasReceber.Include(x => x.Parcelas)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"A conta a receber com o id {id} não foi localizada.");
        if (conta.StatusPagamento == StatusPagamento.Cancelado)
            throw new RegraNegocioException("Uma conta cancelada não pode ser concluída.");
        if (conta.StatusPagamento == StatusPagamento.Pago) return;

        var parcelasPendentes = conta.Parcelas
            .Where(x => x.Situacao == SituacaoParcela.Pendente).OrderBy(x => x.NumeroParcela).ToList();
        if (parcelasPendentes.Count == 0)
            throw new RegraNegocioException("A conta não possui parcelas pendentes para receber.");

        decimal valorTotal = parcelasPendentes.Sum(x => x.ValorParcela);
        if (valorTotal <= 0)
            throw new RegraNegocioException("O valor do recebimento deve ser maior que zero.");
        int caixasAtualizados = await _context.Caixas
            .Where(x => x.Id == baixa.CaixaId && x.Situacao == SituacaoCaixa.Aberto)
            .ExecuteUpdateAsync(
                atualizacao => atualizacao.SetProperty(
                    caixa => caixa.SaldoFinal,
                    caixa => caixa.SaldoFinal + valorTotal),
                cancellationToken);
        if (caixasAtualizados == 0)
            throw new RegraNegocioException("Selecione um caixa aberto para registrar o recebimento.");

        DateOnly hoje = DateOnly.FromDateTime(DateTime.Today);
        string descricao = string.IsNullOrWhiteSpace(baixa.Descricao)
            ? $"Recebimento da conta #{conta.Id}" : baixa.Descricao.Trim();
        foreach (var parcela in parcelasPendentes)
        {
            parcela.Situacao = SituacaoParcela.Liquidada;
            parcela.DataRecebimento = hoje;
            _context.MovimentacoesCaixa.Add(new MovimentacaoCaixa
            {
                CaixaId = baixa.CaixaId,
                TipoMovimentacao = TipoMovimentacaoCaixa.Entrada,
                DataMovimentacao = DateTime.UtcNow,
                Valor = parcela.ValorParcela,
                Descricao = $"{descricao} — parcela {parcela.NumeroParcela}",
                ParcelaReceberId = parcela.Id
            });
        }
        conta.StatusPagamento = StatusPagamento.Pago;
        conta.DataRecebimento = hoje;
        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    private static void ValidarDatas(
        DateOnly emissao,
        DateOnly vencimento,
        DateOnly? recebimento)
    {
        Validacoes.PeriodoValido(emissao, vencimento, "data de emissão", "data de vencimento");
        if (recebimento.HasValue)
        {
            Validacoes.PeriodoValido(emissao, recebimento, "data de emissão", "data de recebimento");
            Validacoes.DataNaoFutura(recebimento.Value, "A data de recebimento");
        }
    }

    private async Task<decimal> ObterTotalPedido(int pedidoId, CancellationToken cancellationToken)
    {
        decimal? total = await _context.PedidosVenda
            .Where(x => x.Id == pedidoId)
            .Select(x => (decimal?)x.ValorTotal)
            .FirstOrDefaultAsync(cancellationToken);
        if (!total.HasValue)
        {
            throw new KeyNotFoundException($"O pedido de venda com o id {pedidoId} não foi localizado.");
        }
        if (total.Value <= 0)
        {
            throw new RegraNegocioException("Inclua os itens do pedido antes de gerar a conta a receber.");
        }
        return total.Value;
    }
}
