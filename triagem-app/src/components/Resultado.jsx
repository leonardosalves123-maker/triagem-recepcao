import { useLocation, useNavigate } from 'react-router-dom'

const BADGE_CONFIG = {
  QUALIFICADO: {
    bg: 'bg-green-100',
    border: 'border-green-500',
    text: 'text-green-800',
    icon: '✅',
    label: 'QUALIFICADO',
    headline: 'PERFIL ELEGÍVEL — AGENDAR CONSULTA',
    headlineBg: 'bg-green-600',
    headerBg: 'bg-green-50',
    headerBorder: 'border-green-200',
  },
  ATENDIMENTO_PAGO: {
    bg: 'bg-yellow-100',
    border: 'border-yellow-500',
    text: 'text-yellow-800',
    icon: '💛',
    label: 'ATENDIMENTO PAGO',
    headline: 'ATENDIMENTO PAGO — ANÁLISE NECESSÁRIA',
    headlineBg: 'bg-yellow-500',
    headerBg: 'bg-yellow-50',
    headerBorder: 'border-yellow-200',
  },
  BASE_DE_DADOS: {
    bg: 'bg-orange-100',
    border: 'border-orange-400',
    text: 'text-orange-800',
    icon: '📋',
    label: 'BASE DE DADOS',
    headline: 'AGUARDAR — REQUISITOS AINDA NÃO ATINGIDOS',
    headlineBg: 'bg-orange-500',
    headerBg: 'bg-orange-50',
    headerBorder: 'border-orange-200',
  },
}

const TIPO_LABELS = {
  qualificado_negativa: 'Benefício Negado/Cancelado',
  qualificado_bpc_idoso: 'BPC/LOAS — Idoso',
  qualificado_bpc_deficiencia: 'BPC/LOAS — Deficiência',
  qualificado_incapacidade: 'Benefício por Incapacidade',
  qualificado_aposentadoria_homem_idade: 'Aposentadoria por Idade (H)',
  qualificado_aposentadoria_homem_tc_especial: 'Aposentadoria Especial (H)',
  qualificado_aposentadoria_homem_tc_alto: 'Aposentadoria por TC (H)',
  qualificado_aposentadoria_homem_rural: 'Aposentadoria Rural (H)',
  qualificado_aposentadoria_mulher_idade: 'Aposentadoria por Idade (M)',
  qualificado_aposentadoria_mulher_tc_especial: 'Aposentadoria Especial (M)',
  qualificado_aposentadoria_mulher_tc_alto: 'Aposentadoria por TC (M)',
  qualificado_professor_mulher: 'Aposentadoria Especial — Professora',
  qualificado_professor_homem: 'Aposentadoria Especial — Professor',
  qualificado_aposentadoria_mulher_rural: 'Aposentadoria Rural (M)',
  pago_orientacao_incapacidade: 'Orientação por Incapacidade',
  pago_contribuicao_parada: 'Qualidade de Segurado — Emissão de Guias',
  pago_planejamento: 'Planejamento Previdenciário',
  pago_multiplos: 'Múltiplos Serviços Identificados',
  base_follow_up: 'Acompanhamento Futuro',
}

function sim(val) {
  if (val === true || val === 'true') return 'Sim'
  if (val === false || val === 'false') return 'Não'
  return null
}

function val(v) {
  if (v === null || v === undefined || v === '' || v === false) return null
  if (v === true) return 'Sim'
  return String(v)
}

