ATUALIZAR SISTEMA
- npx vercel --prod
git add .
git commit -m "Descrição da alteração"
git push
# Sistema de Ordens de Serviço

## Integração com Supabase

O backend agora usa as tabelas existentes `usuarios`, `clientes` e `ordens_servico` do Supabase. Antes de iniciar a aplicação, abra o **SQL Editor** do seu projeto Supabase, cole e execute o arquivo [`supabase/schema.sql`](supabase/schema.sql). Ele acrescenta somente o vínculo `usuario_id` às ordens e as policies necessárias para a chave `anon`.

As credenciais estão no arquivo local `.env`, que é ignorado pelo Git. Use `.env.example` apenas como modelo em outro ambiente. Depois de executar o SQL, inicie com `npm start` e teste cadastro, login, abertura de OS e atualização de status.

> A política SQL atual é de transição para manter as rotas existentes funcionando com a chave `anon`. Ela não é adequada para uma aplicação pública: o próximo passo recomendado é migrar cadastro/login para Supabase Auth e substituir essas policies por regras baseadas em `auth.uid()`.

Aplicação web para cadastro de usuários e controle de ordens de serviço (OS), com persistência no Supabase.

## Início rápido

### Requisitos

- Node.js LTS (inclui o `npm`)
- Navegador atualizado

### Executar localmente

No terminal, abra a pasta do projeto e execute:

```powershell
cd "C:\Users\Gpepese\Music\FELIPE_DEVOOPS\Sistema-OS\meu-projeto-login"
npm install
npm start
```

