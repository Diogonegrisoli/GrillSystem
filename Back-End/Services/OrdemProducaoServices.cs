using GrillSystem.Data;
using GrillSystem.Dto;
using GrillSystem.Infrastructure;
using GrillSystem.Models;
using GrillSystem.Validacao;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

namespace GrillSystem.Services;

public class OrdemProducaoServices
{
    private readonly AppDbContext _context;

    public OrdemProducaoServices(AppDbContext context) => _context = context;

    public Task<ResultadoPaginadoDto<OrdemProducao>> ListAll(
        PaginacaoDto paginacao,
        CancellationToken cancellationToken = default) =>
        _context.OrdensProducao
            .AsNoTracking()
            .OrderByDescending(x => x.DataInicio)
            .ThenByDescending(x => x.Id)
            .PaginarAsync(paginacao, cancellationToken);

    public async Task<OrdemProducao> GetId(
        int id,
        CancellationToken cancellationToken = default) =>
        await _context.OrdensProducao
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
        ?? throw new KeyNotFoundException($"A ordem de produção com o id {id} não foi localizada.");

    public async Task<OrdemProducao> Create(
        OrdemProducaoDto data,
        CancellationToken cancellationToken = default)
    {
        Validacoes.DataObrigatoria(data.DataInicio, "A data de início");
        TipoOrdem tipo = data.Tipo
            ?? throw new ValidationException("O tipo da ordem deve ser informado.");
        var ordem = new OrdemProducao(data.Quantidade, data.DataInicio, null, tipo);
        _context.OrdensProducao.Add(ordem);
        await _context.SaveChangesAsync(cancellationToken);
        return ordem;
    }

    public async Task<OrdemProducao> Update(
        int id,
        OrdemProducaoUpdateDto data,
        CancellationToken cancellationToken = default)
    {
        var ordem = await _context.OrdensProducao
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"A ordem de produção com o id {id} não foi localizada.");

        if (ordem.Status == StatusOrdem.Finalizado)
        {
            throw new RegraNegocioException("Uma ordem finalizada não pode ser alterada.");
        }
        Validacoes.DataObrigatoria(data.DataInicio, "A data de início");
        TipoOrdem tipo = data.Tipo
            ?? throw new ValidationException("O tipo da ordem deve ser informado.");
        StatusOrdem status = data.Status
            ?? throw new ValidationException("O status da ordem deve ser informado.");
        if (status == StatusOrdem.Finalizado)
        {
            if (ordem.Quantidade != data.Quantidade || ordem.DataInicio != data.DataInicio || ordem.Tipo != tipo)
                throw new RegraNegocioException(
                    "Para finalizar, mantenha a quantidade, a data e o tipo atuais da ordem.");
            return await Finalizar(id, cancellationToken);
        }
        if (ordem.Status == StatusOrdem.EmAndamento && status == StatusOrdem.Pendente)
        {
            throw new RegraNegocioException("Uma ordem em andamento não pode voltar para pendente.");
        }
        if (ordem.Status == StatusOrdem.Pendente && status == StatusOrdem.EmAndamento)
        {
            await ValidarProdutoEComposicao(id, cancellationToken);
        }

        if (ordem.Status == StatusOrdem.Pendente)
        {
            ordem.Quantidade = data.Quantidade;
            ordem.DataInicio = data.DataInicio;
            ordem.Tipo = tipo;
        }
        else if (ordem.Quantidade != data.Quantidade ||
                 ordem.DataInicio != data.DataInicio ||
                 ordem.Tipo != tipo)
        {
            throw new RegraNegocioException(
                "Quantidade, data e tipo só podem ser alterados enquanto a ordem estiver pendente.");
        }

