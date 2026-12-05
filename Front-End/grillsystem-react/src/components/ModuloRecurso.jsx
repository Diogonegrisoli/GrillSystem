import { modulos } from '../config/modulos'
import FormularioRecurso from './FormularioRecurso'
import ListaRecursos from './ListaRecursos'

export default function ModuloRecurso({ chaveModulo, acao, usuario, aoNavegar, notificar }) {
  const configuracao = modulos[chaveModulo]

  if (acao === 'novo') {
    return <FormularioRecurso chaveModulo={chaveModulo} configuracao={configuracao} usuario={usuario} aoNavegar={aoNavegar} notificar={notificar} />
  }

  return <ListaRecursos chaveModulo={chaveModulo} configuracao={configuracao} notificar={notificar} aoNavegar={aoNavegar} />
}