function gerarTextoResumo(cliente, qualificacao, tipoLabel) {
  const data = new Date().toLocaleDateString('pt-BR')
  const linhas = []

  linhas.push(`TRIAGEM PREVIDENCIÁRIA — ${data}`)
  linhas.push(`Resultado: ${qualificacao.resultado} — ${tipoLabel}`)
  linhas.push(`Análise: ${qualificacao.motivo}`)
  linhas.push('')
  linhas.push('=== DADOS PESSOAIS ===')
  if (cliente.nome) linhas.push(`Nome: ${cliente.nome}`)
  if (cliente.cpf) linhas.push(`CPF: ${cliente.cpf}`)
  if (cliente.telefone) linhas.push(`Telefone: ${cliente.telefone}`)
  if (cliente.sexo) linhas.push(`Sexo: ${cliente.sexo}`)
  if (cliente.data_nascimento) linhas.push(`Data de Nascimento: ${cliente.data_nascimento}`)
  if (cliente.idade_calculada) linhas.push(`Idade: ${cliente.idade_calculada} anos`)

  linhas.push('')
  linhas.push('=== SITUAÇÃO CONTRIBUTIVA ===')
  if (sim(cliente.professor)) linhas.push(`É professor(a): ${sim(cliente.professor)}`)
  if (cliente.professor) {
    if (cliente.professor_rede) linhas.push(`Rede de ensino: ${cliente.professor_rede}`)
    if (cliente.professor_regime) linhas.push(`Regime previdenciário: ${cliente.professor_regime}`)
    if (cliente.professor_tempo_magisterio) linhas.push(`Tempo no magistério: ${cliente.professor_tempo_magisterio} anos`)
    if (cliente.professor_tempo_outro) linhas.push(`Tempo em outra atividade: ${cliente.professor_tempo_outro} anos`)
  }
  if (!cliente.professor) {
    if (sim(cliente.servidor_publico)) linhas.push(`Servidor público: ${sim(cliente.servidor_publico)}`)
    if (cliente.tipo_previdencia) linhas.push(`Tipo de previdência: ${cliente.tipo_previdencia}`)
  }
  if (cliente.tempo_contribuicao) linhas.push(`Tempo de contribuição registrado: ${cliente.tempo_contribuicao} anos`)
  if (sim(cliente.trabalhou_sem_registro)) linhas.push(`Trabalhou sem registro: ${sim(cliente.trabalhou_sem_registro)}`)
  if (cliente.trabalhou_sem_registro && cliente.tempo_sem_registro) linhas.push(`Tempo sem registro: ${cliente.tempo_sem_registro} anos`)
  if (cliente.trabalhou_sem_registro && cliente.sem_registro_detalhes) linhas.push(`Detalhes dos períodos sem registro:\n${cliente.sem_registro_detalhes}`)
  if (cliente.situacao_contributiva) linhas.push(`Situação contributiva atual: ${cliente.situacao_contributiva}`)
  if (cliente.tempo_parado) linhas.push(`Tempo parado: ${cliente.tempo_parado}`)
  if (sim(cliente.seguro_desemprego)) linhas.push(`Recebeu seguro-desemprego: ${sim(cliente.seguro_desemprego)}`)
  if (sim(cliente.quer_aposentar_agora)) linhas.push(`Quer se aposentar agora: ${sim(cliente.quer_aposentar_agora)}`)

  linhas.push('')
  linhas.push('=== TRABALHO RURAL E TEMPO ESPECIAL ===')
  if (sim(cliente.trabalhou_rural)) linhas.push(`Trabalhou em área rural: ${sim(cliente.trabalhou_rural)}`)
  if (cliente.trabalhou_rural) {
    if (sim(cliente.rural_atual)) linhas.push(`Trabalha em área rural atualmente: ${sim(cliente.rural_atual)}`)
    if (cliente.tempo_rural_total) linhas.push(`Total de anos no rural: ${cliente.tempo_rural_total} anos`)
    if (cliente.rural_detalhes) linhas.push(`Detalhes do trabalho rural:\n${cliente.rural_detalhes}`)
  }
  if (sim(cliente.trabalhou_insalubre)) linhas.push(`Trabalhou em ambiente insalubre/perigoso: ${sim(cliente.trabalhou_insalubre)}`)
  if (sim(cliente.profissao_risco)) linhas.push(`Profissão de risco antes de 1995: ${sim(cliente.profissao_risco)}`)

  linhas.push('')
  linhas.push('=== SAÚDE E INCAPACIDADE ===')
  if (sim(cliente.atestado_afastamento)) linhas.push(`Possui atestado de afastamento: ${sim(cliente.atestado_afastamento)}`)
  if (cliente.atestado_afastamento && cliente.atestado_data) linhas.push(`Data do atestado: ${cliente.atestado_data}`)
  if (sim(cliente.problema_saude_capacidade)) linhas.push(`Problema de saúde que reduz capacidade: ${sim(cliente.problema_saude_capacidade)}`)
  if (cliente.problema_saude_capacidade) {
    if (sim(cliente.acidente_natureza)) linhas.push(`Decorrente de acidente: ${sim(cliente.acidente_natureza)}`)
    if (cliente.incapacidade_desde) linhas.push(`Incapacidade desde: ${cliente.incapacidade_desde}`)
  }

  linhas.push('')
  linhas.push('=== RENDA E FAMÍLIA ===')
  if (cliente.faixa_renda) linhas.push(`Faixa de renda pessoal: ${cliente.faixa_renda}`)
  if (cliente.num_pessoas_casa) linhas.push(`Pessoas na residência: ${cliente.num_pessoas_casa}`)
  if (cliente.renda_familiar_total) linhas.push(`Renda familiar total: R$ ${Number(cliente.renda_familiar_total).toFixed(2)}`)
  if (qualificacao.rendaPerCapita > 0) linhas.push(`Renda per capita: R$ ${qualificacao.rendaPerCapita.toFixed(2)}`)
  if (sim(cliente.deficiencia_familiar)) linhas.push(`Familiar com deficiência/doença grave: ${sim(cliente.deficiencia_familiar)}`)
  if (cliente.deficiencia_familiar && cliente.deficiencia_parentesco) linhas.push(`Parentesco: ${cliente.deficiencia_parentesco}`)
  if (sim(cliente.cadunico)) linhas.push(`Cadastrado no CadÚnico: ${sim(cliente.cadunico)}`)

  linhas.push('')
  linhas.push('=== BENEFÍCIOS INSS ===')
  if (sim(cliente.recebe_beneficio_inss)) linhas.push(`Recebe benefício do INSS: ${sim(cliente.recebe_beneficio_inss)}`)
  if (cliente.recebe_beneficio_inss) {
    if (cliente.beneficio_tipo) linhas.push(`Tipo de benefício: ${cliente.beneficio_tipo}`)
    if (cliente.beneficio_desde) linhas.push(`Recebe desde: ${cliente.beneficio_desde}`)
  }
  if (sim(cliente.beneficio_negado)) linhas.push(`Benefício negado ou cancelado: ${sim(cliente.beneficio_negado)}`)
  if (cliente.beneficio_negado) {
    if (cliente.beneficio_negado_tipo) linhas.push(`Qual benefício: ${cliente.beneficio_negado_tipo}`)
    if (cliente.beneficio_negado_desde) linhas.push(`Quando: ${cliente.beneficio_negado_desde}`)
  }

  linhas.push('')
  linhas.push('=== MOTIVO DA VISITA ===')
  if (cliente.motivo_visita) linhas.push(`Motivo: ${cliente.motivo_visita}`)
  if (cliente.motivo_visita_outro) linhas.push(`Detalhe: ${cliente.motivo_visita_outro}`)

  linhas.push('')
  linhas.push('=== RESULTADO DA TRIAGEM ===')
  linhas.push(`Resultado: ${qualificacao.resultado} — ${tipoLabel}`)
  linhas.push(`Análise: ${qualificacao.motivo}`)

  if (qualificacao.qualificacoes && qualificacao.qualificacoes.length > 0) {
    linhas.push('')
    linhas.push('Elegível para (gratuito):')
    qualificacao.qualificacoes.forEach((q) => {
      linhas.push(`  • ${TIPO_LABELS[q.tipo] || q.tipo} — ${q.motivo}`)
    })
  }

  if (qualificacao.servicosPagos && qualificacao.servicosPagos.length > 0) {
    linhas.push('')
    linhas.push('Serviços identificados (pagos):')
    qualificacao.servicosPagos.forEach((s) => {
      linhas.push(`  • ${s.label} — ${s.valor}`)
      if (s.motivo) linhas.push(`    ${s.motivo}`)
    })
  }

  if (qualificacao.valor && (!qualificacao.servicosPagos || qualificacao.servicosPagos.length <= 1)) {
    linhas.push(`Valor: ${qualificacao.valor}`)
  }

  if (qualificacao.planejamento_pago_potencial) {
    linhas.push('Potencial para Planejamento Previdenciário Pago — renda acima de 3 SM')
  }

  if (qualificacao.projecoes && qualificacao.projecoes.length > 0) {
    linhas.push('')
    linhas.push('=== PROJEÇÕES DE DATAS ===')
    qualificacao.projecoes.forEach((p) => {
      linhas.push(`${p.dataFormatada}: ${p.descricao}`)
    })
  }

  return linhas.join('\n')
}

