# Documento de Transferência — Sistema de Triagem Previdenciária

> **Objetivo deste documento:** consolidar TODO o conhecimento do sistema atual de triagem
> (regras de negócio, base jurídica, modelo de dados, fluxo de perguntas, preços e CRM) para
> servir de insumo na construção de um **novo sistema de agendamento + triagem**.
>
> Pode ser usado de duas formas:
> 1. Como **especificação funcional** para desenvolver o novo sistema.
> 2. Como **system prompt / base de conhecimento** para um agente de IA que conduza a triagem
>    por conversa (chat/WhatsApp) e já sugira o agendamento.

---

## 1. O que o sistema faz (visão geral)

Ferramenta interna de **recepção de um escritório de advocacia previdenciária**. Durante o
atendimento, a recepcionista preenche um formulário com os dados do cliente e o sistema
**qualifica automaticamente** o caso em um de três resultados, com base nas regras da
Previdência (INSS) pós-Reforma (EC 103/2019):

| Resultado | Cor | Significado | Próximo passo |
|-----------|-----|-------------|---------------|
| **QUALIFICADO** | 🟢 Verde | Tem critério para benefício → atendimento **gratuito** | Agendar consulta com advogado |
| **ATENDIMENTO PAGO** | 💛 Amarelo/Azul | Requer consulta paga (planejamento / guias) | Apresentar proposta de honorários |
| **BASE DE DADOS** | 📋 Laranja/Cinza | Ainda não atingiu requisitos | Cadastrar para follow-up + projeção de datas |

O sistema também: calcula idade e renda per capita, gera **projeções de datas futuras** (quando
o cliente vai atingir os requisitos), produz um **resumo copiável** para o histórico, mantém um
**mini-CRM** (status pós-triagem) e um **dashboard** com métricas e conversão.

**Stack atual:** React 18 + Vite + Tailwind CSS + React Router + Supabase (Postgres em nuvem) +
Recharts + date-fns. SPA sem backend próprio (regra de negócio roda 100% no client).
URL de produção: `https://triagem-app-ten.vercel.app` (Vercel).

---

## 2. Constantes e parâmetros (ano-base 2026)

```
SALÁRIO MÍNIMO            = R$ 1.621,00
MEIO SALÁRIO (limite BPC) = R$ 810,50   ← usado no app (1/2 SM)
LIMITE LEGAL BPC          = 1/4 do SM   ← na lei/base de conhecimento (ATENÇÃO à divergência, ver §9)
ANO DE REFERÊNCIA         = 2026
```

> ⚠️ **Divergência a resolver no novo sistema:** o código usa **1/2 salário mínimo (R$ 810,50)**
> como teto de renda per capita para BPC, enquanto a base jurídica (Lei 8.742/93) prevê **1/4 do
> salário mínimo**. O 1/2 SM é um critério ampliado aceito pela jurisprudência para *triagem*;
> decidir qual adotar e deixar configurável.

---

## 3. Regras de qualificação (o "cérebro" — lógica exata do app)

> Implementado em `triagem-app/src/lib/qualificacao.js`. O sistema **avalia TODAS as hipóteses**
> (não para na primeira) e lista todas as qualificações encontradas. A 1ª da lista vira o
> resultado principal. A ordem de avaliação é a abaixo.

### 3.1 Cálculo do Tempo de Contribuição Efetivo (TC efetivo)

```
tc_magisterio = anos como professor (se professor)
tc_comum      = professor: tempo fora do magistério
                servidor regime "Ambos": tempo RPPS + tempo INSS
                demais: tempo de contribuição registrado
tc_base       = tc_magisterio + tc_comum
tc_efetivo    = tc_base
                + tempo_rural       (se trabalhou_rural OU rural_atual)
                + tempo_sem_registro (se trabalhou sem registro > 1 ano)
```

### 3.2 Qualificações GRATUITAS (avaliadas nesta ordem)

1. **Benefício negado/cancelado** → qualifica sempre (independe de idade/renda/TC). Motivo:
   análise da negativa.
2. **BPC/LOAS Idoso** → `é BPC = sim` E `idade ≥ 63` E `renda per capita ≤ 810,50`. (CadÚnico
   reforça.)
3. **BPC/LOAS Deficiência** → `é BPC = sim` E `deficiência na família = sim` E `renda per capita ≤ 810,50`.
4. **Incapacidade** →
   - `atestado de afastamento = sim` → qualifica direto; **ou**
   - `problema de saúde que reduz capacidade = sim` → qualifica, com nuances de motivo:
     acidente e/ou benefício por incapacidade em curso → sugere auxílio-acidente / conversão / revisão.
