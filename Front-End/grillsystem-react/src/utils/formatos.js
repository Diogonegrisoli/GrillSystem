export const somenteDigitos = (valor = '') => String(valor).replace(/\D/g, '')

export function aplicarMascara(nome, valor = '') {
  const digitos = somenteDigitos(valor)
  if (nome === 'cpf') {
    return digitos.slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
  }
  if (nome === 'cnpj') {
    return digitos.slice(0, 14).replace(/(\d{2})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2')
  }
  if (nome === 'cpfCnpj') return aplicarMascara(digitos.length <= 11 ? 'cpf' : 'cnpj', digitos)
  if (nome === 'cep') return digitos.slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2')
  if (nome === 'telefone' || nome === 'celular') {
    const limite = digitos.slice(0, 11)
    return limite.length <= 10
      ? limite.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2')
      : limite.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2')
  }
  return valor
}

export const campoComMascara = (nome) => ['cpf', 'cnpj', 'cpfCnpj', 'telefone', 'celular', 'cep'].includes(nome)

export function normalizarCampo(nome, valor) {
  return campoComMascara(nome) ? somenteDigitos(valor) : valor
}
