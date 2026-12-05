using GrillSystem.Authorization;
using GrillSystem.Dto;
using GrillSystem.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GrillSystem.Controllers;

[ApiController, Route("/perfil"), Authorize(Policy = Politicas.GerenciarUsuarios)]
public sealed class PerfilController(PerfilService service) : ControllerBase
{
    [HttpGet] public async Task<ActionResult<IReadOnlyCollection<PerfilResponseDto>>> Get() => Ok(await service.Listar());
    [HttpGet("{id:int}")] public async Task<ActionResult<PerfilResponseDto>> Get(int id) => Ok(await service.Obter(id));
    [HttpPost] public async Task<ActionResult<PerfilResponseDto>> Post(PerfilDto dto)
    {
        var criado = await service.Criar(dto);
        return CreatedAtAction(nameof(Get), new { id = criado.Id }, criado);
    }
    [HttpPut("{id:int}")] public async Task<ActionResult<PerfilResponseDto>> Put(int id, PerfilDto dto) => Ok(await service.Atualizar(id, dto));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id) { await service.Excluir(id); return NoContent(); }
}