5. **Professor / Magistério:**
   - **Professora (F):** `magistério ≥ 25` E `idade ≥ 57` (regra especial) **ou** `magistério ≥ 23` E `idade ≥ 50` (transição).
   - **Professor (M):** `magistério ≥ 30` E `idade ≥ 60` (especial) **ou** `magistério ≥ 28` E `idade ≥ 53` (transição).
6. **Aposentadoria — HOMEM** (avalia todas):
   - `idade ≥ 60` (por idade)
   - `idade ≥ 50` E `tc_efetivo ≥ 28` E tem tempo especial (insalubre/risco)
   - `tc_efetivo ≥ 33` (por tempo de contribuição)
   - `rural atual = sim` E `idade ≥ 55` E `tempo_rural ≥ 10` (rural)
7. **Aposentadoria — MULHER** (avalia todas):
   - `idade ≥ 57` (por idade)
   - `idade ≥ 50` E `tc_efetivo ≥ 23` E tem tempo especial
   - `tc_efetivo ≥ 28` (regra de transição)
   - `rural atual = sim` E `idade ≥ 50` E `tempo_rural ≥ 10` (rural)

> **Nota:** as regras do CÓDIGO simplificam a base jurídica (§8). Ex.: o código usa "idade ≥ 57"
> para mulher, enquanto a regra geral legal é 62 anos — os cortes do app são propositalmente mais
> "generosos" para captar quem já está **próximo** de qualquer regra de transição e merece análise
> gratuita. Preservar essa intenção no novo sistema.

### 3.3 Serviços PAGOS (quando não há qualificação gratuita, ou em paralelo)

| Serviço | Valor | Quando é indicado |
|---------|-------|-------------------|
| **Qualidade de Segurado — Emissão de Guias** | R$ 150,00 (até 3x) · PIX 5% off = **R$ 142,50** | `situação = Parou de contribuir` |
| **Planejamento Previdenciário** | R$ 500,00 (até 3x) · PIX 5% off = **R$ 475,00** | `idade < 50`; ou professor(a) a ≤ 5 anos da transição; ou **catch-all** (todo não-qualificado recebe ao menos este) |

- Quem não se qualifica gratuitamente sempre cai em **ATENDIMENTO_PAGO** (nunca fica sem saída —
  o catch-all garante ao menos "Planejamento Previdenciário").
- Se houver mais de um serviço, o tipo vira `pago_multiplos` e lista todos.

### 3.4 Flags e alertas especiais

- **Renda alta para qualificado:** se `QUALIFICADO` E `renda total > 3 × SM (R$ 4.863)` →
  flag `planejamento_pago_potencial` (oferecer planejamento pago em paralelo).
- **Alerta RPPS:** professor de rede pública com regime `RPPS` ou `Ambos` → aviso de que análise
  de regime próprio/dois regimes parte de **honorários mínimos de 1 SM**.
- **Atestado antigo:** atestado com mais de 6 meses → orientar a renovar documentos médicos.
- **Parou de contribuir há > 2 anos:** verificar desemprego involuntário e +120 meses de
  contribuição (afeta período de graça).
- **Recebeu seguro-desemprego:** pode estender o período de graça em até 2 anos.
- **Renda per capita > 810,50 no BPC:** não configura BPC por renda; verificar meios de desconsiderar renda.
- **Tempo rural sem início de prova material:** orientar a buscar documentos comprobatórios.

### 3.5 Projeções de datas (para quem ainda não qualifica)

O sistema projeta as datas futuras em que o cliente atingirá cada requisito (por idade, por TC,
por magistério, rural, e BPC aos 63), usando data de nascimento + tempo faltante. Só projeta se
o cliente estiver **contribuindo** (não vale para "parou de contribuir", exceto marcos por idade).
Ordena da mais próxima para a mais distante e descarta datas passadas. Serve para agendar o
**retorno** do cliente — insumo direto para o módulo de agendamento do novo sistema.

---

## 4. Base de conhecimento jurídica (fonte das regras)

> Extraída dos documentos `.docx` do repositório. É a fundamentação legal por trás dos cortes do §3.

### 4.1 Aposentadoria (INSS pós-Reforma EC 103/2019)

**Regra geral atual:**
- Mulher: 62 anos + 15 anos de contribuição.
- Homem: 65 anos + 20 anos (ou 15 anos se já contribuía antes de 13/11/2019).

