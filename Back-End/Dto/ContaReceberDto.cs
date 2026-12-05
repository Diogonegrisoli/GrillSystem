using GrillSystem.Models;
using System.ComponentModel.DataAnnotations;

namespace GrillSystem.Dto
{
    public class BaixaContaDto
    {
        [Range(1, int.MaxValue, ErrorMessage = "Selecione um caixa válido.")]
        public int CaixaId { get; set; }
        [MaxLength(300)]
        public string Descricao { get; set; } = string.Empty;
    }

    public class ContaReceberDto
    {
        [Required(ErrorMessage = "É necessário informar a data de vencimento!")]
        public DateOnly DataVencimento { get; set; }

        public DateOnly? DataRecebimento { get; set; }

        [Required(ErrorMessage = "É necessário informar o tipo de pagamento!")]
        [EnumDataType(typeof(TipoPagamentoReceber))]
        public TipoPagamentoReceber? TipoPagamento { get; set; }

        [Required(ErrorMessage = "É necessário informar o pedido da venda!")]
        [Range(1, int.MaxValue)]
        public int PedidoVendaId { get; set; }
        [MaxLength(1000)]
        public string Observacao { get; set; } = string.Empty;
    }

    public class ContaReceberUpdateDto
    {
        [Required(ErrorMessage = "É necessário informar a data de vencimento!")]
        public DateOnly DataVencimento { get; set; }
        public DateOnly? DataRecebimento { get; set; }
        [Required(ErrorMessage = "É necessário informar o tipo de pagamento!")]
        [EnumDataType(typeof(TipoPagamentoReceber))]
        public TipoPagamentoReceber? TipoPagamento { get; set; }
        [Required(ErrorMessage = "É necessário informar o pedido da venda!")]
        [Range(1, int.MaxValue)]
        public int PedidoVendaId { get; set; }
        [MaxLength(1000)]
        public string Observacao { get; set; } = string.Empty;
    }
}