        ordem.Status = status;
        await _context.SaveChangesAsync(cancellationToken);
        return ordem;
    }

    public async Task<OrdemProducao> Finalizar(
        int id,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
        var ordem = await _context.OrdensProducao
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"A ordem de produção com o id {id} não foi localizada.");
        if (ordem.Status != StatusOrdem.EmAndamento)
        {
            throw new RegraNegocioException(
                "Somente uma ordem em andamento pode ser finalizada.");
        }

        var vinculos = await _context.ProdutosOrdensProducao
            .AsNoTracking()
            .Where(x => x.OrdemProducaoId == id)
            .OrderBy(x => x.Id)
            .ToListAsync(cancellationToken);
        if (vinculos.Count == 0)
            throw new RegraNegocioException("A ordem não possui produtos associados.");
        var produtosIds = vinculos.Select(x => x.ProdutoId).ToArray();
        var composicoes = await _context.ProdutosMateriasPrimas
            .AsNoTracking()
            .Where(x => produtosIds.Contains(x.ProdutoId))
            .OrderBy(x => x.ProdutoId).ThenBy(x => x.MateriaPrimaId)
            .ToListAsync(cancellationToken);
        if (produtosIds.Any(produtoId => !composicoes.Any(x => x.ProdutoId == produtoId)))
        {
            throw new RegraNegocioException("Todos os produtos da ordem devem possuir uma composição cadastrada.");
        }
        if (composicoes.Any(x => x.QuantidadeNecessaria <= 0))
        {
            throw new RegraNegocioException(
                "A composição possui matéria-prima sem quantidade necessária válida. Revise a ficha técnica do produto.");
        }

        var materiasIds = composicoes.Select(x => x.MateriaPrimaId).Distinct().ToArray();
        var custosCompras = (await _context.PedidosCompraMateriasPrimas
                .AsNoTracking()
                .Where(x => materiasIds.Contains(x.MateriaPrimaId) && x.CustoUnitario > 0)
                .OrderByDescending(x => x.PedidoCompraId).ThenByDescending(x => x.Id)
                .ToListAsync(cancellationToken))
            .GroupBy(x => x.MateriaPrimaId)
            .ToDictionary(x => x.Key, x => x.First().CustoUnitario);
        var custosMovimentacoes = (await _context.MovimentacoesEstoque
                .AsNoTracking()
                .Where(x => materiasIds.Contains(x.MateriaPrimaId) && x.CustoUnitario > 0)
                .OrderByDescending(x => x.Data).ThenByDescending(x => x.Id)
                .ToListAsync(cancellationToken))
            .GroupBy(x => x.MateriaPrimaId)
            .ToDictionary(x => x.Key, x => x.First().CustoUnitario);

        DateOnly dataFinalizacao = DateOnly.FromDateTime(DateTime.Today);
        if (dataFinalizacao < ordem.DataInicio)
        {
            throw new RegraNegocioException(
                "A ordem não pode ser finalizada antes de sua data de início.");
        }

        int ordemReservada = await _context.OrdensProducao
            .Where(x => x.Id == id && x.Status == StatusOrdem.EmAndamento)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(x => x.Status, StatusOrdem.Finalizado)
                    .SetProperty(x => x.DataFim, dataFinalizacao),
                cancellationToken);
        if (ordemReservada == 0)
        {
            throw new ConflitoNegocioException(
                "A ordem já foi finalizada ou alterada por outra operação.");
        }

        foreach (var vinculo in vinculos)
        {
            int quantidadeProduzir = vinculo.Quantidade > 0 ? vinculo.Quantidade : ordem.Quantidade;
            foreach (var item in composicoes.Where(x => x.ProdutoId == vinculo.ProdutoId))
            {
                decimal consumo = item.QuantidadeNecessaria * quantidadeProduzir;
                decimal custoUnitario = custosCompras.GetValueOrDefault(
                    item.MateriaPrimaId, custosMovimentacoes.GetValueOrDefault(item.MateriaPrimaId));
                int atualizados = await _context.MateriasPrimas
                    .Where(x => x.Id == item.MateriaPrimaId && x.Situacao == SituacaoCadastro.Ativo
                        && x.Quantidade >= consumo)
                    .ExecuteUpdateAsync(
                        setters => setters.SetProperty(
                            x => x.Quantidade,
                            x => x.Quantidade - consumo),
                        cancellationToken);
                if (atualizados == 0)
                    throw new RegraNegocioException(
                        $"Estoque insuficiente para a matéria-prima {item.MateriaPrimaId}.");

                _context.MovimentacoesEstoque.Add(new MovimentacaoEstoque(
                    TipoMovimentacao.Saida,
                    consumo,
                    custoUnitario,
                    dataFinalizacao,
                    $"Consumo da ordem de produção #{ordem.Id}",
                    item.MateriaPrimaId)
                {
                    Origem = OrigemMovimentacaoEstoque.Producao,
                    OrdemProducaoId = ordem.Id
                });
            }

            int produtoAtualizado = await _context.Produtos
                .Where(x => x.Id == vinculo.ProdutoId)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(
                        x => x.Quantidade,
                        x => x.Quantidade + quantidadeProduzir),
                    cancellationToken);
            if (produtoAtualizado == 0)
                throw new KeyNotFoundException($"O produto com o id {vinculo.ProdutoId} não foi localizado.");
        }

        ordem.Status = StatusOrdem.Finalizado;
        ordem.DataFim = dataFinalizacao;
        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return ordem;
    }

    public async Task<OrdemProducao> Delete(
        int id,
        CancellationToken cancellationToken = default)
    {
        var ordem = await _context.OrdensProducao
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException($"A ordem de produção com o id {id} não foi localizada.");
        if (ordem.Status != StatusOrdem.Pendente)
        {
            throw new RegraNegocioException("Somente ordens pendentes podem ser excluídas.");
        }
        _context.OrdensProducao.Remove(ordem);
        await _context.SaveChangesAsync(cancellationToken);
        return ordem;
    }

    private async Task ValidarProdutoEComposicao(
        int ordemId,
        CancellationToken cancellationToken)
    {
        var produtosIds = await _context.ProdutosOrdensProducao
            .Where(x => x.OrdemProducaoId == ordemId)
            .Select(x => x.ProdutoId)
            .ToListAsync(cancellationToken);
        if (produtosIds.Count == 0)
        {
            throw new RegraNegocioException(
                "Associe um produto antes de iniciar a ordem de produção.");
        }

        int produtosComComposicao = await _context.ProdutosMateriasPrimas
            .Where(x => produtosIds.Contains(x.ProdutoId) && x.QuantidadeNecessaria > 0)
            .Select(x => x.ProdutoId).Distinct().CountAsync(cancellationToken);
        bool composicaoInvalida = await _context.ProdutosMateriasPrimas
            .AnyAsync(
                x => produtosIds.Contains(x.ProdutoId) && x.QuantidadeNecessaria <= 0,
                cancellationToken);
        if (produtosComComposicao != produtosIds.Distinct().Count() || composicaoInvalida)
        {
            throw new RegraNegocioException(
                "Cadastre uma ficha técnica válida para o produto antes de iniciar a produção.");
        }
    }
}