**Regras de transição (quem já estava no sistema em 13/11/2019):**
- **Pontos (idade + TC), em 2026:** Mulher 30 anos TC + 93 pontos · Homem 35 anos TC + 103 pontos.
- **Idade mínima progressiva, em 2026:** Mulher 59a6m + 30 anos TC · Homem 64a6m + 35 anos TC.
- **Pedágio 50%** (quem estava a ≤ 2 anos do mínimo em 13/11/2019, sem idade mínima):
  Mulher 30 anos TC + 50% do que faltava · Homem 35 anos TC + 50%.
- **Pedágio 100%:** Mulher 57 anos + 30 anos TC + 100% do que faltava · Homem 60 anos + 35 anos TC + 100%.

**Aposentadoria rural por idade:** Mulher 55 anos + 180 meses rurais · Homem 60 anos + 180 meses.

**Aposentadoria da pessoa com deficiência por idade:** Mulher 55 + 15 anos como PcD · Homem 60 + 15 anos.

**Aposentadoria especial (agentes nocivos), transição por pontos:**
15 anos de exposição = 66 pontos · 20 anos = 76 pontos · 25 anos = 86 pontos.

**Cálculo do valor (simplificado):** 60% da média dos salários de contribuição + 2% por ano que
ultrapassar 15 anos (mulher) / 20 anos (homem).

### 4.2 Professor da educação básica (RGPS) — regras próprias

- **Pontos 2026:** Professora 25 anos magistério + 88 pontos · Professor 30 anos + 98 pontos.
- **Idade mínima progressiva 2026:** Professora 54a6m + 25 anos · Professor 59a6m + 30 anos.
- **Pedágio 100%:** Professora 52 anos + 25 anos magistério + 100% · Professor 55 anos + 30 anos + 100%.
- Regra de negócio adotada na triagem: **qualifica para GRATUITO** com Mulher ≥ 23 anos e Homem ≥
  28 anos de magistério (piso da aposentadoria especial de professor). Se houver tempo comum,
  somar às demais regras de aposentadoria.
- Só vale professor da **educação básica** (infantil/fundamental/médio — Lei 15.326). Professor de
  nível superior **não** se enquadra na regra do sistema.
- Regime próprio (RPPS) ou dois regimes → honorários mínimos de 1 SM (avisar cliente).

### 4.3 BPC/LOAS (Lei 8.742/93, Decreto 6.214/2007)

Benefício **assistencial** (não é aposentadoria). Valor: 1 SM/mês. Não exige contribuição, não
paga 13º, não gera pensão por morte.

- **Idoso:** ≥ 65 anos + renda per capita ≤ 1/4 do SM + CadÚnico atualizado + CPF do grupo
  familiar + residência no Brasil.
- **Pessoa com Deficiência:** sem idade mínima + impedimento de longo prazo (avaliação
  biopsicossocial) + renda per capita ≤ 1/4 do SM + mesmos requisitos cadastrais.
- Renda: soma da renda bruta familiar ÷ nº de pessoas do grupo familiar.
- CadÚnico deve estar atualizado (máx. 24 meses); biometria hoje exigida para novos requerimentos.
- Não acumula, em regra, com aposentadoria/pensão/seguro-desemprego. Acumula com Bolsa Família
  (observada a renda). PcD pode acumular com contrato de aprendizagem por até 2 anos.

> Observação: a base jurídica usa **65 anos + 1/4 SM**; o app usa **63 anos + 1/2 SM** para
> triagem antecipada. Ver §2/§9.

---

## 5. Modelo de dados (campos coletados)

Tabela única `clientes` no Supabase. Campos por seção do formulário:

### Metadados / responsável
`responsavel_triagem`, `responsavel_outro` — quem atendeu (lista fixa: Leonardo, Mariana,
Andreila, Maria Tereza, Arthur, Ana Carolina, Outros).

### Seção 1 — Dados pessoais
`nome`* , `cpf`, `telefone`, `sexo`* (Masculino/Feminino), `data_nascimento`* , `idade_calculada`.
(*campos obrigatórios; obrigatório também `motivo_visita`.)

