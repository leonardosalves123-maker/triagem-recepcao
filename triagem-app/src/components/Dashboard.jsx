import { useState, useEffect } from 'react'
import { listarClientes } from '../lib/storage'

const RESPONSAVEIS = ['Leonardo', 'Mariana', 'Andreila', 'Maria Tereza', 'Arthur', 'Ana Carolina', 'Outros']
import {
  PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { format, subDays, parseISO, eachDayOfInterval } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const RESULTADO_CORES = {
  QUALIFICADO: '#16a34a',
  ATENDIMENTO_PAGO: '#3b82f6',
  BASE_DE_DADOS: '#9ca3af',
}

const RESULTADO_LABELS = {
  QUALIFICADO: 'Qualificados',
  ATENDIMENTO_PAGO: 'Atend. Pago',
  BASE_DE_DADOS: 'Base de Dados',
}

const CRM_CONFIG = {
  'Pendente':             { cor: '#9ca3af', bg: 'bg-gray-100',   text: 'text-gray-700',   icone: '⏳' },
  'Fechou contrato':      { cor: '#16a34a', bg: 'bg-green-100',  text: 'text-green-800',  icone: '✅' },
  'Atendimento gratuito': { cor: '#3b82f6', bg: 'bg-blue-100',   text: 'text-blue-800',   icone: '🤝' },
  'Atendimento pago':     { cor: '#7c3aed', bg: 'bg-purple-100', text: 'text-purple-800', icone: '💰' },
  'Banco de dados':       { cor: '#f59e0b', bg: 'bg-amber-100',  text: 'text-amber-800',  icone: '🗄️' },
  'Não fechou':           { cor: '#ef4444', bg: 'bg-red-100',    text: 'text-red-800',    icone: '❌' },
}

function CardResumo({ titulo, valor, cor, icone }) {
  return (
    <div className="bg-white rounded-xl border-l-4 shadow-sm p-5" style={{ borderLeftColor: cor }}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 mb-1">{titulo}</p>
          <p className="text-3xl font-bold text-gray-800">{valor}</p>
        </div>
        <div className="text-3xl">{icone}</div>
      </div>
    </div>
  )
}

function CardCrm({ label, valor, total, cfg }) {
  const pct = total > 0 ? Math.round((valor / total) * 100) : 0
  return (
    <div className={`${cfg.bg} rounded-xl p-4 flex flex-col gap-1`}>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-semibold ${cfg.text} flex items-center gap-1`}>
          {cfg.icone} {label}
        </span>
        <span className={`text-2xl font-bold ${cfg.text}`}>{valor}</span>
      </div>
      <div className="w-full bg-white/60 rounded-full h-1.5 mt-1">
        <div
          className="h-1.5 rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: cfg.cor }}
        />
      </div>
      <span className={`text-xs ${cfg.text} opacity-70`}>{pct}% do total</span>
    </div>
  )
}

export default function Dashboard() {
  const [clientes, setClientes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [filtros, setFiltros] = useState({
    dataInicio: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    dataFim: format(new Date(), 'yyyy-MM-dd'),
    resultado: '',
    sexo: '',
    responsavel: '',
  })

  useEffect(() => {
    carregarDados()
  }, [filtros])

  async function carregarDados() {
    setCarregando(true)
    try {
      const data = await listarClientes({
        resultado: filtros.resultado || undefined,
        sexo: filtros.sexo || undefined,
        dataInicio: filtros.dataInicio || undefined,
        dataFim: filtros.dataFim || undefined,
        responsavel: filtros.responsavel || undefined,
      })
      setClientes(data)
    } catch (err) {
      console.error('Erro ao carregar dados:', err)
    } finally {
      setCarregando(false)
    }
  }

  const dadosPizza = Object.entries(
    clientes.reduce((acc, c) => {
      const r = c.resultado_triagem || 'BASE_DE_DADOS'
      acc[r] = (acc[r] || 0) + 1
      return acc
    }, {})
  ).map(([resultado, count]) => ({
    name: RESULTADO_LABELS[resultado] || resultado,
    value: count,
    resultado,
  }))

  const hoje = new Date()
  const dias = eachDayOfInterval({ start: subDays(hoje, 6), end: hoje })
  const dadosBarras = dias.map((dia) => {
    const diaStr = format(dia, 'yyyy-MM-dd')
    const dosDia = clientes.filter(
      (c) => c.created_at && format(parseISO(c.created_at), 'yyyy-MM-dd') === diaStr
    )
    return {
      dia: format(dia, 'dd/MM', { locale: ptBR }),
      Qualificados: dosDia.filter((c) => c.resultado_triagem === 'QUALIFICADO').length,
      'Atend. Pago': dosDia.filter((c) => c.resultado_triagem === 'ATENDIMENTO_PAGO').length,
      'Base de Dados': dosDia.filter((c) => c.resultado_triagem === 'BASE_DE_DADOS').length,
    }
  })

  const totais = {
    total: clientes.length,
    qualificados: clientes.filter((c) => c.resultado_triagem === 'QUALIFICADO').length,
    pagos: clientes.filter((c) => c.resultado_triagem === 'ATENDIMENTO_PAGO').length,
    base: clientes.filter((c) => c.resultado_triagem === 'BASE_DE_DADOS').length,
  }

  // CRM counts
  const crmContagem = {}
  Object.keys(CRM_CONFIG).forEach((k) => (crmContagem[k] = 0))
  clientes.forEach((c) => {
    const s = c.status_crm || 'Pendente'
    if (crmContagem[s] !== undefined) crmContagem[s]++
    else crmContagem['Pendente']++
  })

  const taxaConversao =
    totais.total > 0
      ? Math.round((crmContagem['Fechou contrato'] / totais.total) * 100)
      : 0

  function setFiltro(campo, valor) {
    setFiltros((prev) => ({ ...prev, [campo]: valor }))
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-[#1e3a5f]">Dashboard</h2>
        <p className="text-sm text-gray-500">Visão geral dos atendimentos realizados</p>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Data Início</label>
            <input
              type="date"
              value={filtros.dataInicio}
              onChange={(e) => setFiltro('dataInicio', e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Data Fim</label>
            <input
              type="date"
              value={filtros.dataFim}
              onChange={(e) => setFiltro('dataFim', e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Resultado</label>
            <select
              value={filtros.resultado}
              onChange={(e) => setFiltro('resultado', e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
            >
              <option value="">Todos</option>
              <option value="QUALIFICADO">Qualificados</option>
              <option value="ATENDIMENTO_PAGO">Atend. Pago</option>
              <option value="BASE_DE_DADOS">Base de Dados</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Sexo</label>
            <select
              value={filtros.sexo}
              onChange={(e) => setFiltro('sexo', e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
            >
              <option value="">Todos</option>
              <option value="Masculino">Masculino</option>
              <option value="Feminino">Feminino</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Responsável</label>
            <select
              value={filtros.responsavel}
              onChange={(e) => setFiltro('responsavel', e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
            >
              <option value="">Todos</option>
              {RESPONSAVEIS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setFiltros({
              dataInicio: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
              dataFim: format(new Date(), 'yyyy-MM-dd'),
              resultado: '',
              sexo: '',
              responsavel: '',
            })}
            className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Limpar filtros
          </button>
        </div>
      </div>

      {carregando ? (
        <div className="text-center py-16 text-gray-400">
          <svg className="animate-spin w-8 h-8 mx-auto mb-2" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Carregando dados...
        </div>
      ) : (
        <>
          {/* Cards triagem */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <CardResumo titulo="Total de Atendimentos" valor={totais.total} cor="#1e3a5f" icone="📋" />
            <CardResumo titulo="Qualificados" valor={totais.qualificados} cor="#16a34a" icone="🟢" />
            <CardResumo titulo="Atend. Pago" valor={totais.pagos} cor="#3b82f6" icone="💰" />
            <CardResumo titulo="Base de Dados" valor={totais.base} cor="#9ca3af" icone="🗄️" />
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Distribuição dos Resultados</h3>
              {dadosPizza.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={dadosPizza}
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      dataKey="value"
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      labelLine={false}
                    >
                      {dadosPizza.map((entry) => (
                        <Cell key={entry.resultado} fill={RESULTADO_CORES[entry.resultado] || '#9ca3af'} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-gray-400 text-sm">Sem dados no período</div>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Atendimentos por Dia (últimos 7 dias)</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={dadosBarras}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="dia" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Qualificados" fill="#16a34a" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Atend. Pago" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Base de Dados" fill="#9ca3af" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* CRM — Funil de Atendimentos */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-700">📊 CRM — Funil de Atendimentos</h3>
                <p className="text-xs text-gray-400 mt-0.5">Acompanhamento pós-triagem por status</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">Taxa de conversão</p>
                <p className="text-2xl font-bold text-green-700">{taxaConversao}%</p>
                <p className="text-xs text-gray-400">{crmContagem['Fechou contrato']} de {totais.total} fecharam</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {Object.entries(CRM_CONFIG).map(([label, cfg]) => (
                <CardCrm
                  key={label}
                  label={label}
                  valor={crmContagem[label] || 0}
                  total={totais.total}
                  cfg={cfg}
                />
              ))}
            </div>
          </div>

          {/* Performance por responsável */}
          {(() => {
            const porResponsavel = {}
            clientes.forEach((c) => {
              const resp = c.responsavel_triagem || 'Não informado'
              if (!porResponsavel[resp]) {
                porResponsavel[resp] = { total: 0, fechou: 0, gratuito: 0, pago: 0, naoFechou: 0, pendente: 0, banco: 0 }
              }
              const s = c.status_crm || 'Pendente'
              porResponsavel[resp].total++
              if (s === 'Fechou contrato')      porResponsavel[resp].fechou++
              else if (s === 'Atendimento gratuito') porResponsavel[resp].gratuito++
              else if (s === 'Atendimento pago')     porResponsavel[resp].pago++
              else if (s === 'Não fechou')           porResponsavel[resp].naoFechou++
              else if (s === 'Banco de dados')       porResponsavel[resp].banco++
              else                                   porResponsavel[resp].pendente++
            })
            const linhas = Object.entries(porResponsavel).sort((a, b) => b[1].total - a[1].total)
            if (linhas.length === 0) return null
            return (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
                <div className="px-5 py-4 border-b border-gray-100">
                  <h3 className="text-sm font-semibold text-gray-700">👥 Performance por Responsável</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Triagens e fechamentos por membro da equipe no período</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                      <tr>
                        <th className="px-4 py-3 text-left">Responsável</th>
                        <th className="px-4 py-3 text-center">Triagens</th>
                        <th className="px-4 py-3 text-center">✅ Fechou</th>
                        <th className="px-4 py-3 text-center">🤝 Gratuito</th>
                        <th className="px-4 py-3 text-center">💰 Pago</th>
                        <th className="px-4 py-3 text-center">❌ Não fechou</th>
                        <th className="px-4 py-3 text-center">⏳ Pendente</th>
                        <th className="px-4 py-3 text-center">Taxa conv.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {linhas.map(([resp, s]) => {
                        const conv = s.total > 0 ? Math.round((s.fechou / s.total) * 100) : 0
                        return (
                          <tr key={resp} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3 font-medium text-gray-800">{resp}</td>
                            <td className="px-4 py-3 text-center font-bold text-gray-700">{s.total}</td>
                            <td className="px-4 py-3 text-center text-green-700 font-semibold">{s.fechou}</td>
                            <td className="px-4 py-3 text-center text-blue-700">{s.gratuito}</td>
                            <td className="px-4 py-3 text-center text-purple-700">{s.pago}</td>
                            <td className="px-4 py-3 text-center text-red-600">{s.naoFechou}</td>
                            <td className="px-4 py-3 text-center text-gray-500">{s.pendente}</td>
                            <td className="px-4 py-3 text-center">
                              <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                conv >= 30 ? 'bg-green-100 text-green-800' :
                                conv >= 15 ? 'bg-amber-100 text-amber-800' :
                                'bg-gray-100 text-gray-600'
                              }`}>
                                {conv}%
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })()}

          {/* Tabela recente */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-700">Atendimentos Recentes</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Nome</th>
                    <th className="px-4 py-3 text-left">Idade</th>
                    <th className="px-4 py-3 text-left">Resultado</th>
                    <th className="px-4 py-3 text-left">Status CRM</th>
                    <th className="px-4 py-3 text-left">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {clientes.slice(0, 15).map((c) => {
                    const resultCfg = {
                      QUALIFICADO: 'bg-green-100 text-green-800',
                      ATENDIMENTO_PAGO: 'bg-blue-100 text-blue-800',
                      BASE_DE_DADOS: 'bg-gray-100 text-gray-700',
                    }
                    const crmCfg = CRM_CONFIG[c.status_crm || 'Pendente'] || CRM_CONFIG['Pendente']
                    return (
                      <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 font-medium text-gray-800">{c.nome}</td>
                        <td className="px-4 py-3 text-gray-600">{c.idade_calculada} anos</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${resultCfg[c.resultado_triagem] || 'bg-gray-100 text-gray-700'}`}>
                            {c.resultado_triagem}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${crmCfg.bg} ${crmCfg.text}`}>
                            {crmCfg.icone} {c.status_crm || 'Pendente'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-xs">
                          {c.created_at
                            ? format(parseISO(c.created_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })
                            : '—'}
                        </td>
                      </tr>
                    )
                  })}
                  {clientes.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                        Nenhum registro encontrado no período selecionado
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
