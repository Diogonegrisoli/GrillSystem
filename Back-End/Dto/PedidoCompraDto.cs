using GrillSystem.Models;
using System.ComponentModel.DataAnnotations;

namespace GrillSystem.Dto
{
    public class PedidoCompraDto
    {
        [Required(ErrorMessage = "A data deve ser informada!")]
        public DateOnly DataPedido { get; set; }

        public DateOnly? DataEntrega { get; set; }

        [Required(ErrorMessage = "O fornecedor deve ser informado!")]
        [Range(1, int.MaxValue)]
        public int FornecedorId { get; set; }

        [Required(ErrorMessage = "O funcionário deve ser informado!")]
        [Range(1, int.MaxValue)]
        public int FuncionarioId { get; set; }
        [EnumDataType(typeof(TipoPagamento))]
        public TipoPagamento? FormaPagamento { get; set; }
        [Range(1, 120)]
        public int Parcelas { get; set; } = 1;

        [Required(ErrorMessage = "Inclua ao menos uma matéria-prima na compra.")]
        [MinLength(1, ErrorMessage = "Inclua ao menos uma matéria-prima na compra.")]
        public List<ItemPedidoCompraDto> Itens { get; set; } = [];
    }

    public class ItemPedidoCompraDto
    {
        [Range(1, int.MaxValue, ErrorMessage = "A matéria-prima deve ser informada!")]
        public int MateriaPrimaId { get; set; }

        [Range(0.001, double.MaxValue, ErrorMessage = "A quantidade deve ser maior que zero!")]
        public decimal Quantidade { get; set; }

        [Range(0.01, double.MaxValue, ErrorMessage = "O custo unitário deve ser maior que zero!")]
        public decimal CustoUnitario { get; set; }
    }

    public class PedidoCompraUpdateDto
    {
        [Required(ErrorMessage = "A data deve ser informada!")]
        public DateOnly DataPedido { get; set; }

        public DateOnly? DataEntrega { get; set; }

        [Required(ErrorMessage = "O status do pedido deve ser informado!")]
        [EnumDataType(typeof(Status))]
        public Status? Status { get; set; }

        [Required(ErrorMessage = "O fornecedor deve ser informado!")]
        [Range(1, int.MaxValue)]
        public int FornecedorId { get; set; }

        [Required(ErrorMessage = "O funcionário deve ser informado!")]
        [Range(1, int.MaxValue)]
        public int FuncionarioId { get; set; }
        [EnumDataType(typeof(TipoPagamento))]
        public TipoPagamento? FormaPagamento { get; set; }
        [Range(1, 120)]
        public int Parcelas { get; set; } = 1;
    }
}
