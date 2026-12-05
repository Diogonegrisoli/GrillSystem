const opcoesSituacao = [
  { value: 0, label: 'Ativo' },
  { value: 1, label: 'Inativo' },
]

export const opcoesUnidade = [
  'Grama', 'Quilograma', 'Tonelada', 'Centímetro', 'Centímetro quadrado',
  'Centímetro cúbico', 'Metro', 'Metro quadrado', 'Metro cúbico', 'Mililitro',
  'Litro', 'Unidade', 'Caixa', 'Pacote',
].map((rotulo, valor) => ({ value: valor, label: rotulo }))

const opcoesPagamento = [
  { value: 0, label: 'Débito' }, { value: 1, label: 'Crédito' },
  { value: 2, label: 'Pix' }, { value: 3, label: 'Dinheiro' },
]
const opcoesRecebimento = [
  { value: 0, label: 'Pix' }, { value: 1, label: 'Dinheiro' },
  { value: 2, label: 'Crédito' }, { value: 3, label: 'Débito' },
  { value: 4, label: 'Boleto' },
]

const criarCampo = (nome, rotulo, tipo = 'text', adicionais = {}) => ({ name: nome, label: rotulo, type: tipo, ...adicionais })
const colunaSituacao = { key: 'situacao', label: 'Situação', format: 'active' }

