using GrillSystem.Models;
using System.ComponentModel.DataAnnotations;

namespace GrillSystem.Dto
{
    public class PedidoVendaDto
    {
        [Required(ErrorMessage = "É necessário informar a data do pedido!")]
        public DateOnly DataPedido { get; set; }
        [Required(ErrorMessage = "É necessário inoformar a data da entrega!")]
        public DateOnly DataEntrega { get; set; }
        [Required(ErrorMessage = "É necessário informar o cliente!")]
        [Range(1, int.MaxValue)]
        public int ClienteId { get; set; }
        [Range(1, int.MaxValue)]
        public int? FuncionarioId { get; set; }
        [EnumDataType(typeof(TipoPagamentoReceber))]
        public TipoPagamentoReceber? FormaPagamento { get; set; }
        [Range(0, double.MaxValue)]
        public decimal Desconto { get; set; }
        [Range(1, 120)]
        public int Parcelas { get; set; } = 1;

        [Required(ErrorMessage = "Inclua ao menos um produto na venda.")]
        [MinLength(1, ErrorMessage = "Inclua ao menos um produto na venda.")]
        public List<ItemPedidoVendaDto> Itens { get; set; } = [];
    }

    public class ItemPedidoVendaDto
    {
        [Range(1, int.MaxValue, ErrorMessage = "O produto deve ser informado!")]
        public int ProdutoId { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "A quantidade deve ser maior que zero!")]
        public int Quantidade { get; set; }
    }


    public class PedidoVendaUpdateDto
    {
        [Required(ErrorMessage = "É necessário informar a data do pedido!")]
        public DateOnly DataPedido { get; set; }
        [Required(ErrorMessage = "É necessário inoformar a data da entrega!")]
        public DateOnly DataEntrega { get; set; }
        [Required(ErrorMessage = "O status do pedido deve ser informado!")]
        [EnumDataType(typeof(StatusPedido))]
        public StatusPedido? Status { get; set; }
        [Required(ErrorMessage = "É necessário informar o cliente!")]
        [Range(1, int.MaxValue)]
        public int ClienteId { get; set; }
        [Range(1, int.MaxValue)]
        public int? FuncionarioId { get; set; }
        [EnumDataType(typeof(TipoPagamentoReceber))]
        public TipoPagamentoReceber? FormaPagamento { get; set; }
        [Range(0, double.MaxValue)]
        public decimal Desconto { get; set; }
        [Range(1, 120)]
        public int Parcelas { get; set; } = 1;
    }
}
