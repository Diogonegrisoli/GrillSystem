using GrillSystem.Models;
using System.ComponentModel.DataAnnotations;

namespace GrillSystem.Dto
{
    public class ContaPagarDto
    {
        [EnumDataType(typeof(TipoPagamento))]
        [Required(ErrorMessage = "O tipo de pagamento deve ser informado!")]
        public TipoPagamento? TipoPagamento { get; set; }
        [Required(ErrorMessage = "A data da emissão deve ser informada!")]
        public DateTime DataEmissao { get; set; }
        public DateTime? DataPagamento { get; set; }
        [Required(ErrorMessage = "A data do vencimento deve ser informada!")]
        public DateTime DataVencimento { get; set; }
        [Range(1, int.MaxValue)]
        public int? PedidoCompraId { get; set; }
        [Range(0.01, double.MaxValue)]
        public decimal? Valor { get; set; }
        [Range(1, 120)]
        public int Parcelas { get; set; } = 1;
        [Range(1, int.MaxValue)]
        public int? CategoriaFinanceiraId { get; set; }
        [MaxLength(1000)]
        public string Observacao { get; set; } = string.Empty;
    }

    public class ContaPagarUpdateDto
    {
        [EnumDataType(typeof(TipoPagamento))]
        [Required(ErrorMessage = "O tipo de pagamento deve ser informado!")]
        public TipoPagamento? TipoPagamento { get; set; }
        public DateTime? DataPagamento { get; set; }
        [Required(ErrorMessage = "A data do vencimento deve ser informada!")]
        public DateTime DataVencimento { get; set; }
        [Range(1, int.MaxValue)]
        public int? PedidoCompraId { get; set; }
        [Range(0.01, double.MaxValue)]
        public decimal? Valor { get; set; }
        [Range(1, 120)]
        public int Parcelas { get; set; } = 1;
        [Range(1, int.MaxValue)]
        public int? CategoriaFinanceiraId { get; set; }
        [EnumDataType(typeof(StatusContaPagar))]
        public StatusContaPagar Status { get; set; } = StatusContaPagar.Pendente;
        [MaxLength(1000)]
        public string Observacao { get; set; } = string.Empty;
    }
}