Abra [http://127.0.0.1:5500](http://127.0.0.1:5500). Para encerrar o servidor, pressione `Ctrl + C`.

> Após alterar `server.js`, sempre pare e inicie o servidor novamente. Alterações apenas nos arquivos HTML/CSS/JS exigem atualizar a página no navegador; use `Ctrl + F5` quando o navegador estiver usando uma versão em cache.

## Arquitetura

```text
Navegador
  ├─ frontend/index.html       Login e cadastro
  ├─ frontend/registrar.html   Cadastro de uma OS
  └─ frontend/servicos.html    Lista, status e WhatsApp
             │ HTTP (porta 5500)
             ▼
         server.js (Express)
             │
             ├─ backend/database.json  Dados locais
             └─ backend/OS_12345.txt   Comprovante textual de cada nova OS
```

## Estrutura de arquivos

| Caminho | Responsabilidade |
| --- | --- |
| `server.js` | API Express, regras de status e leitura/gravação local. |
| `package.json` | Dependências e comandos `npm`. |
| `backend/database.json` | Base local utilizada pelo servidor. |
| `backend/OS_*.txt` | Arquivos criados ao registrar uma OS. |
| `frontend/index.html` | Login e cadastro de usuários. |
| `frontend/registrar.html` | Formulário de abertura de ordem. |
| `frontend/servicos.html` | Consulta de OS, atualização de status e WhatsApp. |
| `frontend/imagens/` | Imagens e ícones da interface. |
| `public/` | Protótipo legado; não é a interface principal atual. |
| `frontend/ordens.html` | Tela experimental/legada; atualmente não usa as mesmas rotas da API ativa. |
| `Back-end/database.json` | Cópia antiga. Não é lida pelo servidor; não usar para testes. |

## Banco local

O arquivo usado pelo sistema é somente `backend/database.json` (com `backend` em minúsculo). Ele possui a estrutura abaixo:

```json
{
  "usuarios": [
    {
      "email": "cliente@exemplo.com",
      "senha": "senha-de-teste",
      "servicos": [
        {
          "id": "35289",
          "nome": "Nome do cliente",
          "numero": "82 99999-9999",
          "modelo": "Modelo do equipamento",
          "observacao": "Descrição do serviço",
          "data": "2026-07-16T01:35:02.492Z",
          "status": "aguardando_aprovacao"
        }
      ]
    }
  ]
}
```

### Regras de IDs e arquivos

- Novas OS recebem um ID numérico aleatório de cinco dígitos, único dentro do banco local.
- Cada nova OS cria o arquivo `backend/OS_<id>.txt`, por exemplo `OS_35289.txt`.
- Registros antigos podem usar IDs longos, como `os-1784166576911`. Eles continuam válidos e não são alterados automaticamente.

### Backup durante os testes

Com o servidor parado, copie `backend/database.json` e a pasta de arquivos `backend/OS_*.txt` para um local seguro. O arquivo JSON é a fonte de dados; não o edite enquanto o servidor estiver gravando uma nova OS.

## Fluxo de uma OS

1. Um usuário efetua login em `index.html`.
2. O e-mail é guardado no navegador como `localStorage.usuarioLogado`.
3. Em `registrar.html`, o formulário envia os dados para o servidor.
4. O servidor cria a OS com status inicial `aguardando_aprovacao`, grava o JSON e cria o arquivo `.txt`.
5. Em `servicos.html`, o responsável altera o status por meio do seletor exibido em cada cartão.
6. Quando a OS fica concluída ou retirada, o botão de WhatsApp fica disponível.

## Status de ordem

Os valores abaixo são os únicos aceitos pelo backend. Ao criar novos status, atualize **o backend e o frontend**.

| Valor salvo | Nome exibido | Cor | Uso esperado |
| --- | --- | --- | --- |
| `aguardando_aprovacao` | Aguardando aprovação | Amarelo | Estado inicial de toda OS recém-criada. |
| `em_andamento` | Em andamento | Azul | Serviço em execução. |
| `concluida` | Concluída | Verde | Serviço finalizado. |
| `retirada` | Retirada | Roxo | Equipamento entregue ao cliente. |

## API local

Base URL: `http://127.0.0.1:5500`

| Método e rota | Corpo JSON | Resultado |
| --- | --- | --- |
| `POST /cadastro` | `email`, `senha` | Cria um usuário. |
| `POST /login` | `email`, `senha` | Valida as credenciais. |
| `POST /registrar-servico` | `email`, `nome`, `numero`, `modelo`, `observacao` | Cria uma OS em `aguardando_aprovacao`. |
| `POST /obter-servicos` | `email` | Retorna as OS do usuário. |
| `PATCH /servicos/:id/status` | `email`, `status` | Atualiza o status de uma OS. |

Exemplo de atualização de status:

```http
PATCH /servicos/35289/status
Content-Type: application/json

{
  "email": "cliente@exemplo.com",
  "status": "concluida"
}
```

## WhatsApp

O botão é renderizado somente para os status `concluida` e `retirada`.

- O telefone é reduzido a números; espaços, parênteses e traços são removidos.
- Caso o número não comece com `55`, o DDI do Brasil é acrescentado.
- A conversa é aberta em nova aba por meio de `https://wa.me/`.

Para editar o texto enviado, abra `frontend/servicos.html` e procure pelo comentário `MENSAGEM DO WHATSAPP`. O texto ativo é a variável `mensagem`.

## Manutenção

### Onde alterar cada regra

| Alteração desejada | Arquivo e local |
| --- | --- |
| Porta ou endereço do servidor | Constantes `PORT` e `HOST` em `server.js`. |
| Campos salvos em uma OS | Rota `/registrar-servico` em `server.js` e formulário em `frontend/registrar.html`. |
| Status permitidos | `STATUS_VALIDOS` em `server.js`, mais `statusInfo` e CSS em `frontend/servicos.html`. |
| Cores dos status | Classes `.badge-status.*` em `frontend/servicos.html`. |
| Mensagem de WhatsApp | Função `enviarWhatsApp` em `frontend/servicos.html`. |
| Nome dos arquivos `.txt` | Variável `fileName` na rota `/registrar-servico` em `server.js`. |

### Checklist antes de modificar

1. Faça backup de `backend/database.json`.
2. Mantenha o JSON válido: vírgulas e aspas incorretas impedem o servidor de iniciar.
3. Se mudar uma rota ou seu corpo JSON, ajuste todas as chamadas `fetch` do frontend.
4. Valide a sintaxe do servidor com `node --check server.js`.
5. Reinicie `npm start` e teste cadastro, abertura de OS, troca de status e WhatsApp.

## Limitações conhecidas nesta fase de testes

- As senhas estão armazenadas em texto puro no JSON. Não usar esse sistema em produção com dados reais sem autenticação segura e hash de senha.
- O `localStorage` guarda somente o e-mail do usuário; não existe sessão segura nem autorização por perfil.
- O arquivo JSON é adequado para testes de um único operador, mas não para vários acessos simultâneos.
- As URLs do frontend usam a porta fixa `5500`. Se a porta mudar, atualize os `fetch` nas páginas HTML.
- `public/` e `frontend/ordens.html` possuem código legado com rotas diferentes e não devem ser usados como referência da implementação atual.

## Migração planejada para Supabase

Na migração, mantenha o frontend e substitua a camada de arquivo de `server.js` por consultas ao Supabase.

1. Criar tabelas `usuarios` e `ordens_servico`.
2. Mover campos da OS para `ordens_servico`, vinculada ao usuário por uma chave estrangeira.
3. Importar os dados de `backend/database.json` com um script de migração único.
4. Usar Supabase Auth para cadastro/login e nunca expor a chave `service_role` ao frontend.
5. Guardar URL e chave pública em variáveis de ambiente (`.env`), que não devem entrar no Git.
6. Substituir `readDB` e `writeDB` em etapas, mantendo as rotas para evitar quebrar a interface.

## Comandos úteis

```powershell
# Instalar dependências
npm install

# Iniciar o servidor
npm start

# Verificar sintaxe do backend
node --check server.js
```
