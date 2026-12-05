namespace GrillSystem.Models
{
    public class ProdutoOrdemProducao
    {
        public int Id { get; set; }
        public int ProdutoId { get; set; }
        public Produto Produto { get; set; } = null!;
        public int OrdemProducaoId { get; set; }
        public OrdemProducao OrdemProducao { get; set; } = null!;
        public int Quantidade { get; set; }

        public ProdutoOrdemProducao() { }

        public ProdutoOrdemProducao(int produtoId, int ordemProducaoId, int quantidade = 1)
        {
            ProdutoId = produtoId;
            OrdemProducaoId = ordemProducaoId;
            Quantidade = quantidade;
        }
    }
}
