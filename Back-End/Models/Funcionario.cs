using System.ComponentModel.DataAnnotations;

namespace GrillSystem.Models
{
    public class Funcionario
    {
        public ICollection<Endereco> Enderecos { get; set; } = new List<Endereco>();
        public int Id { get; set; }
        public string Nome { get; set; } = string.Empty;
        public string Cpf { get; set; } = string.Empty;
        public string Celular { get; set; } = string.Empty;
        public StatusFuncionario Status { get; set; }

        public Funcionario() { }

        public Funcionario(string nome, string cpf, string celular = "")
        {
            Nome = nome;
            Cpf = cpf;
            Celular = celular;
            Status = StatusFuncionario.Ativo;
        }
    }

    public enum StatusFuncionario
    {
        Ativo,
        Inativo
    }
}