function SecaoResumo({ titulo, campos }) {
  const visiveis = campos.filter((c) => c.valor !== null && c.valor !== undefined && c.valor !== '')
  if (visiveis.length === 0) return null
  return (
    <div className="mb-4">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{titulo}</p>
      <div className="space-y-1">
        {visiveis.map((c, i) => (
          <div key={i} className="flex gap-2 text-sm">
            <span className="text-gray-500 shrink-0 min-w-0" style={{ minWidth: '180px' }}>{c.label}:</span>
            <span className="text-gray-800 font-medium">{c.valor}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Resultado() {
  const location = useLocation()
  const navigate = useNavigate()
  const { cliente, qualificacao } = location.state || {}

  if (!cliente || !qualificacao) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <p className="text-gray-500 mb-4">Nenhum resultado disponível.</p>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-2 bg-[#1e3a5f] text-white rounded-lg text-sm font-medium"
        >
          Nova Triagem
        </button>
      </div>
    )
  }

  const config = BADGE_CONFIG[qualificacao.resultado] || BADGE_CONFIG.BASE_DE_DADOS
  const tipoLabel = TIPO_LABELS[qualificacao.tipo] || qualificacao.tipo

  function copiarResumo() {
    const texto = gerarTextoResumo(cliente, qualificacao, tipoLabel)
    navigator.clipboard.writeText(texto).then(() => {
      alert('Resumo copiado! Agora é só colar no histórico do cliente.')
    })
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Card Principal */}
      <div className={`bg-white rounded-xl shadow-sm border-2 ${config.border} overflow-hidden mb-6`}>
        {/* Headline Banner */}
        <div className={`${config.headlineBg} px-6 py-3 text-center`}>
          <p className="text-white font-bold text-base tracking-wide">{config.headline}</p>
        </div>

        {/* Header */}
        <div className={`${config.headerBg} ${config.headerBorder} border-b px-6 py-5`}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Resultado da Triagem</p>
              <h2 className="text-2xl font-bold text-[#1e3a5f]">{cliente.nome}</h2>
              <div className="flex items-center gap-2 mt-1 text-sm text-gray-600">
                {cliente.idade_calculada && <span>{cliente.idade_calculada} anos</span>}
                {cliente.sexo && <span>• {cliente.sexo}</span>}
                {cliente.cpf && <span>• CPF: {cliente.cpf}</span>}
              </div>
            </div>
            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-full border ${config.bg} ${config.border} ${config.text} font-bold text-sm`}
            >
              <span>{config.icon}</span>
              <span>{config.label}</span>
            </div>
          </div>
        </div>

        {/* Corpo */}
        <div className="px-6 py-5 space-y-4">
          {/* Tipo */}
          <div>
            <p className="text-xs font-medium text-gray-500 mb-1">TIPO DE ATENDIMENTO</p>
            <p className="text-sm font-semibold text-gray-800">{tipoLabel}</p>
          </div>

          {/* Motivo */}
          <div>
            <p className="text-xs font-medium text-gray-500 mb-1">ANÁLISE PRINCIPAL</p>
            <p className="text-sm text-gray-700 leading-relaxed">{qualificacao.motivo}</p>
          </div>

          {/* Todas as qualificações gratuitas quando há mais de uma */}
          {qualificacao.qualificacoes && qualificacao.qualificacoes.length > 1 && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">TODAS AS QUALIFICAÇÕES IDENTIFICADAS ({qualificacao.qualificacoes.length})</p>
              <div className="space-y-2">
                {qualificacao.qualificacoes.map((q, i) => (
                  <div key={i} className="flex gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <span className="text-green-600 font-bold text-sm mt-0.5">{i + 1}.</span>
                    <div>
                      <p className="text-xs font-semibold text-green-800">{TIPO_LABELS[q.tipo] || q.tipo}</p>
                      <p className="text-xs text-green-700 mt-0.5">{q.motivo}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Serviços identificados — múltiplos */}
          {qualificacao.servicosPagos && qualificacao.servicosPagos.length > 1 && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">SERVIÇOS IDENTIFICADOS</p>
              <div className="space-y-2">
                {qualificacao.servicosPagos.map((s, i) => (
                  <div key={i} className="p-3 bg-yellow-50 border border-yellow-300 rounded-lg">
                    <p className="text-sm font-bold text-yellow-900">{s.label}</p>
                    <p className="text-xs text-yellow-700 mt-0.5">{s.motivo}</p>
                    <p className="text-sm font-semibold text-yellow-800 mt-1">💰 {s.valor}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Valor — serviço único */}
          {qualificacao.valor && (!qualificacao.servicosPagos || qualificacao.servicosPagos.length <= 1) && (
            <div className="p-3 bg-yellow-50 border border-yellow-300 rounded-lg">
              <p className="text-xs font-medium text-yellow-700 mb-1">VALOR DO ATENDIMENTO</p>
              <p className="text-base font-bold text-yellow-900">{qualificacao.valor}</p>
            </div>
          )}

          {/* Serviços pagos adicionais mesmo para QUALIFICADO */}
          {qualificacao.resultado === 'QUALIFICADO' && qualificacao.servicosPagos && qualificacao.servicosPagos.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">SERVIÇOS ADICIONAIS IDENTIFICADOS</p>
              <div className="space-y-2">
                {qualificacao.servicosPagos.map((s, i) => (
                  <div key={i} className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm font-bold text-yellow-900">{s.label}</p>
                    <p className="text-xs text-yellow-700 mt-0.5">{s.motivo}</p>
                    <p className="text-sm font-semibold text-yellow-800 mt-1">💰 {s.valor}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Flag planejamento pago */}
          {qualificacao.planejamento_pago_potencial && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg">
              <p className="text-sm text-amber-800 font-medium">
                ⚠️ Renda acima de 3 SM — verificar interesse em planejamento previdenciário pago no atendimento
              </p>
            </div>
          )}

          {/* Renda per capita */}
          {qualificacao.rendaPerCapita > 0 && (
            <div className="text-xs text-gray-500">
              Renda per capita calculada: <strong>R$ {qualificacao.rendaPerCapita.toFixed(2)}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Projeções */}
      {qualificacao.projecoes && qualificacao.projecoes.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h3 className="text-base font-semibold text-[#1e3a5f] mb-4">
            Projeções de Datas
          </h3>
          <p className="text-xs text-gray-500 mb-3">
            Datas estimadas em que o cliente atingirá os requisitos da triagem para atendimento gratuito:
          </p>
          <div className="space-y-3">
            {qualificacao.projecoes.map((p, i) => (
              <div
                key={i}
                className="flex items-start gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg"
              >
                <span className="text-base mt-0.5">📅</span>
                <div>
                  <p className="text-sm font-medium text-gray-800 capitalize">{p.dataFormatada}</p>
                  <p className="text-xs text-gray-600 mt-0.5">{p.descricao}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resumo das Respostas — para copiar no histórico do cliente */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-base font-semibold text-[#1e3a5f]">Resumo das Respostas</h3>
            <p className="text-xs text-gray-500 mt-0.5">Copie e cole no histórico de registro do cliente</p>
          </div>
          <button
            onClick={copiarResumo}
            className="flex items-center gap-2 px-4 py-2 bg-[#1e3a5f] text-white rounded-lg text-sm font-medium hover:bg-[#2d4f7c] transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Copiar Tudo
          </button>
        </div>

        <div className="px-6 py-5">
          <SecaoResumo
            titulo="Dados Pessoais"
            campos={[
              { label: 'Nome', valor: val(cliente.nome) },
              { label: 'CPF', valor: val(cliente.cpf) },
              { label: 'Telefone', valor: val(cliente.telefone) },
              { label: 'Sexo', valor: val(cliente.sexo) },
              { label: 'Data de Nascimento', valor: val(cliente.data_nascimento) },
              { label: 'Idade', valor: cliente.idade_calculada ? `${cliente.idade_calculada} anos` : null },
            ]}
          />

          <SecaoResumo
            titulo="Situação Contributiva"
            campos={[
              { label: 'É professor(a)', valor: sim(cliente.professor) },
              { label: 'Rede de ensino', valor: val(cliente.professor_rede) },
              { label: 'Regime previdenciário', valor: val(cliente.professor_regime) },
              { label: 'Tempo no magistério', valor: cliente.professor_tempo_magisterio ? `${cliente.professor_tempo_magisterio} anos` : null },
              { label: 'Tempo em outra atividade', valor: cliente.professor_tempo_outro ? `${cliente.professor_tempo_outro} anos` : null },
              { label: 'Servidor público', valor: sim(cliente.servidor_publico) },
              { label: 'Tipo de previdência', valor: val(cliente.tipo_previdencia) },
              { label: 'Tempo de contribuição registrado', valor: cliente.tempo_contribuicao ? `${cliente.tempo_contribuicao} anos` : null },
              { label: 'Trabalhou sem registro', valor: sim(cliente.trabalhou_sem_registro) },
              { label: 'Tempo sem registro', valor: cliente.tempo_sem_registro ? `${cliente.tempo_sem_registro} anos` : null },
              { label: 'Detalhes dos períodos sem registro', valor: val(cliente.sem_registro_detalhes) },
              { label: 'Situação contributiva atual', valor: val(cliente.situacao_contributiva) },
              { label: 'Tempo parado', valor: val(cliente.tempo_parado) },
              { label: 'Recebeu seguro-desemprego', valor: sim(cliente.seguro_desemprego) },
              { label: 'Quer se aposentar agora', valor: sim(cliente.quer_aposentar_agora) },
            ]}
          />

          <SecaoResumo
            titulo="Trabalho Rural e Tempo Especial"
            campos={[
              { label: 'Trabalhou em área rural', valor: sim(cliente.trabalhou_rural) },
              { label: 'Trabalha em área rural atualmente', valor: sim(cliente.rural_atual) },
              { label: 'Total de anos no rural', valor: cliente.tempo_rural_total ? `${cliente.tempo_rural_total} anos` : null },
              { label: 'Detalhes do trabalho rural', valor: val(cliente.rural_detalhes) },
              { label: 'Trabalhou em ambiente insalubre/perigoso', valor: sim(cliente.trabalhou_insalubre) },
              { label: 'Profissão de risco antes de 1995', valor: sim(cliente.profissao_risco) },
            ]}
          />

          <SecaoResumo
            titulo="Saúde e Incapacidade"
            campos={[
              { label: 'Possui atestado de afastamento', valor: sim(cliente.atestado_afastamento) },
              { label: 'Data do atestado', valor: val(cliente.atestado_data) },
              { label: 'Problema de saúde que reduz capacidade', valor: sim(cliente.problema_saude_capacidade) },
              { label: 'Decorrente de acidente', valor: sim(cliente.acidente_natureza) },
              { label: 'Incapacidade desde', valor: val(cliente.incapacidade_desde) },
            ]}
          />

          <SecaoResumo
            titulo="Renda e Família"
            campos={[
              { label: 'Faixa de renda pessoal', valor: val(cliente.faixa_renda) },
              { label: 'Pessoas na residência', valor: val(cliente.num_pessoas_casa) },
              { label: 'Renda familiar total', valor: cliente.renda_familiar_total ? `R$ ${Number(cliente.renda_familiar_total).toFixed(2)}` : null },
              { label: 'Renda per capita', valor: qualificacao.rendaPerCapita > 0 ? `R$ ${qualificacao.rendaPerCapita.toFixed(2)}` : null },
              { label: 'Familiar com deficiência/doença grave', valor: sim(cliente.deficiencia_familiar) },
              { label: 'Parentesco', valor: val(cliente.deficiencia_parentesco) },
              { label: 'Cadastrado no CadÚnico', valor: sim(cliente.cadunico) },
            ]}
          />

          <SecaoResumo
            titulo="Benefícios INSS"
            campos={[
              { label: 'Recebe benefício do INSS', valor: sim(cliente.recebe_beneficio_inss) },
              { label: 'Tipo de benefício', valor: val(cliente.beneficio_tipo) },
              { label: 'Recebe desde', valor: val(cliente.beneficio_desde) },
              { label: 'Benefício negado ou cancelado', valor: sim(cliente.beneficio_negado) },
              { label: 'Qual benefício foi negado', valor: val(cliente.beneficio_negado_tipo) },
              { label: 'Negado/cancelado quando', valor: val(cliente.beneficio_negado_desde) },
            ]}
          />

          <SecaoResumo
            titulo="Motivo da Visita"
            campos={[
              { label: 'Motivo', valor: val(cliente.motivo_visita) },
              { label: 'Detalhe', valor: val(cliente.motivo_visita_outro) },
            ]}
          />

          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Resultado da Triagem</p>
            <div className="space-y-1 text-sm mb-3">
              <div className="flex gap-2">
                <span className="text-gray-500 shrink-0" style={{ minWidth: '180px' }}>Resultado:</span>
                <span className="text-gray-800 font-medium">{qualificacao.resultado} — {tipoLabel}</span>
              </div>
              <div className="flex gap-2">
                <span className="text-gray-500 shrink-0" style={{ minWidth: '180px' }}>Análise:</span>
                <span className="text-gray-800 font-medium">{qualificacao.motivo}</span>
              </div>
              {qualificacao.valor && (!qualificacao.servicosPagos || qualificacao.servicosPagos.length <= 1) && (
                <div className="flex gap-2">
                  <span className="text-gray-500 shrink-0" style={{ minWidth: '180px' }}>Valor:</span>
                  <span className="text-gray-800 font-medium">{qualificacao.valor}</span>
                </div>
              )}
            </div>

            {/* Qualificações gratuitas */}
            {qualificacao.qualificacoes && qualificacao.qualificacoes.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-green-700 mb-1">Elegível para (gratuito):</p>
                <div className="space-y-1">
                  {qualificacao.qualificacoes.map((q, i) => (
                    <div key={i} className="flex gap-2 text-sm pl-2 border-l-2 border-green-400">
                      <span className="text-gray-800 font-medium">{TIPO_LABELS[q.tipo] || q.tipo}</span>
                      <span className="text-gray-500">— {q.motivo}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Serviços pagos */}
            {qualificacao.servicosPagos && qualificacao.servicosPagos.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-yellow-700 mb-1">Serviços identificados (pagos):</p>
                <div className="space-y-1">
                  {qualificacao.servicosPagos.map((s, i) => (
                    <div key={i} className="flex gap-2 text-sm pl-2 border-l-2 border-yellow-400">
                      <span className="text-gray-800 font-medium">{s.label}</span>
                      <span className="text-gray-500">— {s.valor}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Planejamento pago potencial */}
            {qualificacao.planejamento_pago_potencial && (
              <div className="text-sm pl-2 border-l-2 border-amber-400">
                <span className="text-gray-800 font-medium">Potencial para Planejamento Previdenciário Pago</span>
                <span className="text-gray-500"> — renda acima de 3 SM</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ações */}
      <div className="flex flex-col sm:flex-row gap-3 pb-6">
        <button
          onClick={() => navigate('/')}
          className="flex-1 px-6 py-3 bg-[#1e3a5f] text-white rounded-lg text-sm font-medium hover:bg-[#2d4f7c] transition-colors text-center"
        >
          Salvar e Novo Atendimento
        </button>
        <button
          onClick={() => navigate(-1)}
          className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors text-center"
        >
          Voltar
        </button>
        <button
          onClick={() => navigate('/clientes')}
          className="flex-1 px-6 py-3 border border-[#3b82f6] text-[#3b82f6] rounded-lg text-sm font-medium hover:bg-blue-50 transition-colors text-center"
        >
          Ver Todos os Clientes
        </button>
      </div>
    </div>
  )
}
