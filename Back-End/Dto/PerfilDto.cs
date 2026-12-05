using System.ComponentModel.DataAnnotations;

namespace GrillSystem.Dto;

public sealed class PerfilDto
{
    [Required, MaxLength(80)] public string Nome { get; set; } = string.Empty;
    [MinLength(1, ErrorMessage = "Selecione ao menos uma tela.")]
    public IReadOnlyCollection<string> Permissoes { get; set; } = [];
}

public sealed record PerfilResponseDto(int Id, string Nome, IReadOnlyCollection<string> Permissoes);