### Seção 2 — Situação contributiva
`professor` (bool), `professor_rede` (Pública/Particular), `professor_regime` (INSS (RGPS)/RPPS/Ambos),
`professor_tempo_magisterio`, `professor_tempo_outro`,
`servidor_publico` (bool), `tipo_previdencia` (INSS/RPPS/Ambos),
`servidor_tempo_rpps`, `servidor_tempo_inss`, `tempo_contribuicao`,
`trabalhou_sem_registro` (bool), `tempo_sem_registro`, `sem_registro_detalhes`,
`situacao_contributiva` (Empregado CLT / Autônomo-MEI / Parou de contribuir),
`tempo_parado` (<1 ano / 1–2 anos / >2 anos), `seguro_desemprego` (bool),
`quer_aposentar_agora` (bool).

### Seção 3 — Trabalho rural
`trabalhou_rural` (bool), `rural_atual` (bool, últimos 3 anos), `tempo_rural_total`,
`prova_material_rural` (bool), `rural_detalhes`.

### Seção 4 — Tempo especial
`trabalhou_insalubre` (bool), `insalubre_detalhes`, `profissao_risco` (bool, antes de 1995),
`profissao_risco_detalhes`.

### Seção 5 — Saúde e incapacidade
`atestado_afastamento` (bool), `atestado_data` (mês/ano), `problema_saude_capacidade` (bool),
`acidente_natureza` (bool), `incapacidade_desde` (mês/ano).

### Seção 6 — Renda e família
`e_bpc` (bool), `renda_familiar_total`, `num_pessoas_casa`, `membros_familia`, `renda_per_capita`,
`deficiencia_familiar` (bool), `deficiencia_parentesco`, `cadunico` (bool).

### Seção 7 — Benefícios INSS
`recebe_beneficio_inss` (bool), `beneficio_tipo`, `beneficio_desde`,
`beneficio_negado` (bool), `beneficio_negado_tipo`, `beneficio_negado_desde`.

### Seção 8 — Motivo da visita
`motivo_visita` (6 opções pré-definidas + Outro), `motivo_visita_outro`.

### Resultado (gravado pelo sistema)
`resultado_triagem` (QUALIFICADO/ATENDIMENTO_PAGO/BASE_DE_DADOS), `tipo_resultado`,
`motivo_resultado`, `planejamento_pago_potencial` (bool), `projecoes_datas` (JSONB), `created_at`.

### CRM (pós-triagem)
`status_crm` (Pendente / Fechou contrato / Atendimento gratuito / Atendimento pago / Banco de
dados / Não fechou), `observacao_crm` (texto livre).

> ⚠️ **Débito técnico:** os campos `responsavel_triagem`, `status_crm` e `observacao_crm` são
> usados no código mas **não existem nos scripts SQL** (`supabase_schema.sql` / `supabase_migration_v2.sql`).
> No novo sistema, incluir todos os campos no schema desde o início.

---

## 6. Fluxo do formulário / questionário (com condicionais)

O formulário é **progressivo** — perguntas aparecem conforme respostas anteriores:

- **Professor = Sim** → pergunta rede (Pública/Particular) → se Pública, regime (INSS/RPPS/Ambos,
  com alerta RPPS) → tempo de magistério → tempo em outra atividade.
- **Professor = Não** → é servidor público? → se sim, tipo de previdência (alerta RPPS) → se
  "Ambos", tempos RPPS e INSS separados → tempo de contribuição → trabalhou sem registro > 1 ano?
  → se sim, tempo + detalhes.
- **Comum a todos** → situação contributiva → se "Parou", há quanto tempo (alerta > 2 anos;
  seguro-desemprego se 1–2 anos) → quer se aposentar agora?
- **Rural = Sim** → trabalha no rural nos últimos 3 anos? → anos totais → tem início de prova
  material? (alerta se não) → detalhes.
- **Tempo especial** → insalubre? (detalhes) → profissão de risco antes de 1995? (detalhes).
- **Saúde** → atestado? (data + alerta se > 6 meses) → problema que reduz capacidade? → acidente? → desde quando?
- **BPC = Sim** → renda familiar → nº pessoas → (calcula per capita, alerta se > 810,50) → membros
  → deficiência na família? → parentesco → CadÚnico?
- **Benefícios** → recebe do INSS? (qual/desde) → já teve negado/cancelado? (qual/quando).
- **Motivo da visita** (obrigatório): "Quero saber se posso me aposentar" / "Meu benefício foi
  negado" / "Quero planejar minha aposentadoria" / "Tenho doença que me impede de trabalhar" /
  "Busco orientação sobre benefício por incapacidade" / "Outro".

Máscaras: CPF `000.000.000-00`, telefone `(00) 00000-0000`. Idade calculada em tempo real.

---

## 7. CRM e métricas (para portar ao novo sistema)

