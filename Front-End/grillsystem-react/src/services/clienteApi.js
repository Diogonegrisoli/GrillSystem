const CHAVE_TOKEN = 'imperiosys.token'
const URL_BASE_API = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

export function obterToken() {
  return localStorage.getItem(CHAVE_TOKEN)
}

export function definirToken(token) {
  if (token) localStorage.setItem(CHAVE_TOKEN, token)
  else localStorage.removeItem(CHAVE_TOKEN)
}

function extrairMensagem(conteudo, status) {
  if (conteudo?.mensagem) return conteudo.mensagem
  if (conteudo?.detail) return conteudo.detail
  if (conteudo?.title && !conteudo?.errors) return conteudo.title
  if (conteudo?.errors) return Object.values(conteudo.errors).flat().join(' ')
  return `Não foi possível concluir a operação (${status}).`
}

export async function requisicao(caminho, opcoes = {}) {
  const token = obterToken()
  const resposta = await fetch(`${URL_BASE_API}${caminho}`, {
    ...opcoes,
    headers: {
      ...(opcoes.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opcoes.headers,
    },
  })

  const tipoConteudo = resposta.headers.get('content-type') || ''
  const conteudo = tipoConteudo.includes('application/json')
    ? await resposta.json()
    : null

  if (!resposta.ok) {
    if (resposta.status === 401 && token) {
      definirToken(null)
      window.dispatchEvent(new Event('imperiosys:unauthorized'))
    }
    throw new Error(extrairMensagem(conteudo, resposta.status))
  }

  return conteudo
}

export const requisicoes = {
  get: (caminho) => requisicao(caminho),
  post: (caminho, corpo) => requisicao(caminho, { method: 'POST', body: JSON.stringify(corpo) }),
  put: (caminho, corpo) => requisicao(caminho, { method: 'PUT', body: JSON.stringify(corpo) }),
  delete: (caminho, corpo) => requisicao(caminho, {
    method: 'DELETE',
    ...(corpo ? { body: JSON.stringify(corpo) } : {}),
  }),
}

export async function listarPaginado(caminho, pagina = 1, tamanhoPagina = 20) {
  const separador = caminho.includes('?') ? '&' : '?'
  return requisicoes.get(`${caminho}${separador}Pagina=${pagina}&TamanhoPagina=${tamanhoPagina}`)
}

export async function listarTodos(caminho) {
  const itens = []
  let pagina = 1
  let totalPaginas = 1
  do {
    const resultado = await listarPaginado(caminho, pagina, 100)
    itens.push(...(resultado.itens || []))
    totalPaginas = Math.max(resultado.totalPaginas || 1, 1)
    pagina += 1
  } while (pagina <= totalPaginas)
  return itens
}