export const modulos = {
  clientes: {
    title: 'Consultar Clientes', singular: 'Cliente', endpoint: '/cliente', icon: 'users',
    addressOwner: 0, addressRequired: false,
    searchKeys: ['nome', 'cpfCnpj', 'email'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'nome', label: 'Nome' },
      { key: 'cpfCnpj', label: 'CPF/CNPJ', format: 'document' },
      { key: 'tipo', label: 'Tipo', options: ['Física', 'Jurídica'] },
      { key: 'telefone', label: 'Telefone' }, colunaSituacao,
    ],
    fields: [
      criarCampo('tipo', 'Tipo de pessoa', 'select', { required: true, options: [{ value: 0, label: 'Pessoa física' }, { value: 1, label: 'Pessoa jurídica' }] }),
      criarCampo('nome', 'Nome completo', 'text', { required: true, disabledWhen: (formulario) => Number(formulario.tipo) === 1 }),
      criarCampo('razaoSocial', 'Razão social', 'text', { required: true, disabledWhen: (formulario) => Number(formulario.tipo) === 0 }),
      criarCampo('nomeFantasia', 'Nome fantasia', 'text', { disabledWhen: (formulario) => Number(formulario.tipo) === 0 }),
      criarCampo('cpfCnpj', 'CPF / CNPJ', 'text', { required: true }),
      criarCampo('dataNascimento', 'Data de nascimento', 'date', { disabledWhen: (formulario) => Number(formulario.tipo) === 1 }),
      criarCampo('telefone', 'Telefone', 'tel'), criarCampo('celular', 'Celular', 'tel'),
      criarCampo('email', 'E-mail', 'email'),
      criarCampo('observacoes', 'Observações', 'textarea'),
    ],
    editFields: [
      criarCampo('nome', 'Nome / razão social', 'text', { required: true }),
      criarCampo('nomeFantasia', 'Nome fantasia'), criarCampo('dataNascimento', 'Data de nascimento', 'date'),
      criarCampo('telefone', 'Telefone', 'tel'), criarCampo('celular', 'Celular', 'tel'),
      criarCampo('email', 'E-mail', 'email'),
      criarCampo('situacao', 'Situação', 'select', { options: opcoesSituacao }),
      criarCampo('observacoes', 'Observações', 'textarea'),
    ],
  },
  fornecedores: {
    title: 'Consultar Fornecedores', singular: 'Fornecedor', endpoint: '/fornecedor', icon: 'handshake',
    addressOwner: 1, addressRequired: false,
    searchKeys: ['razaoSocial', 'nomeFantasia', 'cnpj'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'razaoSocial', label: 'Razão social' },
      { key: 'nomeFantasia', label: 'Nome fantasia' }, { key: 'cnpj', label: 'CNPJ', format: 'document' },
      { key: 'celular', label: 'Celular' }, colunaSituacao,
    ],
    fields: [
      criarCampo('razaoSocial', 'Razão social', 'text', { required: true }),
      criarCampo('nomeFantasia', 'Nome fantasia', 'text', { required: true }),
      criarCampo('cnpj', 'CNPJ', 'text', { required: true, createOnly: true }),
      criarCampo('email', 'E-mail', 'email'), criarCampo('celular', 'Celular', 'tel'),
      criarCampo('contrato', 'Contrato'),
    ],
    editFields: [
      criarCampo('razaoSocial', 'Razão social', 'text', { required: true }), criarCampo('nomeFantasia', 'Nome fantasia', 'text', { required: true }),
      criarCampo('email', 'E-mail', 'email'), criarCampo('celular', 'Celular', 'tel'), criarCampo('contrato', 'Contrato'),
      criarCampo('situacao', 'Situação', 'select', { options: opcoesSituacao }),
    ],
  },
  funcionarios: {
    title: 'Consultar Funcionários', singular: 'Funcionário', endpoint: '/funcionario', icon: 'badge',
    addressOwner: 2,
    searchKeys: ['nome', 'cpf'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'nome', label: 'Nome' },
      { key: 'cpf', label: 'CPF', format: 'document' }, { key: 'celular', label: 'Celular' }, { key: 'status', label: 'Situação', format: 'active' },
    ],
    fields: [criarCampo('nome', 'Nome completo', 'text', { required: true }), criarCampo('cpf', 'CPF', 'text', { required: true }), criarCampo('celular', 'Celular', 'tel')],
  },
  usuarios: {
    title: 'Consultar Usuários', singular: 'Usuário', endpoint: '/usuario', icon: 'shield', adminOnly: true,
    searchKeys: ['email', 'nomeFuncionario'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'nomeFuncionario', label: 'Funcionário' },
      { key: 'email', label: 'Login' }, { key: 'perfis', label: 'Perfil', format: 'array' },
      { key: 'bloqueado', label: 'Acesso', format: 'blocked' },
    ],
    fields: [
      criarCampo('email', 'E-mail', 'email', { required: true }), criarCampo('senha', 'Senha', 'password', { required: true }),
      criarCampo('funcionarioId', 'Funcionário', 'lookup', { endpoint: '/funcionario', optionLabel: 'nome', required: true, createOnly: true }),
      criarCampo('perfil', 'Perfil', 'remoteSelect', { required: true, endpoint: '/perfil', optionLabel: 'nome', optionValue: 'nome' }),
    ],
    editFields: [
      criarCampo('email', 'E-mail', 'email', { required: true }), criarCampo('senha', 'Nova senha', 'password'),
      criarCampo('perfil', 'Perfil', 'remoteSelect', { required: true, endpoint: '/perfil', optionLabel: 'nome', optionValue: 'nome' }),
      criarCampo('bloqueado', 'Bloqueado', 'checkbox'),
    ],
  },
  materias: {
    title: 'Consultar Matérias-primas', singular: 'Matéria-prima', endpoint: '/materia-prima', icon: 'materials',
    searchKeys: ['descricao'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'descricao', label: 'Descrição' },
      { key: 'quantidade', label: 'Estoque', format: 'decimal' },
      { key: 'quantidadeMinima', label: 'Mínimo', format: 'decimal' },
      { key: 'unidadeMedida', label: 'Unidade', options: opcoesUnidade.map(opcao => opcao.label) }, colunaSituacao,
    ],
    fields: [
      criarCampo('descricao', 'Descrição', 'text', { required: true }),
      criarCampo('quantidade', 'Estoque atual', 'number', { required: true, min: '0', step: '0.001' }),
      criarCampo('quantidadeMinima', 'Quantidade mínima', 'number', { required: true, step: '0.001' }),
      criarCampo('unidadeMedida', 'Unidade de medida', 'select', { required: true, options: opcoesUnidade }),
      criarCampo('observacoes', 'Observações', 'textarea'),
    ],
    editFields: [
      criarCampo('descricao', 'Descrição', 'text', { required: true }), criarCampo('quantidade', 'Estoque atual', 'number', { required: true, min: '0', step: '0.001' }),
      criarCampo('quantidadeMinima', 'Quantidade mínima', 'number', { required: true, step: '0.001' }), criarCampo('unidadeMedida', 'Unidade de medida', 'select', { required: true, options: opcoesUnidade }),
      criarCampo('situacao', 'Situação', 'select', { options: opcoesSituacao }), criarCampo('observacoes', 'Observações', 'textarea'),
    ],
  },
  produtos: {
    title: 'Consultar Produtos', singular: 'Produto', endpoint: '/produto', icon: 'box',
    repeater: 'composicoes',
    searchKeys: ['descricao'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'descricao', label: 'Descrição' },
      { key: 'preco', label: 'Preço', format: 'currency' }, { key: 'quantidade', label: 'Estoque' },
      { key: 'estoqueMinimo', label: 'Mínimo' }, colunaSituacao,
    ],
    fields: [
      criarCampo('descricao', 'Descrição', 'text', { required: true }),
      criarCampo('preco', 'Preço unitário', 'number', { required: true, step: '0.01' }),
      criarCampo('quantidade', 'Estoque atual', 'number', { required: true, min: 0 }),
      criarCampo('estoqueMinimo', 'Estoque mínimo', 'number', { required: true }),
    ],
    editFields: [
      criarCampo('descricao', 'Descrição', 'text', { required: true }), criarCampo('preco', 'Preço unitário', 'number', { required: true, step: '0.01' }),
      criarCampo('quantidade', 'Estoque atual', 'number', { required: true, min: 0 }), criarCampo('estoqueMinimo', 'Estoque mínimo', 'number', { required: true }),
      criarCampo('situacao', 'Situação', 'select', { options: opcoesSituacao }),
    ],
  },
  composicoes: {
    title: 'Composição dos Produtos', singular: 'Item da composição', endpoint: '/produto-materia-prima', icon: 'materials',
    repeater: 'composicoes',
    searchKeys: ['id', 'produtoId', 'materiaPrimaId'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'produtoId', label: 'Produto' },
      { key: 'materiaPrimaId', label: 'Matéria-prima' },
      { key: 'quantidadeNecessaria', label: 'Quantidade necessária', format: 'decimal' },
    ],
    fields: [
      criarCampo('produtoId', 'Produto', 'lookup', { endpoint: '/produto', optionLabel: 'descricao', required: true }),
    ],
  },
  compras: {
    title: 'Pedidos de Compra', singular: 'Pedido de compra', endpoint: '/pedido-compra', icon: 'cart',
    repeater: 'compras',
    searchKeys: ['id', 'fornecedorId'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'dataPedido', label: 'Pedido', format: 'date' },
      { key: 'dataEntrega', label: 'Entrega', format: 'date' }, { key: 'fornecedorId', label: 'Fornecedor' },
      { key: 'valorTotal', label: 'Total', format: 'currency' },
      { key: 'status', label: 'Situação', options: ['Entregue', 'Em andamento', 'Solicitado', 'Pendente'], format: 'status' },
    ],
    fields: [
      criarCampo('dataPedido', 'Data do pedido', 'date', { required: true }), criarCampo('dataEntrega', 'Data de entrega', 'date'),
      criarCampo('fornecedorId', 'Fornecedor', 'lookup', { endpoint: '/fornecedor', optionLabel: 'nomeFantasia', required: true }),
      criarCampo('funcionarioId', 'Funcionário', 'lookup', { endpoint: '/funcionario', optionLabel: 'nome', required: true }),
      criarCampo('formaPagamento', 'Forma de pagamento', 'select', { options: opcoesPagamento, required: true }),
      criarCampo('parcelas', 'Parcelas', 'number', { required: true, default: 1, min: 1, max: 120 }),
    ],
    editExtra: [criarCampo('status', 'Situação', 'select', { options: [{ value: 3, label: 'Pendente' }, { value: 2, label: 'Solicitado' }, { value: 1, label: 'Em andamento' }, { value: 0, label: 'Entregue' }], required: true })],
  },
  vendas: {
    title: 'Consultar Vendas', singular: 'Pedido de venda', endpoint: '/pedido-venda', icon: 'sale',
    repeater: 'vendas',
    searchKeys: ['id', 'clienteId', 'produtosResumo'],
    listRelation: { endpoint: '/produto-pedido-venda', ownerKey: 'pedidoVendaId', targetEndpoint: '/produto', targetKey: 'produtoId', summaryField: 'produtosResumo', quantityField: 'quantidadeVendida', includeQuantity: true },
    columns: [
      { key: 'id', label: 'Código' }, { key: 'dataPedido', label: 'Pedido', format: 'date' },
      { key: 'dataEntrega', label: 'Entrega', format: 'date' }, { key: 'clienteId', label: 'Cliente' },
      { key: 'produtosResumo', label: 'Produto(s)' }, { key: 'quantidadeVendida', label: 'Quantidade' },
      { key: 'valorTotal', label: 'Total', format: 'currency' },
      { key: 'status', label: 'Situação', options: ['Pendente', 'Em produção', 'Enviado', 'Entregue', 'Cancelado'], format: 'status' },
    ],
    fields: [
      criarCampo('dataPedido', 'Data do pedido', 'date', { required: true }), criarCampo('dataEntrega', 'Data de entrega', 'date', { required: true }),
      criarCampo('clienteId', 'Cliente', 'lookup', { endpoint: '/cliente', optionLabel: 'nome', required: true }),
      criarCampo('funcionarioId', 'Vendedor', 'lookup', { endpoint: '/funcionario', optionLabel: 'nome', nullable: true }),
      criarCampo('formaPagamento', 'Forma de pagamento', 'select', { options: opcoesRecebimento, required: true }),
      criarCampo('parcelas', 'Parcelas', 'number', { required: true, default: 1, min: 1, max: 120 }),
      criarCampo('desconto', 'Desconto', 'number', { step: '0.01' }),
    ],
    editExtra: [criarCampo('status', 'Situação', 'select', { options: ['Pendente', 'Em produção', 'Enviado', 'Entregue', 'Cancelado'].map((rotulo, valor) => ({ value: valor, label: rotulo })), required: true })],
  },
  itensVenda: {
    title: 'Itens dos Pedidos de Venda', singular: 'Item de venda', endpoint: '/produto-pedido-venda', icon: 'sale',
    searchKeys: ['id', 'pedidoVendaId', 'produtoId'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'pedidoVendaId', label: 'Pedido' },
      { key: 'produtoId', label: 'Produto' }, { key: 'quantidade', label: 'Quantidade' },
      { key: 'precoUnitario', label: 'Preço unitário', format: 'currency' },
    ],
    fields: [
      criarCampo('pedidoVendaId', 'Pedido de venda', 'lookup', { endpoint: '/pedido-venda', optionLabel: 'id', required: true }),
      criarCampo('produtoId', 'Produto', 'lookup', { endpoint: '/produto', optionLabel: 'descricao', required: true }),
      criarCampo('quantidade', 'Quantidade', 'number', { required: true, min: 1 }),
    ],
  },
  itensCompra: {
    title: 'Itens dos Pedidos de Compra', singular: 'Item de compra', endpoint: '/pedido-compra-materia-prima', icon: 'cart',
    searchKeys: ['id', 'pedidoCompraId', 'materiaPrimaId'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'pedidoCompraId', label: 'Pedido' },
      { key: 'materiaPrimaId', label: 'Matéria-prima' }, { key: 'quantidade', label: 'Quantidade', format: 'decimal' },
      { key: 'custoUnitario', label: 'Custo unitário', format: 'currency' },
    ],
    fields: [
      criarCampo('pedidoCompraId', 'Pedido de compra', 'lookup', { endpoint: '/pedido-compra', optionLabel: 'id', required: true }),
      criarCampo('materiaPrimaId', 'Matéria-prima', 'lookup', { endpoint: '/materia-prima', optionLabel: 'descricao', required: true }),
      criarCampo('quantidade', 'Quantidade', 'number', { required: true, min: '0.001', step: '0.001' }),
      criarCampo('custoUnitario', 'Custo unitário', 'number', { required: true, min: '0.01', step: '0.01' }),
    ],
  },
  producao: {
    title: 'Ordens de Produção', singular: 'Ordem de produção', endpoint: '/ordem-producao', icon: 'factory',
    repeater: 'producao',
    editRelation: { endpoint: '/produto-ordem-producao', ownerKey: 'ordemProducaoId', field: 'produtosResumo' },
    searchKeys: ['id'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'dataInicio', label: 'Início', format: 'date' },
      { key: 'dataFim', label: 'Fim', format: 'date' }, { key: 'quantidade', label: 'Quantidade' },
      { key: 'tipo', label: 'Tipo', options: ['Puxada', 'Empurrada'] },
      { key: 'status', label: 'Situação', options: ['Pendente', 'Em andamento', 'Finalizada'], format: 'status' },
    ],
    fields: [
      criarCampo('dataInicio', 'Data inicial', 'date', { required: true }),
      criarCampo('tipo', 'Tipo da ordem', 'select', { required: true, default: 1, options: [{ value: 1, label: 'Empurrada' }] }),
    ],
    editFields: [
      criarCampo('produtosResumo', 'Produto(s) a produzir', 'text', { readOnly: true, presentationOnly: true, wide: true }),
      criarCampo('quantidade', 'Quantidade total', 'number', { required: true, readOnly: true }),
      criarCampo('dataInicio', 'Data inicial', 'date', { required: true }),
      criarCampo('tipo', 'Tipo da ordem', 'select', { required: true, options: [{ value: 0, label: 'Puxada' }, { value: 1, label: 'Empurrada' }] }),
    ],
    editExtra: [criarCampo('status', 'Situação', 'select', { options: ['Pendente', 'Em andamento', 'Finalizado'].map((rotulo, valor) => ({ value: valor, label: rotulo })), required: true })],
    actions: [{
      label: 'Finalizar ordem', icon: 'save', path: (registro) => `/ordem-producao/${registro.id}/finalizar`,
      visible: (registro) => Number(registro.status) === 1,
      confirm: 'A finalização consumirá as matérias-primas da composição e adicionará a quantidade produzida ao estoque. Esta operação não pode ser desfeita.',
      success: 'Ordem finalizada e estoques atualizados com sucesso.',
    }],
  },
  itensProducao: {
    title: 'Produtos das Ordens', singular: 'Produto da ordem', endpoint: '/produto-ordem-producao', icon: 'factory',
    searchKeys: ['id', 'ordemProducaoId', 'produtoId'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'ordemProducaoId', label: 'Ordem' },
      { key: 'produtoId', label: 'Produto' },
    ],
    fields: [
      criarCampo('ordemProducaoId', 'Ordem de produção', 'lookup', { endpoint: '/ordem-producao', optionLabel: 'id', required: true }),
      criarCampo('produtoId', 'Produto', 'lookup', { endpoint: '/produto', optionLabel: 'descricao', required: true }),
    ],
  },
  estoque: {
    title: 'Movimentações de Estoque', singular: 'Movimentação', endpoint: '/movimentacao-estoque', icon: 'stock',
    searchKeys: ['referencia', 'materiaPrimaId'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'data', label: 'Data', format: 'date' },
      { key: 'tipo', label: 'Tipo', options: ['', 'Entrada', 'Saída'], format: 'status' },
      { key: 'materiaPrimaId', label: 'Matéria-prima' }, { key: 'quantidade', label: 'Quantidade', format: 'decimal' },
      { key: 'referencia', label: 'Referência' },
    ],
    fields: [
      criarCampo('tipo', 'Tipo de movimentação', 'select', { required: true, options: [{ value: 1, label: 'Entrada' }, { value: 2, label: 'Saída' }] }),
      criarCampo('materiaPrimaId', 'Matéria-prima', 'lookup', { endpoint: '/materia-prima', optionLabel: 'descricao', required: true }),
      criarCampo('quantidade', 'Quantidade', 'number', { step: '0.001', required: true }),
      criarCampo('custoUnitario', 'Custo unitário', 'number', { step: '0.01', required: true, disabledWhen: () => true }),
      criarCampo('data', 'Data', 'date', { required: true }), criarCampo('referencia', 'Referência', 'text', { required: true }),
      criarCampo('observacoes', 'Observações', 'textarea'),
    ],
  },
  pagar: {
    title: 'Controle de Contas a Pagar', singular: 'Conta a pagar', endpoint: '/conta-pagar', icon: 'payable',
    searchKeys: ['id', 'pedidoCompraId'],
    columns: [
      { key: 'id', label: 'Lançamento' }, { key: 'pedidoCompraId', label: 'Compra' },
      { key: 'dataEmissao', label: 'Emissão', format: 'date' }, { key: 'dataVencimento', label: 'Vencimento', format: 'date' },
      { key: 'valor', label: 'Valor', format: 'currency' },
      { key: 'parcelas', label: 'Parcelas', format: 'arrayCount' },
      { key: 'status', label: 'Situação', options: ['Concluído', 'Pendente', 'Cancelado'], format: 'status' },
    ],
    fields: [
      criarCampo('pedidoCompraId', 'Pedido de compra (opcional)', 'lookup', { endpoint: '/pedido-compra', optionLabel: 'id', nullable: true }),
      criarCampo('valor', 'Valor da despesa', 'number', { min: '0.01', step: '0.01', nullable: true, disabledWhen: (formulario) => Boolean(formulario.pedidoCompraId) }),
      criarCampo('tipoPagamento', 'Tipo de pagamento', 'select', { options: opcoesPagamento, required: true }),
      criarCampo('parcelas', 'Parcelas', 'number', { default: 1, min: 1, max: 120 }),
      criarCampo('categoriaFinanceiraId', 'Categoria da despesa', 'lookup', { endpoint: '/categoria-financeira', optionLabel: 'nome', nullable: true, disabledWhen: (formulario) => Boolean(formulario.pedidoCompraId) }),
      criarCampo('dataEmissao', 'Data de emissão', 'datetime-local', { required: true, createOnly: true }),
      criarCampo('dataVencimento', 'Primeiro vencimento', 'datetime-local', { required: true }),
      criarCampo('observacao', 'Observação', 'textarea'),
    ],
    editFields: [
      criarCampo('pedidoCompraId', 'Pedido de compra (opcional)', 'lookup', { endpoint: '/pedido-compra', optionLabel: 'id', nullable: true }),
      criarCampo('valor', 'Valor', 'number', { min: '0.01', step: '0.01', nullable: true }),
      criarCampo('tipoPagamento', 'Tipo de pagamento', 'select', { options: opcoesPagamento, required: true }),
      criarCampo('parcelas', 'Parcelas', 'number', { default: 1, min: 1, max: 120 }),
      criarCampo('categoriaFinanceiraId', 'Categoria da despesa', 'lookup', { endpoint: '/categoria-financeira', optionLabel: 'nome', nullable: true, disabledWhen: (formulario) => Boolean(formulario.pedidoCompraId) }),
      criarCampo('dataVencimento', 'Primeiro vencimento', 'datetime-local', { required: true }),
      criarCampo('status', 'Situação', 'select', { options: [{ value: 1, label: 'Pendente' }, { value: 2, label: 'Cancelado' }], required: true }),
      criarCampo('observacao', 'Observação', 'textarea'),
    ],
    actions: [{ label: 'Dar baixa', icon: 'save', path: (registro) => `/conta-pagar/${registro.id}/concluir`, requiresCashbox: true, visible: (registro) => Number(registro.status) === 1, confirm: 'Confirme o caixa que registrará a saída deste pagamento.', success: 'Conta a pagar concluída e saída registrada no caixa.' }],
  },
  receber: {
    title: 'Contas a Receber', singular: 'Conta a receber', endpoint: '/conta-receber', icon: 'receivable',
    searchKeys: ['id', 'pedidoVendaId'],
    columns: [
      { key: 'id', label: 'Lançamento' }, { key: 'pedidoVendaId', label: 'Venda' },
      { key: 'dataEmissao', label: 'Emissão', format: 'date' }, { key: 'dataVencimento', label: 'Vencimento', format: 'date' },
      { key: 'valor', label: 'Valor', format: 'currency' },
      { key: 'statusPagamento', label: 'Situação', options: ['Concluído', 'Pendente', 'Atrasado', 'Cancelado'], format: 'status' },
    ],
    fields: [
      criarCampo('pedidoVendaId', 'Pedido de venda', 'lookup', { endpoint: '/pedido-venda', optionLabel: 'id', required: true }),
      criarCampo('tipoPagamento', 'Tipo de pagamento', 'select', { options: opcoesRecebimento, required: true }),
      criarCampo('dataVencimento', 'Primeiro vencimento', 'date', { required: true }), criarCampo('observacao', 'Observação', 'textarea'),
    ],
    actions: [{ label: 'Dar baixa', icon: 'save', path: (registro) => `/conta-receber/${registro.id}/concluir`, requiresCashbox: true, visible: (registro) => [1, 2].includes(Number(registro.statusPagamento)), confirm: 'Confirme o caixa que registrará a entrada deste recebimento.', success: 'Conta a receber concluída e entrada registrada no caixa.' }],
  },
  enderecos: {
    title: 'Endereços', singular: 'Endereço', endpoint: '/endereco', icon: 'pin',
    searchKeys: ['logradouro', 'cidade', 'cep'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'logradouro', label: 'Logradouro' }, { key: 'numero', label: 'Número' },
      { key: 'bairro', label: 'Bairro' }, { key: 'cidade', label: 'Cidade' }, { key: 'estado', label: 'UF' },
    ],
    fields: [
      criarCampo('cep', 'CEP', 'text', { required: true }), criarCampo('logradouro', 'Logradouro', 'text', { required: true }),
      criarCampo('numero', 'Número', 'text', { required: true }), criarCampo('bairro', 'Bairro', 'text', { required: true }),
      criarCampo('cidade', 'Cidade', 'text', { required: true }), criarCampo('estado', 'UF', 'text', { required: true }),
    ],
  },
  caixa: {
    title: 'Controle de Caixa', singular: 'Caixa', endpoint: '/caixa', icon: 'cash', financeOnly: true,
    searchKeys: ['id', 'descricao'], canEdit: false, canDelete: false,
    columns: [
      { key: 'id', label: 'Código' }, { key: 'descricao', label: 'Descrição' },
      { key: 'tipo', label: 'Tipo', options: ['Físico', 'Bancário'] },
      { key: 'dataAbertura', label: 'Abertura', format: 'datetime' },
      { key: 'saldoInicial', label: 'Saldo inicial', format: 'currency' },
      { key: 'saldoFinal', label: 'Saldo atual', format: 'currency' },
      { key: 'situacao', label: 'Situação', options: ['Aberto', 'Fechado'], format: 'status' },
    ],
    fields: [
      criarCampo('descricao', 'Descrição', 'text'),
      criarCampo('tipo', 'Tipo de caixa', 'select', { options: [{ value: 0, label: 'Físico' }, { value: 1, label: 'Bancário' }], required: true }),
      criarCampo('saldoInicial', 'Saldo inicial', 'number', { step: '0.01', required: true }),
    ],
    actions: [{
      label: 'Fechar caixa', icon: 'save', path: (registro) => `/caixa/${registro.id}/fechar`,
      visible: (registro) => Number(registro.situacao) === 0,
      confirm: 'O caixa será fechado e não aceitará novas liquidações.',
      success: 'Caixa fechado com sucesso.',
    }],
  },
  categorias: {
    title: 'Categorias Financeiras', singular: 'Categoria', endpoint: '/categoria-financeira', icon: 'cash', financeOnly: true,
    searchKeys: ['id', 'nome'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'nome', label: 'Nome' },
      { key: 'tipo', label: 'Tipo', options: ['Receita', 'Despesa'], format: 'status' },
    ],
    fields: [
      criarCampo('nome', 'Nome', 'text', { required: true }),
      criarCampo('tipo', 'Tipo', 'select', { required: true, options: [{ value: 0, label: 'Receita' }, { value: 1, label: 'Despesa' }] }),
    ],
  },
  lancamentos: {
    title: 'Lançamentos Financeiros', singular: 'Lançamento', endpoint: '/lancamento', icon: 'receivable', financeOnly: true,
    searchKeys: ['id', 'descricao', 'categoriaFinanceiraId'],
    columns: [
      { key: 'id', label: 'Código' }, { key: 'data', label: 'Data', format: 'date' },
      { key: 'descricao', label: 'Descrição' }, { key: 'valor', label: 'Valor', format: 'currency' },
      { key: 'categoriaFinanceiraId', label: 'Categoria' },
    ],
    fields: [
      criarCampo('data', 'Data', 'date', { required: true }),
      criarCampo('valor', 'Valor', 'number', { required: true, min: '0.01', step: '0.01' }),
      criarCampo('categoriaFinanceiraId', 'Categoria', 'lookup', { endpoint: '/categoria-financeira', optionLabel: 'nome', required: true }),
      criarCampo('funcionarioId', 'Funcionário', 'lookup', { endpoint: '/funcionario', optionLabel: 'nome', required: true, hidden: true }),
      criarCampo('descricao', 'Descrição', 'textarea', { required: true }),
    ],
  },
}

