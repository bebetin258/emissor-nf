# Emissor NFS-e
## Tributação de PIS/COFINS e IBS/CBS
- [x] Adicionar padrões ao cadastro, validação e retorno à homologação ao alterar cliente em produção.
- [x] Adicionar escolha recolhível no novo lote, resumo e etiqueta de alteração.
- [x] Persistir e exibir a tributação na prévia e no resultado, preservando-a após amostra e no reprocessamento; coluna confirmada no banco e quatro testes de servidor aprovados.
- [x] Exibir PIS/COFINS, retenções e IBS/CBS na prévia do layout e testar todas as regras; 137 testes aprovados e compilação sem erros.
## Lotes — preparação e acompanhamento
- [ ] Implementar leitura e validação por layout, duplicidades e amostra de 3 notas.
- [ ] Preparar lotes e notas nas tabelas existentes, aprovar, excluir prévia e reprocessar rejeições com verificação no servidor.
- [ ] Implementar lista, assistente, acompanhamento em tempo real e resultado com arquivos privados.
- [ ] Testar regras, gravações e fluxo; emissão real depende do serviço externo e de sessão autorizada.

## Layout da planilha
- [x] Implementar leitura local, mapeamento, perguntas e prévia com origens.
- [x] Salvar na tabela existente e compartilhar o formato de descrição com o cadastro.
- [x] Testar regras, leitura XLSX/XLS/CSV, escolhas na prévia e gravação sem exemplos; 83 testes aprovados e bloqueio por login verificado no computador e celular.
- [ ] Verificar /layouts e salvamento real com usuário autenticado — a conexão externa não permite gerar sessão de teste.

- [x] Estrutura, visual, formulário de acesso e páginas solicitadas.
- [x] Conectar o banco existente sem modificações.
- [x] Ativar login, recuperação e proteção por sessão real, sem perfil adicional.
- [x] Consultar indicadores, alertas e últimos lotes reais com o esquema existente.
- [ ] Verificar login, recuperação por e-mail e painel com usuário autenticado — a conexão externa não permite criar sessão de teste; precisa de teste pelo proprietário.

## Segurança — somente os sete alertas selecionados
- [ ] Restringir as cinco permissões de tabelas ao único usuário autorizado — aguarda confirmação para alterar permissões antes proibidas.
- [ ] Restringir acesso a planilhas e leitura de notas ao mesmo usuário autorizado — aguarda a mesma confirmação; preservar acesso do serviço de emissão.
- [ ] Verificar as permissões corrigidas e marcar somente os sete alertas como resolvidos — depende da autorização e aplicação das correções.

## Clientes — cadastro e certificado
- [x] Implementar lista, busca e filtro com dados existentes.
- [x] Implementar cadastro completo, validações e retorno à homologação.
- [x] Implementar formulário de certificado A1 e checklist de liberação para produção.
- [x] Executar testes das regras e das gravações; 49 testes passaram e o bloqueio por login foi verificado em computador e celular.
- [ ] Verificar lista, criação, edição e liberação com usuário autenticado — a conexão externa não permite gerar sessão de teste.
- [ ] Verificar envio e validação reais do certificado — aguarda o serviço Python e EMISSOR_API_URL; formulário desabilitado enquanto ausente.

## Notas emitidas e registro de alterações
- [x] Consulta de notas com filtros, exportação, PDF/XML por link temporário e consulta pública.
- [x] Registro de alterações somente leitura com nomes amigáveis.
- [x] Endereço do serviço de emissão configurado; todas as páginas bloqueadas sem login (verificado).
- [ ] Verificar as duas telas com usuário autenticado — a conexão externa não permite gerar sessão de teste.

## Exclusão de lotes
- [x] Adicionar exclusão autenticada com verificação de notas e proteção contra mudança de status.
- [x] Adicionar confirmação na lista e nos detalhes, mensagens e histórico.
- [x] Testar regras, confirmação e erros; 110 testes passaram e lista/detalhes bloqueados sem login no navegador.
- [ ] Verificar exclusão real com usuário autenticado — conexão externa não permite sessão de teste; depende do proprietário.
