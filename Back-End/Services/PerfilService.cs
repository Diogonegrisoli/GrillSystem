using GrillSystem.Dto;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;

namespace GrillSystem.Services;

public sealed class PerfilService(RoleManager<IdentityRole<int>> roleManager)
{
    public const string TipoClaimTela = "tela";
    private const string TipoClaimPermissoesConfiguradas = "telas_configuradas";
    public static readonly string[] Telas =
    [
        "dashboard", "clientes", "fornecedores", "funcionarios", "usuarios", "perfis",
        "materias", "produtos", "compras", "vendas", "producao", "estoque", "caixa",
        "pagar", "receber", "categorias", "enderecos", "relatorios"
    ];
    private static readonly IReadOnlyDictionary<string, string[]> PermissoesPadrao =
        new Dictionary<string, string[]>(StringComparer.OrdinalIgnoreCase)
        {
            ["Administrador"] = Telas,
            ["Gerente"] = Telas.Except(["usuarios", "perfis"]).ToArray(),
            ["Operador"] = ["dashboard", "clientes", "fornecedores", "materias", "produtos", "estoque", "enderecos", "relatorios"],
            ["Mestre de Produção"] = ["dashboard", "materias", "produtos", "producao", "estoque", "relatorios"],
            ["Financeiro"] = ["dashboard", "caixa", "pagar", "receber", "categorias", "relatorios"],
            ["Vendedor"] = ["dashboard", "clientes", "produtos", "vendas", "receber", "relatorios"],
            ["Comprador"] = ["dashboard", "fornecedores", "materias", "compras", "pagar", "relatorios"]
        };

    public async Task<IReadOnlyCollection<PerfilResponseDto>> Listar()
    {
        var resultado = new List<PerfilResponseDto>();
        var perfis = await roleManager.Roles
            .AsNoTracking()
            .OrderBy(x => x.Name)
            .ToListAsync();
        foreach (var perfil in perfis)
            resultado.Add(await Mapear(perfil));
        return resultado;
    }

    public async Task<PerfilResponseDto> Obter(int id) =>
        await Mapear(await roleManager.FindByIdAsync(id.ToString())
            ?? throw new KeyNotFoundException($"Perfil {id} não encontrado."));

    public async Task<PerfilResponseDto> Criar(PerfilDto dto)
    {
        Validar(dto);
        var perfil = new IdentityRole<int>(dto.Nome.Trim());
        Garantir(await roleManager.CreateAsync(perfil));
        await SubstituirPermissoes(perfil, dto.Permissoes);
        return await Mapear(perfil);
    }

    public async Task<PerfilResponseDto> Atualizar(int id, PerfilDto dto)
    {
        Validar(dto);
        var perfil = await roleManager.FindByIdAsync(id.ToString())
            ?? throw new KeyNotFoundException($"Perfil {id} não encontrado.");
        perfil.Name = dto.Nome.Trim();
        Garantir(await roleManager.UpdateAsync(perfil));
        await SubstituirPermissoes(perfil, dto.Permissoes);
        return await Mapear(perfil);
    }

    public async Task Excluir(int id)
    {
        var perfil = await roleManager.FindByIdAsync(id.ToString())
            ?? throw new KeyNotFoundException($"Perfil {id} não encontrado.");
        if (id <= 7) throw new ValidationException("Os perfis padrão do sistema não podem ser excluídos.");
        Garantir(await roleManager.DeleteAsync(perfil));
    }

    public async Task<IReadOnlyCollection<string>> PermissoesDosPerfis(IEnumerable<string> nomes)
    {
        var permissoes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (string nome in nomes)
        {
            var perfil = await roleManager.FindByNameAsync(nome);
            if (perfil is null) continue;
            foreach (string tela in await ObterPermissoes(perfil)) permissoes.Add(tela);
        }
        return permissoes.ToArray();
    }

    private async Task<PerfilResponseDto> Mapear(IdentityRole<int> perfil)
    {
        var permissoes = (await ObterPermissoes(perfil)).OrderBy(x => x).ToArray();
        return new PerfilResponseDto(perfil.Id, perfil.Name ?? string.Empty, permissoes);
    }

    private async Task<IReadOnlyCollection<string>> ObterPermissoes(IdentityRole<int> perfil)
    {
        var claims = await roleManager.GetClaimsAsync(perfil);
        var configuradas = claims.Where(x => x.Type == TipoClaimTela).Select(x => x.Value).ToArray();
        return configuradas.Length > 0 || claims.Any(x => x.Type == TipoClaimPermissoesConfiguradas)
            ? configuradas : PermissoesPadrao.GetValueOrDefault(perfil.Name ?? string.Empty, []);
    }

    private async Task SubstituirPermissoes(IdentityRole<int> perfil, IEnumerable<string> permissoes)
    {
        foreach (var atual in (await roleManager.GetClaimsAsync(perfil))
                     .Where(x => x.Type is TipoClaimTela or TipoClaimPermissoesConfiguradas))
            Garantir(await roleManager.RemoveClaimAsync(perfil, atual));
        Garantir(await roleManager.AddClaimAsync(
            perfil, new Claim(TipoClaimPermissoesConfiguradas, "true")));
        foreach (string tela in permissoes.Distinct(StringComparer.OrdinalIgnoreCase))
            Garantir(await roleManager.AddClaimAsync(perfil, new Claim(TipoClaimTela, tela)));
    }

    private static void Validar(PerfilDto dto)
    {
        var invalidas = dto.Permissoes.Except(Telas, StringComparer.OrdinalIgnoreCase).ToArray();
        if (invalidas.Length > 0) throw new ValidationException($"Telas inválidas: {string.Join(", ", invalidas)}.");
    }

    private static void Garantir(IdentityResult resultado)
    {
        if (!resultado.Succeeded)
            throw new ValidationException(string.Join(" ", resultado.Errors.Select(x => x.Description)));
    }
}
