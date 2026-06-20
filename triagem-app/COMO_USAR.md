# Sistema de Triagem Previdenciária — Guia de Uso

## Pré-requisitos

- Node.js 18 ou superior instalado
- Conta gratuita no Supabase (supabase.com)

---

## 1. Instalação das dependências

Abra o terminal (Prompt de Comando ou PowerShell) na pasta do projeto:

```bash
cd "C:\Users\Dell\Desktop\Triagem recepção\triagem-app"
npm install
```

---

## 2. Configurar o Supabase

### Passo 1 — Criar conta e projeto

1. Acesse https://supabase.com e crie uma conta gratuita
2. Clique em "New Project"
3. Dê um nome ao projeto (ex: "triagem-previdenciaria")
4. Escolha uma senha segura para o banco de dados
5. Selecione a região mais próxima (ex: South America - São Paulo)
6. Clique em "Create new project" e aguarde ~2 minutos

### Passo 2 — Criar a tabela no banco de dados

1. No painel do Supabase, clique em "SQL Editor" no menu lateral
2. Clique em "New query"
3. Copie todo o conteúdo do arquivo `supabase_schema.sql` e cole no editor
4. Clique em "Run" (ou Ctrl+Enter)
5. A mensagem "Success" confirma que a tabela foi criada

### Passo 3 — Pegar as chaves de acesso

1. No painel do Supabase, clique em "Settings" (engrenagem) no menu lateral
2. Clique em "API"
3. Copie os valores:
   - **Project URL** (começa com `https://...supabase.co`)
   - **anon public** key (chave longa)

### Passo 4 — Configurar variáveis de ambiente

1. Na pasta do projeto, copie o arquivo `.env.example` e renomeie para `.env`:

```bash
copy .env.example .env
```

2. Abra o arquivo `.env` em qualquer editor de texto e preencha:

```
VITE_SUPABASE_URL=https://seuprojetoid.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGci...suaChaveAqui
```

---

## 3. Executar o sistema

```bash
npm run dev
```

O sistema abrirá automaticamente em: **http://localhost:5173**

---

## 4. Usar o sistema

### Nova Triagem
- Acesse a aba "Nova Triagem"
- Preencha os dados do cliente em sequência
- Clique em "Realizar Triagem"
- O sistema calcula automaticamente o resultado e salva no Supabase

### Resultados possíveis
- **QUALIFICADO (verde)**: Cliente tem critério para benefício INSS — encaminhar para atendimento
- **ATENDIMENTO PAGO (azul)**: Requer consulta paga — exibe o valor sugerido
- **BASE DE DADOS (cinza)**: Guardar para follow-up futuro — exibe projeções de datas

### Clientes
- Lista todos os clientes cadastrados
- Busca por nome, CPF ou telefone
- Filtro por resultado
- Clique em "Ver" para detalhes completos do cliente

### Dashboard
- Cards com totais do período
- Gráfico de pizza com distribuição dos resultados
- Gráfico de barras com triagens por dia
- Filtros por data, resultado e sexo

---

## 5. Build para produção

```bash
npm run build
```

Os arquivos gerados estarão na pasta `dist/`.

Para hospedar:
- **Vercel**: `npm i -g vercel && vercel` (gratuito)
- **Netlify**: Arraste a pasta `dist` para netlify.com/drop
- **Servidor próprio**: Sirva os arquivos estáticos da pasta `dist` com nginx ou similar

Lembre-se de configurar as variáveis de ambiente `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` também no serviço de hospedagem.

---

## Observações

- O sistema não possui autenticação no momento (todos com acesso à URL podem usar)
- Para adicionar login, consulte a documentação do Supabase Auth: https://supabase.com/docs/guides/auth
- Os dados ficam armazenados no banco Supabase em nuvem, acessíveis de qualquer dispositivo
- O plano gratuito do Supabase inclui 500MB de banco de dados e 2GB de tráfego/mês

---

## Suporte

Em caso de dúvidas sobre configuração do Supabase: https://supabase.com/docs