export const navegacao = [
  { key: 'dashboard', label: 'Visão geral', icon: 'home' },
  { key: 'clientes', label: 'Clientes', icon: 'users' },
  { key: 'fornecedores', label: 'Fornecedores', icon: 'handshake' },
  { key: 'funcionarios', label: 'Funcionários', icon: 'badge' },
  { key: 'usuarios', label: 'Usuários', icon: 'shield', role: 'Administrador' },
  { key: 'perfis', label: 'Perfis e permissões', icon: 'shield', role: 'Administrador' },
  { key: 'materias', label: 'Matérias-primas', icon: 'materials' },
  { key: 'produtos', label: 'Produtos', icon: 'box' },
  { key: 'compras', label: 'Compras', icon: 'cart' },
  { key: 'vendas', label: 'Vendas', icon: 'sale' },
  { key: 'producao', label: 'Produção', icon: 'factory' },
  { key: 'estoque', label: 'Estoque', icon: 'stock' },
  { key: 'caixa', label: 'Caixa', icon: 'cash', roles: ['Administrador', 'Gerente', 'Financeiro'] },
  { key: 'pagar', label: 'Contas a pagar', icon: 'payable' },
  { key: 'receber', label: 'Contas a receber', icon: 'receivable' },
  { key: 'relatorios', label: 'Relatórios', icon: 'report' },
  { key: 'categorias', label: 'Categorias financeiras', icon: 'cash', roles: ['Administrador', 'Gerente', 'Financeiro'] },
  { key: 'enderecos', label: 'Endereços', icon: 'pin' },
]
