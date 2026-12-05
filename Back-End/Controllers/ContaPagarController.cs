using GrillSystem.Dto;
using GrillSystem.Models;
using GrillSystem.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace GrillSystem.Controllers
{
    [Route("/conta-pagar")]
    [ApiController]
    public class ContaPagarController : ControllerBase
    {
        private readonly ContaPagarService _service;
        public ContaPagarController(ContaPagarService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<ResultadoPaginadoDto<ContaPagar>> Get(
            [FromQuery] PaginacaoDto paginacao,
            CancellationToken cancellationToken)
        {
            try
            {
                return await _service.ListAll(paginacao, cancellationToken);
            }
            catch (Exception)
            {
                throw;
            }
        }

        [HttpGet("{id}")]
        public async Task<ContaPagar> GetId(int id)
        {
            try
            {
                return await _service.GetId(id);
            }
            catch (Exception)
            {
                throw;
            }
        }

        [HttpPost]
        public async Task<ActionResult<ContaPagar>> Create([FromBody] ContaPagarDto data)
        {
            try
            {
                return await _service.Create(data);
            }
            catch (Exception)
            {
                throw;
            }
        }

        [HttpPut("{id}")]
        public async Task<ActionResult<ContaPagar>> Update(int id, ContaPagarUpdateDto data)
        {
            try
            {
                return await _service.Update(id, data);
            }
            catch (Exception)
            {
                throw;
            }
        }

        [HttpPost("{id:int}/concluir")]
        public async Task<IActionResult> Concluir(
            int id, [FromBody] BaixaContaDto baixa, CancellationToken cancellationToken)
        {
            await _service.Concluir(id, baixa, cancellationToken);
            return NoContent();
        }

        [Authorize(Policy = Politicas.GerenciarSistema)]
        [HttpDelete("{id}")]
        public async Task<ActionResult<ContaPagar>> Delete(int id)
        {
            try
            {
                return await _service.Delete(id);
            }
            catch (Exception)
            {
                throw;
            }
        }
    }
}
