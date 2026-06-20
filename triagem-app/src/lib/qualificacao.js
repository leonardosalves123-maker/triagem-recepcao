import { differenceInYears, addYears, addMonths, format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const SALARIO_MINIMO = 1621.0
const MEIO_SALARIO = 810.5

export function calcularIdade(dataNascimento) {
  if (!dataNascimento) return 0
  const nascimento = new Date(dataNascimento + 'T00:00:00')
  return differenceInYears(new Date(), nascimento)
}

function formatarData(data) {
  return format(data, "MMMM/yyyy", { locale: ptBR })
}

function calcularDataParaIdade(dataNascimento, idadeAlvo) {
  const nascimento = new Date(dataNascimento + 'T00:00:00')
  return addYears(nascimento, idadeAlvo)
}

function calcularDataParaTC(dataNascimento, tcAtual, tcAlvo, situacaoContributiva) {
  if (situacaoContributiva === 'Parou de contribuir') return null
  const anosNecessarios = tcAlvo - tcAtual
  if (anosNecessarios <= 0) return new Date()
  return addYears(new Date(), anosNecessarios)
}

export function qualificarCliente(dados) {
  const {
    nome,
    sexo,
    data_nascimento,
    professor,
    professor_rede,
    professor_regime,
    professor_tempo_magisterio,
    professor_tempo_outro,
    servidor_publico,
    tipo_previdencia,
    servidor_tempo_rpps,
    servidor_tempo_inss,
    tempo_contribuicao,
    situacao_contributiva,
    tempo_parado,
    quer_aposentar_agora,
    trabalhou_rural,
    rural_atual,
    tempo_rural_total,
    trabalhou_insalubre,
    profissao_risco,
    atestado_afastamento,
    problema_saude_capacidade,
    acidente_natureza,
    beneficio_tipo,
    e_bpc,
    num_pessoas_casa,
    renda_familiar_total,
    deficiencia_familiar,
    cadunico,
    recebe_beneficio_inss,
    beneficio_negado,
    motivo_visita,
    seguro_desemprego,
    trabalhou_sem_registro,
    tempo_sem_registro,
  } = dados

  const idade = calcularIdade(data_nascimento)
  const numPessoas = parseInt(num_pessoas_casa) || 1
  const rendaTotal = parseFloat(renda_familiar_total) || 0
  const rendaPerCapita = numPessoas > 0 ? rendaTotal / numPessoas : rendaTotal
  const tempoRural = parseFloat(tempo_rural_total) || 0
  const temTempoEspecial = trabalhou_insalubre === true || profissao_risco === true

  // Professor / magistério
  const isProfessor = professor === true
  const tcProfessor = isProfessor ? (parseFloat(professor_tempo_magisterio) || 0) : 0
  const alertaRegimeMisto = isProfessor && (professor_regime === 'RPPS' || professor_regime === 'Ambos')

  // Tempo comum: para professor usa professor_tempo_outro; para servidor misto usa rpps+inss; demais usa tempo_contribuicao
  const isServMisto = !isProfessor && tipo_previdencia === 'Ambos'
  const tcServRPPS = parseFloat(servidor_tempo_rpps) || 0
  const tcServINSS = parseFloat(servidor_tempo_inss) || 0
  const tc = parseFloat(tempo_contribuicao) || 0
  const tcComum = isProfessor
    ? (parseFloat(professor_tempo_outro) || 0)
    : isServMisto
      ? tcServRPPS + tcServINSS
      : tc

  const tcBase = tcProfessor + tcComum

  // TC efetivo: soma TODOS os tempos informados (base + rural + sem registro)
  const temRuralContavel = trabalhou_rural === true || rural_atual === true
  const temSemRegistro = trabalhou_sem_registro === true
  const tempoSemRegistro = parseFloat(tempo_sem_registro) || 0
  const tcEfetivo = tcBase
    + (temRuralContavel && tempoRural > 0 ? tempoRural : 0)
    + (temSemRegistro && tempoSemRegistro > 0 ? tempoSemRegistro : 0)

  // Sufixo explicativo para motivos de qualificação
  function sufixoTC() {
    const partes = []
    if (isProfessor && tcProfessor > 0) partes.push(`${tcProfessor} anos magistério`)
    if (isProfessor && tcComum > 0) partes.push(`${tcComum} anos outros`)
    else if (isServMisto) {
      if (tcServRPPS > 0) partes.push(`${tcServRPPS} anos RPPS`)
      if (tcServINSS > 0) partes.push(`${tcServINSS} anos INSS`)
    } else if (!isProfessor && tc > 0) partes.push(`${tc} anos INSS`)
    if (temRuralContavel && tempoRural > 0) partes.push(`${tempoRural} anos rural`)
    if (temSemRegistro && tempoSemRegistro > 0) partes.push(`${tempoSemRegistro} anos s/ registro`)
    return partes.length > 1 ? ` (${partes.join(' + ')})` : ''
  }

  // ── COLETAR TODAS AS QUALIFICAÇÕES GRATUITAS ───────────────────────────
  const qualificacoes = []

  // 1. Benefício negado
  if (beneficio_negado === true) {
    qualificacoes.push({
      tipo: 'qualificado_negativa',
      motivo: 'Benefício negado ou cancelado — necessária análise do motivo da negativa',
    })
  }

  // 2. BPC/LOAS Idoso
  if (e_bpc === true && idade >= 63 && rendaPerCapita <= MEIO_SALARIO) {
    let m = `BPC/LOAS Idoso — ${idade} anos com renda per capita de R$ ${rendaPerCapita.toFixed(2)}`
    if (cadunico === true) m += ' (CadÚnico confirmado)'
    qualificacoes.push({ tipo: 'qualificado_bpc_idoso', motivo: m })
  }

  // 3. BPC/LOAS Deficiência
  if (e_bpc === true && deficiencia_familiar === true && rendaPerCapita <= MEIO_SALARIO) {
    qualificacoes.push({
      tipo: 'qualificado_bpc_deficiencia',
      motivo: `BPC/LOAS Deficiência — renda per capita de R$ ${rendaPerCapita.toFixed(2)} com deficiência/doença de longo prazo`,
    })
  }

  // 4. Incapacidade — qualifica sempre que houver atestado OU redução de capacidade declarada
  if (atestado_afastamento === true) {
    qualificacoes.push({
      tipo: 'qualificado_incapacidade',
      motivo: 'Atestado médico de afastamento — elegível para benefício por incapacidade',
    })
  } else if (problema_saude_capacidade === true) {
    const beneficioIncapacidadeEmCurso = recebe_beneficio_inss === true &&
      typeof beneficio_tipo === 'string' &&
      /auxílio[- ]?doença|aposentadoria por invalidez|incapacidade/i.test(beneficio_tipo)
    let motivoInc
    if (acidente_natureza === true && beneficioIncapacidadeEmCurso) {
      motivoInc = 'Redução de capacidade decorrente de acidente, com benefício por incapacidade em curso — avaliar auxílio-acidente, conversão e revisão'
    } else if (acidente_natureza === true) {
      motivoInc = 'Redução de capacidade para o trabalho decorrente de acidente — elegível para análise de auxílio-acidente'
    } else if (beneficioIncapacidadeEmCurso) {
      motivoInc = 'Redução de capacidade com benefício por incapacidade em curso — avaliar revisão, conversão ou auxílio-acidente'
    } else {
      motivoInc = 'Problema de saúde com redução da capacidade para o trabalho — avaliar auxílio-acidente, auxílio-doença ou aposentadoria por invalidez'
    }
    qualificacoes.push({
      tipo: 'qualificado_incapacidade',
      motivo: motivoInc,
    })
  }

  // 5. Professor/Magistério
  if (isProfessor) {
    if (sexo === 'Feminino' && tcProfessor >= 25 && idade >= 57) {
      let m = `Professora com ${tcProfessor} anos de magistério e ${idade} anos de idade — elegível por aposentadoria especial (mín. 25 anos magistério + 57 anos)`
      if (tcComum > 0) m += `. Possui ainda ${tcComum} anos de TC comum`
      qualificacoes.push({ tipo: 'qualificado_professor_mulher', motivo: m })
    } else if (sexo === 'Feminino' && tcProfessor >= 23 && idade >= 50) {
      let m = `Professora com ${tcProfessor} anos de magistério e ${idade} anos de idade — potencial elegibilidade por regra de transição (mín. 23 anos magistério + 50 anos)`
      if (tcComum > 0) m += `. Possui ainda ${tcComum} anos de TC comum`
      qualificacoes.push({ tipo: 'qualificado_professor_mulher', motivo: m })
    }
    if (sexo === 'Masculino' && tcProfessor >= 30 && idade >= 60) {
      let m = `Professor com ${tcProfessor} anos de magistério e ${idade} anos de idade — elegível por aposentadoria especial (mín. 30 anos magistério + 60 anos)`
      if (tcComum > 0) m += `. Possui ainda ${tcComum} anos de TC comum`
      qualificacoes.push({ tipo: 'qualificado_professor_homem', motivo: m })
    } else if (sexo === 'Masculino' && tcProfessor >= 28 && idade >= 53) {
      let m = `Professor com ${tcProfessor} anos de magistério e ${idade} anos de idade — potencial elegibilidade por regra de transição (mín. 28 anos magistério + 53 anos)`
      if (tcComum > 0) m += `. Possui ainda ${tcComum} anos de TC comum`
      qualificacoes.push({ tipo: 'qualificado_professor_homem', motivo: m })
    }
  }

  // 6. Aposentadoria — HOMEM (avalia TODAS as hipóteses)
  if (sexo === 'Masculino') {
    if (idade >= 60) {
      qualificacoes.push({
        tipo: 'qualificado_aposentadoria_homem_idade',
        motivo: `Homem com ${idade} anos — elegível por critério de idade (60+ anos)`,
      })
    }
    if (idade >= 50 && tcEfetivo >= 28 && temTempoEspecial) {
      qualificacoes.push({
        tipo: 'qualificado_aposentadoria_homem_tc_especial',
        motivo: `Homem ${idade} anos, ${tcEfetivo} anos de contribuição${sufixoTC()} com tempo especial`,
      })
    }
    if (tcEfetivo >= 33) {
      qualificacoes.push({
        tipo: 'qualificado_aposentadoria_homem_tc_alto',
        motivo: `Homem com ${tcEfetivo} anos de contribuição${sufixoTC()} — elegível por tempo de contribuição`,
      })
    }
    if (rural_atual === true && idade >= 55 && tempoRural >= 10) {
      qualificacoes.push({
        tipo: 'qualificado_aposentadoria_homem_rural',
        motivo: `Homem ${idade} anos, atividade rural recente com ${tempoRural} anos rural`,
      })
    }
  }

  // 7. Aposentadoria — MULHER (avalia TODAS as hipóteses)
  if (sexo === 'Feminino') {
    if (idade >= 57) {
      qualificacoes.push({
        tipo: 'qualificado_aposentadoria_mulher_idade',
        motivo: `Mulher com ${idade} anos — elegível por critério de idade (57+ anos)`,
      })
    }
    if (idade >= 50 && tcEfetivo >= 23 && temTempoEspecial) {
      qualificacoes.push({
        tipo: 'qualificado_aposentadoria_mulher_tc_especial',
        motivo: `Mulher ${idade} anos, ${tcEfetivo} anos de contribuição${sufixoTC()} com tempo especial`,
      })
    }
    if (tcEfetivo >= 28) {
      qualificacoes.push({
        tipo: 'qualificado_aposentadoria_mulher_tc_alto',
        motivo: `Mulher com ${tcEfetivo} anos de contribuição${sufixoTC()} — elegível por regra de transição`,
      })
    }
    if (rural_atual === true && idade >= 50 && tempoRural >= 10) {
      qualificacoes.push({
        tipo: 'qualificado_aposentadoria_mulher_rural',
        motivo: `Mulher ${idade} anos, atividade rural recente com ${tempoRural} anos rural`,
      })
    }
  }

  // ── DETERMINAR RESULTADO PRINCIPAL ──────────────────────────────────────
  let resultado = null
  let tipo = null
  let motivo = null
  let valor = null
  let planejamento_pago_potencial = false

  if (qualificacoes.length > 0) {
    resultado = 'QUALIFICADO'
    tipo = qualificacoes[0].tipo
    motivo = qualificacoes[0].motivo
  }

  // ── COLETAR SERVIÇOS PAGOS ───────────────────────────────────────────────
  const servicosPagos = []

  // Guias / Qualidade de Segurado — SEMPRE que parou de contribuir
  if (situacao_contributiva === 'Parou de contribuir') {
    servicosPagos.push({
      tipo: 'pago_contribuicao_parada',
      label: 'Qualidade de Segurado — Emissão de Guias',
      valor: 'R$ 150,00 em até 3x  |  PIX com 5% de desconto (R$ 142,50)',
      motivo: 'Contribuição pausada — orientação sobre período de graça, manutenção da qualidade de segurado e emissão de guias',
    })
  }

  // Planejamento previdenciário — jovem OU próximo dos requisitos de professor
  const anosParaTransicaoM = isProfessor && sexo === 'Masculino'
    ? Math.max(28 - tcProfessor, 53 - idade, 0)
    : null
  const anosParaTransicaoF = isProfessor && sexo === 'Feminino'
    ? Math.max(23 - tcProfessor, 50 - idade, 0)
    : null
  const professorProximoTransicao =
    (anosParaTransicaoM !== null && anosParaTransicaoM > 0 && anosParaTransicaoM <= 5) ||
    (anosParaTransicaoF !== null && anosParaTransicaoF > 0 && anosParaTransicaoF <= 5)

  if (idade < 50) {
    servicosPagos.push({
      tipo: 'pago_planejamento',
      label: 'Planejamento Previdenciário',
      valor: 'R$ 500,00 em até 3x  |  PIX com 5% de desconto (R$ 475,00)',
      motivo: 'Perfil jovem — recomendado planejamento previdenciário para otimizar contribuições e antecipar a aposentadoria',
    })
  } else if (professorProximoTransicao && situacao_contributiva !== 'Parou de contribuir') {
    const anosRestantes = anosParaTransicaoM ?? anosParaTransicaoF
    servicosPagos.push({
      tipo: 'pago_planejamento',
      label: 'Planejamento Previdenciário',
      valor: 'R$ 500,00 em até 3x  |  PIX com 5% de desconto (R$ 475,00)',
      motivo: `Professor(a) a ${anosRestantes} ano(s) dos requisitos de transição — planejamento para antecipar e otimizar a concessão do benefício`,
    })
  }

  // Catch-all: todo cliente sem qualificação gratuita recebe pelo menos planejamento pago
  if (qualificacoes.length === 0 && !servicosPagos.some(s => s.tipo === 'pago_planejamento')) {
    const motivoCatchAll = isProfessor
      ? 'Análise do tempo de magistério e planejamento para atingir os requisitos de aposentadoria especial de professor(a)'
      : situacao_contributiva === 'Parou de contribuir'
        ? 'Análise da situação previdenciária — avaliação do período de graça, direitos adquiridos e estratégia para retomada das contribuições'
        : 'Análise individualizada da situação previdenciária — avaliação de direitos, projeções e estratégia de aposentadoria'
    servicosPagos.push({
      tipo: 'pago_planejamento',
      label: 'Planejamento Previdenciário',
      valor: 'R$ 500,00 em até 3x  |  PIX com 5% de desconto (R$ 475,00)',
      motivo: motivoCatchAll,
    })
  }

  // Todos os não-qualificados → ATENDIMENTO_PAGO
  if (!resultado && servicosPagos.length > 0) {
    resultado = 'ATENDIMENTO_PAGO'
    if (servicosPagos.length === 1) {
      tipo = servicosPagos[0].tipo
      motivo = servicosPagos[0].motivo
      valor = servicosPagos[0].valor
    } else {
      tipo = 'pago_multiplos'
      motivo = `${servicosPagos.length} serviços identificados: ${servicosPagos.map(s => s.label).join(' | ')}`
    }
  }

  // FLAG: renda alta para qualificados
  if (resultado === 'QUALIFICADO' && rendaTotal > 3 * SALARIO_MINIMO) {
    planejamento_pago_potencial = true
  }

  // Projeções de datas
  const projecoes = calcularProjecoes({
    data_nascimento,
    idade,
    sexo,
    tcEfetivo,
    tcProfessor,
    isProfessor,
    situacao_contributiva,
    temTempoEspecial,
    rural_atual,
    tempoRural,
    temRuralContavel,
  })

  return {
    resultado,
    tipo,
    motivo,
    valor,
    qualificacoes,
    servicosPagos,
    planejamento_pago_potencial,
    alertaRegimeMisto,
    projecoes,
    idade,
    rendaPerCapita,
  }
}

function calcularProjecoes({
  data_nascimento,
  idade,
  sexo,
  tcEfetivo,
  tcProfessor,
  isProfessor,
  situacao_contributiva,
  temTempoEspecial,
  rural_atual,
  tempoRural,
  temRuralContavel,
}) {
  if (!data_nascimento) return []

  const projecoes = []
  const contribuindo = situacao_contributiva !== 'Parou de contribuir'

  // Projeções específicas para professor
  if (isProfessor && contribuindo) {
    if (sexo === 'Feminino') {
      // Regra de transição: 23 anos magistério + 50 anos
      if (tcProfessor < 23 || idade < 50) {
        const dataTC23 = tcProfessor < 23 ? addYears(new Date(), 23 - tcProfessor) : new Date()
        const dataIdade50 = calcularDataParaIdade(data_nascimento, 50)
        const dataMaisLonge = dataTC23 > dataIdade50 ? dataTC23 : dataIdade50
        if (dataMaisLonge > new Date()) {
          const faltaTC = tcProfessor < 23 ? ` magistério (faltam ${23 - tcProfessor} anos)` : ''
          const faltaIdade = idade < 50 ? ` idade mín. 50 anos` : ''
          const falta = [faltaTC, faltaIdade].filter(Boolean).join(' e ')
          projecoes.push({
            descricao: `Atingirá condições de professora (transição: 23 anos magistério + 50 anos) — falta: ${falta}`,
            data: dataMaisLonge,
            dataFormatada: formatarData(dataMaisLonge),
          })
        }
      }
      // Regra permanente: 25 anos magistério + 57 anos
      if (tcProfessor < 25 || idade < 57) {
        const dataTC25 = tcProfessor < 25 ? addYears(new Date(), 25 - tcProfessor) : new Date()
        const dataIdade57 = calcularDataParaIdade(data_nascimento, 57)
        const dataMaisLonge = dataTC25 > dataIdade57 ? dataTC25 : dataIdade57
        if (dataMaisLonge > new Date()) {
          projecoes.push({
            descricao: `Atingirá condições de professora (regra permanente: 25 anos magistério + 57 anos)`,
            data: dataMaisLonge,
            dataFormatada: formatarData(dataMaisLonge),
          })
        }
      }
    }
    if (sexo === 'Masculino') {
      // Regra de transição: 28 anos magistério + 53 anos
      if (tcProfessor < 28 || idade < 53) {
        const dataTC28 = tcProfessor < 28 ? addYears(new Date(), 28 - tcProfessor) : new Date()
        const dataIdade53 = calcularDataParaIdade(data_nascimento, 53)
        const dataMaisLonge = dataTC28 > dataIdade53 ? dataTC28 : dataIdade53
        if (dataMaisLonge > new Date()) {
          const faltaTC = tcProfessor < 28 ? ` magistério (faltam ${28 - tcProfessor} anos)` : ''
          const faltaIdade = idade < 53 ? ` idade mín. 53 anos` : ''
          const falta = [faltaTC, faltaIdade].filter(Boolean).join(' e ')
          projecoes.push({
            descricao: `Atingirá condições de professor (transição: 28 anos magistério + 53 anos) — falta: ${falta}`,
            data: dataMaisLonge,
            dataFormatada: formatarData(dataMaisLonge),
          })
        }
      }
      // Regra permanente: 30 anos magistério + 60 anos
      if (tcProfessor < 30 || idade < 60) {
        const dataTC30 = tcProfessor < 30 ? addYears(new Date(), 30 - tcProfessor) : new Date()
        const dataIdade60 = calcularDataParaIdade(data_nascimento, 60)
        const dataMaisLonge = dataTC30 > dataIdade60 ? dataTC30 : dataIdade60
        if (dataMaisLonge > new Date()) {
          projecoes.push({
            descricao: `Atingirá condições de professor (regra permanente: 30 anos magistério + 60 anos)`,
            data: dataMaisLonge,
            dataFormatada: formatarData(dataMaisLonge),
          })
        }
      }
    }
  }

  if (sexo === 'Masculino') {
    // 60 anos
    if (idade < 60) {
      const data = calcularDataParaIdade(data_nascimento, 60)
      projecoes.push({
        descricao: 'Atingirá 60 anos — elegível por critério de idade',
        data,
        dataFormatada: formatarData(data),
      })
    }

    // 50 anos E 28 anos TC com tempo especial
    if (temTempoEspecial && (idade < 50 || tcEfetivo < 28)) {
      const dataIdade50 = calcularDataParaIdade(data_nascimento, 50)
      const dataTC28 = calcularDataParaTC(data_nascimento, tcEfetivo, 28, situacao_contributiva)
      if (dataTC28) {
        const dataMaisLonge = dataIdade50 > dataTC28 ? dataIdade50 : dataTC28
        projecoes.push({
          descricao: `Atingirá 50 anos E 28 anos de TC${temRuralContavel && tempoRural > 0 ? ` (incluindo ${tempoRural} anos rural)` : ''} (com tempo especial) — elegível por TC especial`,
          data: dataMaisLonge,
          dataFormatada: formatarData(dataMaisLonge),
        })
      }
    }

    // 33 anos TC
    if (tcEfetivo < 33 && contribuindo) {
      const dataTC33 = calcularDataParaTC(data_nascimento, tcEfetivo, 33, situacao_contributiva)
      if (dataTC33) {
        projecoes.push({
          descricao: `Completará 33 anos de TC${temRuralContavel && tempoRural > 0 ? ` (incluindo ${tempoRural} anos rural)` : ''} — elegível por tempo de contribuição`,
          data: dataTC33,
          dataFormatada: formatarData(dataTC33),
        })
      }
    }

    // 55 anos E 10 anos rural (se rural_atual)
    if (rural_atual === true && (idade < 55 || tempoRural < 10)) {
      const dataIdade55 = calcularDataParaIdade(data_nascimento, 55)
      projecoes.push({
        descricao: 'Atingirá 55 anos com atividade rural — verificar acúmulo de 10 anos de rural',
        data: dataIdade55,
        dataFormatada: formatarData(dataIdade55),
      })
    }
  }

  if (sexo === 'Feminino') {
    // 57 anos
    if (idade < 57) {
      const data = calcularDataParaIdade(data_nascimento, 57)
      projecoes.push({
        descricao: 'Atingirá 57 anos — elegível por critério de idade',
        data,
        dataFormatada: formatarData(data),
      })
    }

    // 50 anos E 23 anos TC com tempo especial
    if (temTempoEspecial && (idade < 50 || tcEfetivo < 23)) {
      const dataIdade50 = calcularDataParaIdade(data_nascimento, 50)
      const dataTC23 = calcularDataParaTC(data_nascimento, tcEfetivo, 23, situacao_contributiva)
      if (dataTC23) {
        const dataMaisLonge = dataIdade50 > dataTC23 ? dataIdade50 : dataTC23
        projecoes.push({
          descricao: `Atingirá 50 anos E 23 anos de TC${temRuralContavel && tempoRural > 0 ? ` (incluindo ${tempoRural} anos rural)` : ''} (com tempo especial) — elegível por TC especial`,
          data: dataMaisLonge,
          dataFormatada: formatarData(dataMaisLonge),
        })
      }
    }

    // 28 anos TC
    if (tcEfetivo < 28 && contribuindo) {
      const dataTC28 = calcularDataParaTC(data_nascimento, tcEfetivo, 28, situacao_contributiva)
      if (dataTC28) {
        projecoes.push({
          descricao: `Completará 28 anos de TC${temRuralContavel && tempoRural > 0 ? ` (incluindo ${tempoRural} anos rural)` : ''} — elegível por regra de transição`,
          data: dataTC28,
          dataFormatada: formatarData(dataTC28),
        })
      }
    }

    // 50 anos E 10 anos rural (se rural_atual)
    if (rural_atual === true && (idade < 50 || tempoRural < 10)) {
      const dataIdade50 = calcularDataParaIdade(data_nascimento, 50)
      projecoes.push({
        descricao: 'Atingirá 50 anos com atividade rural — verificar acúmulo de 10 anos de rural',
        data: dataIdade50,
        dataFormatada: formatarData(dataIdade50),
      })
    }
  }

  // BPC: 63 anos
  if (idade < 63) {
    const data = calcularDataParaIdade(data_nascimento, 63)
    projecoes.push({
      descricao: 'Atingirá 63 anos — reavaliar critérios de BPC/LOAS',
      data,
      dataFormatada: formatarData(data),
    })
  }

  // Ordenar por data mais próxima
  projecoes.sort((a, b) => a.data - b.data)

  // Remover datas passadas e converter para objeto serializável
  return projecoes
    .filter(p => p.data > new Date())
    .map(p => ({
      descricao: p.descricao,
      dataFormatada: p.dataFormatada,
    }))
}
