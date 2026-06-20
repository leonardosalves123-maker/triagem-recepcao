import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { calcularIdade, qualificarCliente } from '../lib/qualificacao'
import { inserirCliente } from '../lib/storage'

const RESPONSAVEIS = ['Leonardo', 'Mariana', 'Andreila', 'Maria Tereza', 'Arthur', 'Ana Carolina', 'Outros']

const campoInicial = {
  responsavel_triagem: '',
  responsavel_outro: '',
  nome: '',
  cpf: '',
  telefone: '',
  sexo: '',
  data_nascimento: '',
  professor: '',
  professor_rede: '',
  professor_regime: '',
  professor_tempo_magisterio: '',
  professor_tempo_outro: '',
  servidor_publico: '',
  tipo_previdencia: '',
  tempo_contribuicao: '',
  situacao_contributiva: '',
  tempo_parado: '',
  quer_aposentar_agora: '',
  trabalhou_rural: '',
  rural_atual: '',
  tempo_rural_total: '',
  prova_material_rural: '',
  rural_detalhes: '',
  trabalhou_insalubre: '',
  insalubre_detalhes: '',
  profissao_risco: '',
  profissao_risco_detalhes: '',
  atestado_afastamento: '',
  problema_saude_capacidade: '',
  e_bpc: '',
  renda_familiar_total: '',
  num_pessoas_casa: '',
  membros_familia: '',
  deficiencia_familiar: '',
  cadunico: '',
  recebe_beneficio_inss: '',
  beneficio_tipo: '',
  beneficio_desde: '',
  beneficio_negado: '',
  motivo_visita: '',
  servidor_tempo_rpps: '',
  servidor_tempo_inss: '',
  seguro_desemprego: '',
  acidente_natureza: '',
  incapacidade_desde: '',
  deficiencia_parentesco: '',
  beneficio_negado_tipo: '',
  beneficio_negado_desde: '',
  motivo_visita_outro: '',
  atestado_data: '',
  trabalhou_sem_registro: '',
  tempo_sem_registro: '',
  sem_registro_detalhes: '',
}

function mascaraCPF(valor) {
  return valor
    .replace(/\D/g, '')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1')
}

function mascaraTelefone(valor) {
  const nums = valor.replace(/\D/g, '').slice(0, 11)
  if (nums.length <= 10) {
    return nums
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d)/, '$1-$2')
  }
  return nums
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2')
}

function SectionTitle({ number, title }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="bg-[#1e3a5f] text-white text-sm font-bold w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0">
        {number}
      </span>
      <h3 className="text-base font-semibold text-[#1e3a5f]">{title}</h3>
    </div>
  )
}

function FormField({ label, required, children, hint }) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  )
}

function RadioGroup({ name, options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-3">
      {options.map((opt) => (
        <label
          key={opt.value}
          className={`flex items-center gap-2 px-4 py-2 border rounded-lg cursor-pointer text-sm transition-colors ${
            value === opt.value
              ? 'border-[#3b82f6] bg-blue-50 text-[#1e3a5f] font-medium'
              : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
          }`}
        >
          <input
            type="radio"
            name={name}
            value={opt.value}
            checked={value === opt.value}
            onChange={() => onChange(opt.value)}
            className="sr-only"
          />
          {opt.label}
        </label>
      ))}
    </div>
  )
}

function SimNao({ name, value, onChange }) {
  return (
    <RadioGroup
      name={name}
      options={[
        { value: 'true', label: 'Sim' },
        { value: 'false', label: 'Não' },
      ]}
      value={value}
      onChange={onChange}
    />
  )
}

