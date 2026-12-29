# 🌿 Essência Bali

O **Essência Bali** é uma aplicação web desenvolvida como Trabalho de Conclusão de Curso (TCC) com foco em bem-estar, organização pessoal e entretenimento. A plataforma integra um assistente de Inteligência Artificial (Google Gemini), um planejador diário, recursos de autoajuda e jogos interativos em um só lugar[cite: 3].

## ✨ Funcionalidades

- **Assistente de Inteligência Artificial:** integração com a API do Google Gemini para oferecer suporte e interação inteligente aos usuários[cite: 3].
- **Planejador (Planner):** ferramentas para organização de rotina e tarefas.
- **Recursos de Autoajuda:** conteúdos e funcionalidades voltados ao bem-estar e autocuidado.
- **Jogos Interativos:** atividades lúdicas para relaxamento e engajamento dentro da plataforma.
- **Autenticação e Navegação:** páginas de cadastro (`cadastro.html`), painel principal (`dashboard.html`), tela de carregamento (`loader.html`) e página inicial (`index.html`)[cite: 3].

## 🛠️ Tecnologias Utilizadas

- **Frontend:** HTML5, CSS3 (`css/`) e JavaScript (`arquivo.js`)[cite: 3]
- **Inteligência Artificial:** API do Google Gemini (ex.: `gemini-2.5-flash`)[cite: 3]
- **Configuração de Ambiente:** Variáveis de ambiente protegidas via arquivo `.env` (com modelo em `.env.example`)[cite: 3]

## 📁 Estrutura do Projeto

```text
TCC-3C/
├── arquivo.js/        # Scripts e lógica da aplicação
├── css/               # Folhas de estilo
├── img/               # Imagens e recursos visuais
├── .env.example       # Exemplo de variáveis de ambiente
├── .gitignore         # Arquivos ignorados pelo Git (incluindo .env)
├── cadastro.html      # Página de cadastro
├── dashboard.html     # Painel principal
├── index.html         # Página inicial
├── loader.html        # Tela de carregamento
└── README.md          # Documentação do projeto