**Mini-CRM por cliente:** status (6 estados acima) + observações livres (ex.: "Cliente ligou dia
10/05, vai pensar. Retornar em 2 semanas"). É exatamente o gancho para o **agendamento**.

**Dashboard:** cards (total, qualificados, pago, base), pizza de distribuição, barras por dia
(últimos 7 dias), **funil CRM com taxa de conversão** (fechou ÷ total) e **performance por
responsável** (triagens, fechamentos, taxa por membro da equipe). Filtros: período, resultado,
sexo, responsável.

**Resumo copiável:** a tela de resultado gera um texto estruturado (todas as respostas + resultado
+ projeções) com botão "Copiar Tudo" para colar no histórico do cliente.

---

## 8. Recomendações para o novo sistema (agendamento + triagem)

O ponto forte a preservar é a **engine de qualificação** (§3) e a **base jurídica** (§4) — são
independentes de tecnologia e podem virar um módulo/serviço reutilizável. Sugestões:

1. **Separar engine de UI:** extrair `qualificarCliente()` para um serviço/API versionado, com as
   constantes e cortes **configuráveis** (ano-base muda todo ano: pontos, idade progressiva).
2. **Integrar triagem → agendamento:** um QUALIFICADO gera automaticamente uma **sugestão de
   agendamento** (consulta gratuita); um BASE_DE_DADOS agenda o **retorno** na data projetada
   (§3.5); um PAGO abre proposta de honorários. As `projecoes_datas` já são a fonte das datas.
3. **Corrigir o schema:** incluir `responsavel_triagem`, `status_crm`, `observacao_crm` e uma
   tabela/entidade de **agendamentos** (data/hora, tipo, responsável, status, lembrete).
4. **Resolver divergências jurídicas x código** (§2 e §4): BPC 63a/½SM (app) vs 65a/¼SM (lei);
   documentar que os cortes do app são propositalmente antecipados para triagem.
5. **Segurança/LGPD:** o sistema atual **não tem autenticação** (RLS aberto no Supabase) e coleta
   dados sensíveis (CPF, saúde, renda). O novo sistema deve ter login, controle de acesso por
   responsável e política de retenção. **Não versionar `.env` com chaves** (o repo atual tem).
6. **Canais:** a base de §3/§4 serve como **system prompt** de um agente de IA para triagem por
   WhatsApp/chat (o repo já traz um esboço em `PROMPT_AGENTE_TRIAGEM_PROFESSOR.md`) — uma pergunta
   por vez, cálculo interno, e ao final resultado + proposta de agendamento.
7. **Notificações/lembretes:** para os retornos projetados, disparar lembrete automático (o CRM
   hoje é manual).

---

## 9. Pontos de atenção herdados (débitos e inconsistências)

- Campos de CRM/responsável **fora do schema SQL** (§5).
- Divergência BPC idade/renda entre código e lei (§2).
- Preços fixos "hard-coded" no código (R$ 150 / R$ 500) — externalizar para configuração.
- `node_modules/` e `dist/` versionados no repositório (deveriam estar no `.gitignore`).
- `.env` com credenciais do Supabase versionado — **rotacionar chaves** e remover do histórico.
- Sem testes automatizados da engine de qualificação (crítico dado o peso das regras).
- Regras do app são simplificações das regras legais completas (pedágios, pontos exatos por ano) —
  a triagem é intencionalmente "grossa"; o cálculo fino fica para o advogado.

---

### Arquivos-fonte de referência no repositório atual
- `triagem-app/src/lib/qualificacao.js` — engine de qualificação e projeções (regra de negócio).
- `triagem-app/src/components/TriagemForm.jsx` — formulário e fluxo condicional.
- `triagem-app/src/components/Resultado.jsx` — tela de resultado e resumo copiável.
- `triagem-app/src/components/ClienteList.jsx` — lista + CRM por cliente.
- `triagem-app/src/components/Dashboard.jsx` — métricas, funil e performance.
- `triagem-app/src/lib/storage.js` / `supabase.js` — persistência (Supabase + fallback localStorage).
- `triagem-app/supabase_schema.sql` / `supabase_migration_v2.sql` — schema do banco.
- `PROMPT_AGENTE_TRIAGEM_PROFESSOR.md` — esboço de agente conversacional de triagem.
- `BASE DE CONHECIMENTO - {APOSENTADORIA,LOAS,PROFESSOR}.docx` e `Manual de Utilização*.docx` — base jurídica e manual.
</content>
</invoke>