export default function TriagemForm() {
  const navigate = useNavigate()
  const [form, setForm] = useState(campoInicial)
  const [idade, setIdade] = useState(null)
  const [salvando, setSalvando] = useState(false)
  const [erros, setErros] = useState({})
  const [erroSalvar, setErroSalvar] = useState(null)

  useEffect(() => {
    if (form.data_nascimento) {
      const i = calcularIdade(form.data_nascimento)
      setIdade(i)
    } else {
      setIdade(null)
    }
  }, [form.data_nascimento])

  function set(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (erros[campo]) setErros((prev) => ({ ...prev, [campo]: null }))
  }

  function handleCPF(e) {
    set('cpf', mascaraCPF(e.target.value))
  }

  function handleTelefone(e) {
    set('telefone', mascaraTelefone(e.target.value))
  }

  function toBoolean(val) {
    if (val === 'true') return true
    if (val === 'false') return false
    return null
  }

  function validar() {
    const novosErros = {}
    if (!form.nome.trim()) novosErros.nome = 'Nome é obrigatório'
    if (!form.sexo) novosErros.sexo = 'Selecione o sexo'
    if (!form.data_nascimento) novosErros.data_nascimento = 'Data de nascimento é obrigatória'
    if (!form.motivo_visita) novosErros.motivo_visita = 'Selecione o motivo da visita'
    setErros(novosErros)
    return Object.keys(novosErros).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validar()) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setSalvando(true)

    // Converter strings para tipos corretos
    const dadosConvertidos = {
      ...form,
      professor: toBoolean(form.professor),
      professor_tempo_magisterio: form.professor_tempo_magisterio ? parseFloat(form.professor_tempo_magisterio) : null,
      professor_tempo_outro: form.professor_tempo_outro ? parseFloat(form.professor_tempo_outro) : null,
      servidor_publico: toBoolean(form.servidor_publico),
      quer_aposentar_agora: toBoolean(form.quer_aposentar_agora),
      trabalhou_rural: toBoolean(form.trabalhou_rural),
      rural_atual: toBoolean(form.rural_atual),
      prova_material_rural: toBoolean(form.prova_material_rural),
      trabalhou_insalubre: toBoolean(form.trabalhou_insalubre),
      profissao_risco: toBoolean(form.profissao_risco),
      atestado_afastamento: toBoolean(form.atestado_afastamento),
      problema_saude_capacidade: toBoolean(form.problema_saude_capacidade),
      e_bpc: toBoolean(form.e_bpc),
      deficiencia_familiar: toBoolean(form.deficiencia_familiar),
      cadunico: toBoolean(form.cadunico),
      recebe_beneficio_inss: toBoolean(form.recebe_beneficio_inss),
      beneficio_negado: toBoolean(form.beneficio_negado),
      servidor_tempo_rpps: form.servidor_tempo_rpps ? parseFloat(form.servidor_tempo_rpps) : null,
      servidor_tempo_inss: form.servidor_tempo_inss ? parseFloat(form.servidor_tempo_inss) : null,
      trabalhou_sem_registro: toBoolean(form.trabalhou_sem_registro),
      tempo_sem_registro: form.tempo_sem_registro ? parseFloat(form.tempo_sem_registro) : null,
      seguro_desemprego: toBoolean(form.seguro_desemprego),
      acidente_natureza: toBoolean(form.acidente_natureza),
      tempo_contribuicao: form.tempo_contribuicao ? parseFloat(form.tempo_contribuicao) : null,
      tempo_rural_total: form.tempo_rural_total ? parseFloat(form.tempo_rural_total) : null,
      num_pessoas_casa: form.num_pessoas_casa ? parseInt(form.num_pessoas_casa) : null,
      renda_familiar_total: form.renda_familiar_total ? parseFloat(form.renda_familiar_total) : null,
    }

    const qualificacao = qualificarCliente(dadosConvertidos)

    const registro = {
      ...dadosConvertidos,
      idade_calculada: qualificacao.idade,
      renda_per_capita: qualificacao.rendaPerCapita,
      resultado_triagem: qualificacao.resultado,
      tipo_resultado: qualificacao.tipo,
      motivo_resultado: qualificacao.motivo,
      planejamento_pago_potencial: qualificacao.planejamento_pago_potencial,
      projecoes_datas: qualificacao.projecoes,
    }

    try {
      const clienteSalvo = await inserirCliente(registro)
      navigate('/resultado', {
        state: { cliente: clienteSalvo, qualificacao },
      })
    } catch (err) {
      console.error('Erro ao salvar:', err)
      const mensagem = err?.message || String(err)
      setErroSalvar(mensagem)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSalvando(false)
    }
  }

  const inputClass = (campo) =>
    `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6] ${
      erros[campo] ? 'border-red-400 bg-red-50' : 'border-gray-300'
    }`

  const isRPPS =
    form.servidor_publico === 'true' &&
    (form.tipo_previdencia === 'RPPS' || form.tipo_previdencia === 'Ambos')

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <h2 className="text-xl font-bold text-[#1e3a5f] mb-1">Nova Triagem</h2>
        <p className="text-sm text-gray-500">Preencha os dados do cliente para qualificação previdenciária</p>
      </div>

      {erroSalvar && (
        <div className="bg-red-50 border border-red-300 rounded-xl p-4 mb-6">
          <p className="text-sm font-semibold text-red-700 mb-1">Erro ao salvar no banco de dados:</p>
          <p className="text-sm text-red-600 font-mono break-all">{erroSalvar}</p>
          <p className="text-xs text-red-500 mt-2">Os dados da triagem não foram salvos. Verifique a conexão com o Supabase.</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* RESPONSÁVEL PELA TRIAGEM */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-base">👤</span>
            <h3 className="text-base font-semibold text-[#1e3a5f]">Responsável pelo Atendimento</h3>
            <span className="text-xs text-gray-400">(opcional)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {RESPONSAVEIS.map((nome) => (
              <button
                key={nome}
                type="button"
                onClick={() => {
                  set('responsavel_triagem', nome)
                  if (nome !== 'Outros') set('responsavel_outro', '')
                }}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  form.responsavel_triagem === nome
                    ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]'
                    : 'bg-white text-gray-700 border-gray-300 hover:border-[#1e3a5f] hover:text-[#1e3a5f]'
                }`}
              >
                {nome}
              </button>
            ))}
          </div>
          {form.responsavel_triagem === 'Outros' && (
            <input
              type="text"
              value={form.responsavel_outro}
              onChange={(e) => set('responsavel_outro', e.target.value)}
              placeholder="Digite o nome do responsável..."
              className="mt-3 w-full max-w-xs border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
            />
          )}
        </div>

        {/* SEÇÃO 1: DADOS PESSOAIS */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <SectionTitle number="1" title="Dados Pessoais" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <FormField label="Nome completo" required>
                <input
                  type="text"
                  value={form.nome}
                  onChange={(e) => set('nome', e.target.value)}
                  placeholder="Nome do cliente"
                  className={inputClass('nome')}
                />
                {erros.nome && <p className="text-xs text-red-500 mt-1">{erros.nome}</p>}
              </FormField>
            </div>
            <FormField label="CPF">
              <input
                type="text"
                value={form.cpf}
                onChange={handleCPF}
                placeholder="000.000.000-00"
                maxLength={14}
                className={inputClass('cpf')}
              />
            </FormField>
            <FormField label="Telefone / WhatsApp">
              <input
                type="text"
                value={form.telefone}
                onChange={handleTelefone}
                placeholder="(00) 00000-0000"
                maxLength={15}
                className={inputClass('telefone')}
              />
            </FormField>
          </div>

          <FormField label="Sexo" required>
            <RadioGroup
              name="sexo"
              options={[
                { value: 'Masculino', label: 'Masculino' },
                { value: 'Feminino', label: 'Feminino' },
              ]}
              value={form.sexo}
              onChange={(v) => set('sexo', v)}
            />
            {erros.sexo && <p className="text-xs text-red-500 mt-1">{erros.sexo}</p>}
          </FormField>

          <FormField label="Data de nascimento" required>
            <div className="flex items-center gap-3">
              <input
                type="date"
                value={form.data_nascimento}
                onChange={(e) => set('data_nascimento', e.target.value)}
                className={`${inputClass('data_nascimento')} max-w-xs`}
              />
              {idade !== null && (
                <span className="text-sm font-semibold text-[#3b82f6] bg-blue-50 px-3 py-1 rounded-full">
                  {idade} anos
                </span>
              )}
            </div>
            {erros.data_nascimento && <p className="text-xs text-red-500 mt-1">{erros.data_nascimento}</p>}
          </FormField>
        </div>

        {/* SEÇÃO 2: SITUAÇÃO CONTRIBUTIVA */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <SectionTitle number="2" title="Situação Contributiva" />

          {/* PROFESSOR OU EQUIPARADO */}
          <FormField
            label="É professor ou equiparado?"
            hint="Docente de educação infantil, fundamental ou médio — conforme Lei 15.326 (professor de nível superior não se enquadra)"
          >
            <SimNao name="professor" value={form.professor} onChange={(v) => set('professor', v)} />
          </FormField>

          {/* FLUXO PROFESSOR = SIM */}
          {form.professor === 'true' && (
            <>
              <FormField label="Rede de ensino em que atuou/atua?">
                <RadioGroup
                  name="professor_rede"
                  options={[
                    { value: 'Pública', label: 'Pública' },
                    { value: 'Particular', label: 'Particular' },
                  ]}
                  value={form.professor_rede}
                  onChange={(v) => set('professor_rede', v)}
                />
              </FormField>

              {form.professor_rede === 'Pública' && (
                <FormField label="Regime previdenciário na condição de professor">
                  <RadioGroup
                    name="professor_regime"
                    options={[
                      { value: 'INSS (RGPS)', label: 'INSS (RGPS)' },
                      { value: 'RPPS', label: 'RPPS — Previdência Própria' },
                      { value: 'Ambos', label: 'Ambos (INSS em parte + RPPS em parte)' },
                    ]}
                    value={form.professor_regime}
                    onChange={(v) => set('professor_regime', v)}
                  />
                  {(form.professor_regime === 'RPPS' || form.professor_regime === 'Ambos') && (
                    <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                      ⚠️ <strong>Atenção:</strong> A análise de RPPS ou de dois regimes previdenciários parte de honorários mínimos de{' '}
                      <strong>1 salário mínimo (R$ 1.621,00)</strong>. Isso faz sentido para o caso do cliente?
                    </div>
                  )}
                </FormField>
              )}

              {(form.professor_rede !== '') && (
                <>
                  <FormField
                    label="Tempo de contribuição na condição de professor (anos)"
                    hint="Somente o período em que exerceu a função docente"
                  >
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={form.professor_tempo_magisterio}
                      onChange={(e) => set('professor_tempo_magisterio', e.target.value)}
                      placeholder="Ex: 20"
                      className={`${inputClass('professor_tempo_magisterio')} max-w-xs`}
                    />
                  </FormField>

                  <FormField
                    label="Possui tempo de contribuição fora da condição de professor? (anos)"
                    hint="Informe 0 se nunca contribuiu em outra função"
                  >
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={form.professor_tempo_outro}
                      onChange={(e) => set('professor_tempo_outro', e.target.value)}
                      placeholder="Ex: 5 (ou 0)"
                      className={`${inputClass('professor_tempo_outro')} max-w-xs`}
                    />
                  </FormField>
                </>
              )}
            </>
          )}

          {/* FLUXO PROFESSOR = NÃO → servidor público e TC normal */}
          {form.professor === 'false' && (
            <>
              <FormField label="É servidor público?">
                <SimNao name="servidor_publico" value={form.servidor_publico} onChange={(v) => set('servidor_publico', v)} />
              </FormField>

              {form.servidor_publico === 'true' && (
                <FormField label="Tipo de previdência">
                  <RadioGroup
                    name="tipo_previdencia"
                    options={[
                      { value: 'INSS (RGPS)', label: 'INSS (RGPS)' },
                      { value: 'RPPS', label: 'RPPS — Previdência Própria' },
                      { value: 'Ambos', label: 'Ambos (INSS em parte + RPPS em parte)' },
                    ]}
                    value={form.tipo_previdencia}
                    onChange={(v) => set('tipo_previdencia', v)}
                  />
                  {isRPPS && (
                    <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                      ⚠️ <strong>Atenção:</strong> A análise de RPPS ou de dois regimes previdenciários parte de honorários mínimos de{' '}
                      <strong>1 salário mínimo (R$ 1.621,00)</strong>. Isso faz sentido para o caso do cliente?
                    </div>
                  )}
                </FormField>
              )}

              {form.tipo_previdencia === 'Ambos' && (
                <>
                  <FormField
                    label="Tempo de contribuição no RPPS (anos)"
                    hint="Período em que contribuiu para a Previdência Própria (servidor público)"
                  >
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={form.servidor_tempo_rpps}
                      onChange={(e) => set('servidor_tempo_rpps', e.target.value)}
                      placeholder="Ex: 15"
                      className={`${inputClass('servidor_tempo_rpps')} max-w-xs`}
                    />
                  </FormField>
                  <FormField
                    label="Tempo de contribuição no INSS — RGPS (anos)"
                    hint="Período em que contribuiu ao INSS fora do cargo público"
                  >
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={form.servidor_tempo_inss}
                      onChange={(e) => set('servidor_tempo_inss', e.target.value)}
                      placeholder="Ex: 10"
                      className={`${inputClass('servidor_tempo_inss')} max-w-xs`}
                    />
                  </FormField>
                </>
              )}

              <FormField
                label="Tempo de contribuição (anos)"
                hint="Apenas o tempo efetivamente registrado em carteira ou recolhido por carnê/GPS — não inclua períodos informais"
              >
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={form.tempo_contribuicao}
                  onChange={(e) => set('tempo_contribuicao', e.target.value)}
                  placeholder="Ex: 25"
                  className={`${inputClass('tempo_contribuicao')} max-w-xs`}
                />
              </FormField>

              <FormField
                label="Já trabalhou sem registro em carteira por mais de 1 ano seguido para alguma empresa?"
                hint="Conta apenas vínculo com empresa (não autônomo) com mais de 1 ano contínuo sem assinar carteira"
              >
                <SimNao name="trabalhou_sem_registro" value={form.trabalhou_sem_registro} onChange={(v) => set('trabalhou_sem_registro', v)} />
              </FormField>

              {form.trabalhou_sem_registro === 'true' && (
                <>
                  <FormField
                    label="Somando todos esses períodos, quantos anos trabalhou assim? (aproximado)"
                    hint="Some apenas os períodos com mais de 1 ano seguido sem registro em carteira"
                  >
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={form.tempo_sem_registro}
                      onChange={(e) => set('tempo_sem_registro', e.target.value)}
                      placeholder="Ex: 8"
                      className={`${inputClass('tempo_sem_registro')} max-w-xs`}
                    />
                  </FormField>

                  <FormField
                    label="Detalhes dos períodos sem registro"
                    hint="Anote períodos (mês/ano de início e fim), empregadores, função exercida, cidade/estado e quaisquer outras informações relevantes"
                  >
                    <textarea
                      value={form.sem_registro_detalhes}
                      onChange={(e) => set('sem_registro_detalhes', e.target.value)}
                      placeholder={'Ex:\n01/2005 a 12/2009 — Padaria do João, São Paulo/SP — atendente\n03/2012 a 06/2015 — Construtora ABC, Campinas/SP — pedreiro'}
                      rows={4}
                      className={`${inputClass('sem_registro_detalhes')} resize-none`}
                    />
                  </FormField>
                </>
              )}
            </>
          )}

          {/* CAMPOS COMUNS — aparecem após professor OU não-professor responder */}
          {form.professor !== '' && (
            <>
              <FormField label="Situação contributiva atual">
                <RadioGroup
                  name="situacao_contributiva"
                  options={[
                    { value: 'Empregado CLT', label: 'Empregado/CLT' },
                    { value: 'Autônomo/MEI recolhendo', label: 'Autônomo/MEI' },
                    { value: 'Parou de contribuir', label: 'Parou de contribuir' },
                  ]}
                  value={form.situacao_contributiva}
                  onChange={(v) => set('situacao_contributiva', v)}
                />
              </FormField>

              {form.situacao_contributiva === 'Parou de contribuir' && (
                <FormField label="Há quanto tempo parou de contribuir?">
                  <RadioGroup
                    name="tempo_parado"
                    options={[
                      { value: 'Menos de 1 ano', label: 'Menos de 1 ano' },
                      { value: 'Entre 1 e 2 anos', label: 'Entre 1 e 2 anos' },
                      { value: 'Mais de 2 anos', label: 'Mais de 2 anos' },
                    ]}
                    value={form.tempo_parado}
                    onChange={(v) => set('tempo_parado', v)}
                  />
                </FormField>
              )}

              {form.tempo_parado === 'Mais de 2 anos' && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                  ⚠️ Verificar: <strong>desemprego involuntário</strong> e se o cliente possui <strong>mais de 120 meses de contribuição</strong> — pode influenciar no período de graça do segurado.
                </div>
              )}

              {form.tempo_parado === 'Entre 1 e 2 anos' && (
                <FormField
                  label="Recebeu seguro-desemprego durante esse período?"
                  hint="O recebimento de seguro-desemprego pode estender o período de cobertura pelo INSS (período de graça)"
                >
                  <SimNao name="seguro_desemprego" value={form.seguro_desemprego} onChange={(v) => set('seguro_desemprego', v)} />
                  {form.seguro_desemprego === 'true' && (
                    <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                      ℹ️ O período de graça pode ser estendido em até 2 anos para quem recebeu seguro-desemprego. Registrado para análise.
                    </div>
                  )}
                </FormField>
              )}

              <FormField label="Se tiver direito, quer se aposentar agora?">
                <SimNao name="quer_aposentar_agora" value={form.quer_aposentar_agora} onChange={(v) => set('quer_aposentar_agora', v)} />
              </FormField>
            </>
          )}
        </div>

        {/* SEÇÃO 3: TRABALHO RURAL */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <SectionTitle number="3" title="Trabalho Rural" />

          <FormField
            label="Já trabalhou rural?"
            hint="Inclui roça, lavoura, pecuária, pesca artesanal, extrativismo — mesmo sem CTPS assinada"
          >
            <SimNao name="trabalhou_rural" value={form.trabalhou_rural} onChange={(v) => {
              set('trabalhou_rural', v)
              if (v === 'false') {
                set('rural_atual', '')
                set('tempo_rural_total', '')
                set('prova_material_rural', '')
                set('rural_detalhes', '')
              }
            }} />
          </FormField>

          {form.trabalhou_rural === 'true' && (
            <>
              <FormField label="Nos últimos 3 anos trabalhou em área rural?">
                <SimNao name="rural_atual" value={form.rural_atual} onChange={(v) => set('rural_atual', v)} />
              </FormField>

              <FormField
                label="Total de anos de atividade rural SEM registro (aproximado)"
                hint="Some todo o período rural sem carteira assinada, mesmo que com intervalos"
              >
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={form.tempo_rural_total}
                  onChange={(e) => set('tempo_rural_total', e.target.value)}
                  placeholder="Ex: 15"
                  className={`${inputClass('tempo_rural_total')} max-w-xs`}
                />
              </FormField>

              <FormField
                label="Possui início de prova material do trabalho rural?"
                hint="Ex: certidão de casamento com profissão de lavrador, escritura de terra, contrato de arrendamento, ITR, ficha de colônia, declaração de sindicato rural, notas fiscais de venda de produtos agrícolas, entre outros"
              >
                <SimNao name="prova_material_rural" value={form.prova_material_rural} onChange={(v) => set('prova_material_rural', v)} />
                {form.prova_material_rural === 'false' && (
                  <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                    ⚠️ A comprovação do tempo rural exige início de prova material. Orientar o cliente a buscar documentos que comprovem o exercício da atividade rural.
                  </div>
                )}
              </FormField>

              <FormField
                label="Detalhes do trabalho rural"
                hint="Anote períodos (mês/ano de início e fim), empregadores ou donos das terras, propriedades/sítios/fazendas, cidade/estado, tipo de cultivo ou criação e regime (próprio, arrendatário, parceiro, diarista, etc.)"
              >
                <textarea
                  value={form.rural_detalhes}
                  onChange={(e) => set('rural_detalhes', e.target.value)}
                  placeholder={'Ex:\n1985 a 1998 — Sítio do Sr. Antônio, Lagoa Seca/PB — milho e feijão, regime de meeiro\n1999 a 2010 — Propriedade própria (2 ha), São José/PB — mandioca e criação de gado'}
                  rows={4}
                  className={`${inputClass('rural_detalhes')} resize-none`}
                />
              </FormField>
            </>
          )}
        </div>

        {/* SEÇÃO 4: TEMPO ESPECIAL */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <SectionTitle number="4" title="Tempo Especial" />

          <FormField
            label="Trabalhou em ambiente com ruído alto, químicos, poeira, calor intenso ou agentes biológicos?"
            hint="Conta como Tempo Especial"
          >
            <SimNao name="trabalhou_insalubre" value={form.trabalhou_insalubre} onChange={(v) => {
              set('trabalhou_insalubre', v)
              if (v === 'false') set('insalubre_detalhes', '')
            }} />
          </FormField>

          {form.trabalhou_insalubre === 'true' && (
            <FormField
              label="Informe os locais e períodos (aproximado)"
              hint="Ex: Fábrica de tintas em São Paulo — 1998 a 2005"
            >
              <textarea
                value={form.insalubre_detalhes}
                onChange={(e) => set('insalubre_detalhes', e.target.value)}
                placeholder={'Ex:\nFábrica de tintas, SP — 1998 a 2005\nMineração, MG — 2010 a 2015'}
                rows={3}
                className={`${inputClass('insalubre_detalhes')} resize-none`}
              />
            </FormField>
          )}

          <FormField
            label="Exerceu alguma das seguintes profissões antes de 1995?"
            hint="Motorista, cobrador, eletricista, enfermeiro, médico, dentista, soldador, entre outras — pode gerar direito a aposentadoria especial"
          >
            <SimNao name="profissao_risco" value={form.profissao_risco} onChange={(v) => {
              set('profissao_risco', v)
              if (v === 'false') set('profissao_risco_detalhes', '')
            }} />
          </FormField>

          {form.profissao_risco === 'true' && (
            <FormField
              label="Informe os locais e períodos (aproximado)"
              hint="Ex: Empresa de ônibus, RJ — 1985 a 1994"
            >
              <textarea
                value={form.profissao_risco_detalhes}
                onChange={(e) => set('profissao_risco_detalhes', e.target.value)}
                placeholder={'Ex:\nMotorista — Empresa Rápido São Paulo, SP — 1985 a 1994\nEletricista — Construtora ABC, MG — 1990 a 1993'}
                rows={3}
                className={`${inputClass('profissao_risco_detalhes')} resize-none`}
              />
            </FormField>
          )}
        </div>

        {/* SEÇÃO 5: SAÚDE E INCAPACIDADE */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <SectionTitle number="5" title="Saúde e Incapacidade" />

          <FormField label="Possui atestado médico e exames indicando afastamento do trabalho?">
            <SimNao name="atestado_afastamento" value={form.atestado_afastamento} onChange={(v) => set('atestado_afastamento', v)} />
          </FormField>

          {form.atestado_afastamento === 'true' && (() => {
            const atestadoAntigo = form.atestado_data
              ? new Date(form.atestado_data + '-01') < new Date(new Date().setMonth(new Date().getMonth() - 6))
              : false
            return (
              <>
                <FormField label="De quando é o atestado/exame?" hint="Mês e ano do documento mais recente">
                  <input
                    type="month"
                    value={form.atestado_data}
                    onChange={(e) => set('atestado_data', e.target.value)}
                    className={`${inputClass('atestado_data')} max-w-xs`}
                  />
                </FormField>
                {atestadoAntigo && (
                  <div className="p-3 bg-red-50 border border-red-300 rounded-lg text-sm text-red-800">
                    ⚠️ <strong>Documentação antiga:</strong> O atestado/exame tem mais de 6 meses. Orientar o cliente a <strong>renovar os documentos médicos</strong> (atestados e exames) antes do atendimento.
                  </div>
                )}
              </>
            )
          })()}

          <FormField label="Tem problema de saúde que diminuiu sua capacidade para o trabalho?">
            <SimNao name="problema_saude_capacidade" value={form.problema_saude_capacidade} onChange={(v) => set('problema_saude_capacidade', v)} />
          </FormField>

          {form.problema_saude_capacidade === 'true' && (
            <>
              <FormField label="Foi decorrente de acidente de qualquer natureza?">
                <SimNao name="acidente_natureza" value={form.acidente_natureza} onChange={(v) => set('acidente_natureza', v)} />
              </FormField>
              <FormField label="Desde quando? (mês/ano)" hint="Mês e ano aproximado da diminuição da capacidade para o trabalho">
                <input
                  type="month"
                  value={form.incapacidade_desde}
                  onChange={(e) => set('incapacidade_desde', e.target.value)}
                  className={`${inputClass('incapacidade_desde')} max-w-xs`}
                />
              </FormField>
            </>
          )}
        </div>

        {/* SEÇÃO 6: RENDA E FAMÍLIA */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <SectionTitle number="6" title="Renda e Família" />

          <FormField label="É caso de BPC/LOAS?">
            <SimNao name="e_bpc" value={form.e_bpc} onChange={(v) => {
              set('e_bpc', v)
              if (v === 'false') {
                set('renda_familiar_total', '')
                set('num_pessoas_casa', '')
                set('membros_familia', '')
                set('deficiencia_familiar', '')
                set('deficiencia_parentesco', '')
                set('cadunico', '')
              }
            }} />
          </FormField>

          {form.e_bpc === 'true' && (
            <>
              <FormField label="Faixa de renda do grupo familiar (R$)" hint="Soma de todas as rendas mensais das pessoas que moram na casa">
                <input
                  type="number"
                  min="0"
                  value={form.renda_familiar_total}
                  onChange={(e) => set('renda_familiar_total', e.target.value)}
                  placeholder="Ex: 2500"
                  className={`${inputClass('renda_familiar_total')} max-w-xs`}
                />
              </FormField>

              <FormField label="Quantas pessoas moram na casa?">
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={form.num_pessoas_casa}
                  onChange={(e) => {
                    set('num_pessoas_casa', e.target.value)
                    if (parseInt(e.target.value) <= 1) set('membros_familia', '')
                  }}
                  placeholder="Ex: 3"
                  className={`${inputClass('num_pessoas_casa')} max-w-xs`}
                />
              </FormField>

              {form.num_pessoas_casa && form.renda_familiar_total && (
                <>
                  <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700">
                    Renda per capita calculada:{' '}
                    <strong>
                      R$ {(parseFloat(form.renda_familiar_total) / parseInt(form.num_pessoas_casa)).toFixed(2)}
                    </strong>
                  </div>
                  {(parseFloat(form.renda_familiar_total) / parseInt(form.num_pessoas_casa)) > 810.5 && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-300 rounded-lg text-sm text-red-800">
                      ⚠️ Renda per capita acima de 1/2 salário mínimo (R$ 810,50) — <strong>não configura caso de BPC/LOAS em razão da renda</strong>. Verificar se há meios de desconsiderar a renda.
                    </div>
                  )}
                </>
              )}

              {parseInt(form.num_pessoas_casa) > 1 && (
                <FormField
                  label="Membros do grupo familiar"
                  hint="Informe nome e parentesco de cada pessoa que mora na casa (exceto o próprio cliente)"
                >
                  <textarea
                    value={form.membros_familia}
                    onChange={(e) => set('membros_familia', e.target.value)}
                    placeholder={'Ex:\nMaria — cônjuge\nJoão — filho\nAna — filha'}
                    rows={Math.max(2, Math.min(parseInt(form.num_pessoas_casa) - 1, 6))}
                    className={`${inputClass('membros_familia')} resize-none`}
                  />
                </FormField>
              )}

              <FormField label="Você ou alguém da família possui deficiência ou doença de longo prazo?">
                <SimNao name="deficiencia_familiar" value={form.deficiencia_familiar} onChange={(v) => set('deficiencia_familiar', v)} />
              </FormField>

              {form.deficiencia_familiar === 'true' && (
                <FormField label="Qual o parentesco com o portador de deficiência?">
                  <input
                    type="text"
                    value={form.deficiencia_parentesco}
                    onChange={(e) => set('deficiencia_parentesco', e.target.value)}
                    placeholder="Ex: filho, cônjuge, próprio cliente..."
                    className={inputClass('deficiencia_parentesco')}
                  />
                </FormField>
              )}

              <FormField label="É inscrito no CadÚnico?" hint="Apenas indicativo">
                <SimNao name="cadunico" value={form.cadunico} onChange={(v) => set('cadunico', v)} />
              </FormField>
            </>
          )}
        </div>

        {/* SEÇÃO 7: BENEFÍCIOS */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <SectionTitle number="7" title="Benefícios INSS" />

          <FormField label="Já recebe(u) algum benefício do INSS?">
            <SimNao name="recebe_beneficio_inss" value={form.recebe_beneficio_inss} onChange={(v) => set('recebe_beneficio_inss', v)} />
          </FormField>

          {form.recebe_beneficio_inss === 'true' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Qual benefício?">
                <input
                  type="text"
                  value={form.beneficio_tipo}
                  onChange={(e) => set('beneficio_tipo', e.target.value)}
                  placeholder="Ex: Aposentadoria por idade"
                  className={inputClass('beneficio_tipo')}
                />
              </FormField>
              <FormField label="Desde quando? (mês/ano)">
                <input
                  type="text"
                  value={form.beneficio_desde}
                  onChange={(e) => set('beneficio_desde', e.target.value)}
                  placeholder="Ex: 03/2022"
                  className={inputClass('beneficio_desde')}
                />
              </FormField>
            </div>
          )}

          <FormField label="Já teve benefício negado ou cancelado pelo INSS?">
            <SimNao name="beneficio_negado" value={form.beneficio_negado} onChange={(v) => set('beneficio_negado', v)} />
          </FormField>

          {form.beneficio_negado === 'true' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Qual benefício foi negado?">
                <input
                  type="text"
                  value={form.beneficio_negado_tipo}
                  onChange={(e) => set('beneficio_negado_tipo', e.target.value)}
                  placeholder="Ex: Aposentadoria por invalidez"
                  className={inputClass('beneficio_negado_tipo')}
                />
              </FormField>
              <FormField label="Quando foi negado/solicitado?">
                <input
                  type="month"
                  value={form.beneficio_negado_desde}
                  onChange={(e) => set('beneficio_negado_desde', e.target.value)}
                  className={`${inputClass('beneficio_negado_desde')} max-w-xs`}
                />
              </FormField>
            </div>
          )}
        </div>

        {/* SEÇÃO 8: MOTIVO DA VISITA */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <SectionTitle number="8" title="Motivo da Visita" />

          <FormField label="Por que veio ao escritório hoje?" required>
            <div className="space-y-2">
              {[
                'Quero saber se posso me aposentar',
                'Meu benefício foi negado',
                'Quero planejar minha aposentadoria',
                'Tenho doença que me impede de trabalhar',
                'Busco orientação sobre benefício por incapacidade',
                'Outro',
              ].map((op) => (
                <label
                  key={op}
                  className={`flex items-center gap-2 px-4 py-2 border rounded-lg cursor-pointer text-sm transition-colors ${
                    form.motivo_visita === op
                      ? 'border-[#3b82f6] bg-blue-50 text-[#1e3a5f] font-medium'
                      : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="motivo_visita"
                    value={op}
                    checked={form.motivo_visita === op}
                    onChange={() => set('motivo_visita', op)}
                    className="sr-only"
                  />
                  {op}
                </label>
              ))}
            </div>
            {erros.motivo_visita && <p className="text-xs text-red-500 mt-1">{erros.motivo_visita}</p>}
          </FormField>

          {form.motivo_visita === 'Outro' && (
            <FormField label="Descreva o motivo">
              <input
                type="text"
                value={form.motivo_visita_outro}
                onChange={(e) => set('motivo_visita_outro', e.target.value)}
                placeholder="Descreva brevemente o motivo da visita..."
                className={inputClass('motivo_visita_outro')}
              />
            </FormField>
          )}
        </div>

        {/* BOTÃO SUBMIT */}
        <div className="flex justify-end gap-3 pb-6">
          <button
            type="button"
            onClick={() => setForm(campoInicial)}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Limpar
          </button>
          <button
            type="submit"
            disabled={salvando}
            className="px-8 py-2 bg-[#1e3a5f] text-white rounded-lg text-sm font-medium hover:bg-[#2d4f7c] disabled:opacity-60 transition-colors flex items-center gap-2"
          >
            {salvando ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Processando...
              </>
            ) : (
              'Realizar Triagem'
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
