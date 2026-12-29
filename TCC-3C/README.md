# Essência Bali

## Arquivos principais

- `index.html`: entrada do site; abre o carregamento.
- `loader.html`: animação inicial da Essência Bali.
- `login.html` e `cadastro.html`: acesso e criação de conta.
- `dashboard.html`: estrutura visual das páginas internas.
- `css/loader.css`: estilo da tela de carregamento.
- `css/login.css`: estilo do login e cadastro.
- `css/dashboard.css`: estilo do dashboard, cartões, jogos e responsividade.
- `arquivo.js/login.js`: validação e sessão de login.
- `arquivo.js/cadastro.js`: criação de conta e hash da senha.
- `arquivo.js/dashboard.js`: funcionalidades do dashboard e chat.
- `server.js`: servidor HTTP e endpoint seguro `/api/chat`.

## Executar

Use o servidor Python porque ele já funciona neste ambiente:

```powershell
$env:GEMINI_API_KEY="COLE_AQUI_SUA_CHAVE"
C:/Users/famil/AppData/Local/Programs/Python/Python312/python.exe server.py
```

Acesse `http://localhost:8080`.

## Chat real com Gemini

O chat só responde com a variável `GEMINI_API_KEY` configurada no servidor. A chave nunca deve aparecer em HTML, CSS ou JavaScript.

Opcional: escolha o modelo antes de iniciar:

```powershell
$env:GEMINI_MODEL="gemini-2.5-flash"
```

## Observações

- A versão atual usa armazenamento local do navegador para dados pessoais.
- Em produção, use Supabase ou outro banco seguro com regras por usuário.
- Senhas são protegidas com PBKDF2 nesta versão local.
- O chat usa Gemini 2.5 Flash por padrão. Outra versão pode ser configurada em `GEMINI_MODEL`.
