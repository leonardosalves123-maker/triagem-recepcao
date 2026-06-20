import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { listarClientes, deletarCliente, atualizarStatusCRM } from '../lib/storage'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const RESPONSAVEIS = ['Leonardo', 'Mariana', 'Andreila', 'Maria Tereza', 'Arthur', 'Ana Carolina', 'Outros']

const RESULTADO_STYLES = {
  QUALIFICADO: 'bg-green-100 text-green-800 border border-green-200',
  ATENDIMENTO_PAGO: 'bg-blue-100 text-blue-800 border border-blue-200',
  BASE_DE_DADOS: 'bg-gray-100 text-gray-700 border border-gray-200',
}

const RESULTADO_ICONS = {
  QUALIFICADO: '🟢',
  ATENDIMENTO_PAGO: '💰',
  BASE_DE_DADOS: '🗄️',
}

const CRM_CONFIG = {
  'Pendente':            { style: 'bg-gray-100 text-gray-600 border border-gray-300',    icone: '⏳' },
  'Fechou contrato':     { style: 'bg-green-100 text-green-800 border border-green-200', icone: '✅' },
  'Atendimento gratuito':{ style: 'bg-blue-100 text-blue-800 border border-blue-200',    icone: '🤝' },
  'Atendimento pago':    { style: 'bg-purple-100 text-purple-800 border border-purple-200', icone: '💰' },
  'Banco de dados':      { style: 'bg-amber-100 text-amber-800 border border-amber-200', icone: '🗄️' },
  'Não fechou':          { style: 'bg-red-100 text-red-800 border border-red-200',       icone: '❌' },
}

const CRM_OPTIONS = Object.keys(CRM_CONFIG)

export default function ClienteList() {
  const navigate = useNavigate()
  const [clientes, setClientes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [busca, setBusca] = useState('')
  const [filtroResultado, setFiltroResultado] = useState('')
  const [filtroCrm, setFiltroCrm] = useState('')
  const [filtroResponsavel, setFiltroResponsavel] = useState('')
  const [clienteSelecionado, setClienteSelecionado] = useState(null)
  const [confirmandoDelete, setConfirmandoDelete] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [pagina, setPagina] = useState(1)
  const POR_PAGINA = 20

  // CRM edit state
  const [crmStatus, setCrmStatus] = useState('Pendente')
  const [crmObs, setCrmObs] = useState('')
  const [salvandoCrm, setSalvandoCrm] = useState(false)
  const [crmSalvo, setCrmSalvo] = useState(false)

  useEffect(() => {
    carregarClientes()
  }, [filtroResultado])

  useEffect(() => {
    if (clienteSelecionado) {
      setCrmStatus(clienteSelecionado.status_crm || 'Pendente')
      setCrmObs(clienteSelecionado.observacao_crm || '')
      setCrmSalvo(false)
    }
  }, [clienteSelecionado?.id])

  async function carregarClientes() {
    setCarregando(true)
    try {
      const data = await listarClientes({ resultado: filtroResultado || undefined })
      setClientes(data)
    } catch (err) {
      console.error('Erro ao carregar clientes:', err)
    } finally {
      setCarregando(false)
    }
  }

  const clientesFiltrados = clientes.filter((c) => {
    const termo = busca.toLowerCase()
    const matchBusca =
      c.nome?.toLowerCase().includes(termo) ||
      c.cpf?.includes(termo) ||
      c.telefone?.includes(termo)
    const matchCrm = !filtroCrm || (c.status_crm || 'Pendente') === filtroCrm
    const matchResponsavel = !filtroResponsavel || (c.responsavel_triagem || '') === filtroResponsavel
    return matchBusca && matchCrm && matchResponsavel
  })

  const totalPaginas = Math.ceil(clientesFiltrados.length / POR_PAGINA)
  const clientesPagina = clientesFiltrados.slice(
    (pagina - 1) * POR_PAGINA,
    pagina * POR_PAGINA
  )

  async function handleSalvarCrm() {
    if (!clienteSelecionado) return
    setSalvandoCrm(true)
    try {
      await atualizarStatusCRM(clienteSelecionado.id, {
        status_crm: crmStatus,
        observacao_crm: crmObs,
      })
      setClientes((prev) =>
        prev.map((c) =>
          c.id === clienteSelecionado.id
            ? { ...c, status_crm: crmStatus, observacao_crm: crmObs }
            : c
        )
      )
      setClienteSelecionado((prev) => ({
        ...prev,
        status_crm: crmStatus,
        observacao_crm: crmObs,
      }))
      setCrmSalvo(true)
    } catch (err) {
      alert('Erro ao salvar status CRM: ' + err.message)
    } finally {
      setSalvandoCrm(false)
    }
  }

  async function handleDeletar() {
    if (!clienteSelecionado) return
    setExcluindo(true)
    try {
      await deletarCliente(clienteSelecionado.id)
      setClientes((prev) => prev.filter((c) => c.id !== clienteSelecionado.id))
      setClienteSelecionado(null)
      setConfirmandoDelete(false)
    } catch (err) {
      console.error('Erro ao excluir:', err)
      alert('Erro ao excluir cliente: ' + err.message)
    } finally {
      setExcluindo(false)
    }
  }

  const crmAtual = (status) => CRM_CONFIG[status] || CRM_CONFIG['Pendente']

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-[#1e3a5f]">Clientes</h2>
          <p className="text-sm text-gray-500">{clientes.length} registros no banco de dados</p>
        </div>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 bg-[#1e3a5f] text-white rounded-lg text-sm font-medium hover:bg-[#2d4f7c] transition-colors"
        >
          + Novo Atendimento
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Buscar por nome, CPF ou telefone..."
          value={busca}
          onChange={(e) => { setBusca(e.target.value); setPagina(1) }}
          className="flex-1 min-w-48 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
        />
        <select
          value={filtroResultado}
          onChange={(e) => { setFiltroResultado(e.target.value); setPagina(1) }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
        >
          <option value="">Todos os resultados</option>
          <option value="QUALIFICADO">Qualificados</option>
          <option value="ATENDIMENTO_PAGO">Atend. Pago</option>
          <option value="BASE_DE_DADOS">Base de Dados</option>
        </select>
        <select
          value={filtroCrm}
          onChange={(e) => { setFiltroCrm(e.target.value); setPagina(1) }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
        >
          <option value="">Todos os status CRM</option>
          {CRM_OPTIONS.map((op) => (
            <option key={op} value={op}>{op}</option>
          ))}
        </select>
        <select
          value={filtroResponsavel}
          onChange={(e) => { setFiltroResponsavel(e.target.value); setPagina(1) }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
        >
          <option value="">Todos os responsáveis</option>
          {RESPONSAVEIS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      {/* Tabela */}
      {carregando ? (
        <div className="text-center py-16 text-gray-400">
          <svg className="animate-spin w-8 h-8 mx-auto mb-2" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Carregando...
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Nome</th>
                    <th className="px-4 py-3 text-left">CPF</th>
                    <th className="px-4 py-3 text-left">Telefone</th>
                    <th className="px-4 py-3 text-left">Idade</th>
                    <th className="px-4 py-3 text-left">Resultado</th>
                    <th className="px-4 py-3 text-left">Status CRM</th>
                    <th className="px-4 py-3 text-left">Responsável</th>
                    <th className="px-4 py-3 text-left">Data</th>
                    <th className="px-4 py-3 text-left">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {clientesPagina.map((c) => {
                    const crm = crmAtual(c.status_crm || 'Pendente')
                    return (
                      <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 font-medium text-gray-800">{c.nome}</td>
                        <td className="px-4 py-3 text-gray-500 font-mono text-xs">{c.cpf || '—'}</td>
                        <td className="px-4 py-3 text-gray-500">{c.telefone || '—'}</td>
                        <td className="px-4 py-3 text-gray-600">{c.idade_calculada ?? '—'} anos</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${RESULTADO_STYLES[c.resultado_triagem] || RESULTADO_STYLES.BASE_DE_DADOS}`}>
                            {RESULTADO_ICONS[c.resultado_triagem]} {c.resultado_triagem}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${crm.style}`}>
                            {crm.icone} {c.status_crm || 'Pendente'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-xs">
                          {c.responsavel_triagem || '—'}
                        </td>
                        <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                          {formatarData(c.created_at)}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => setClienteSelecionado(c)}
                            className="text-[#3b82f6] hover:text-[#1e3a5f] text-xs font-medium transition-colors"
                          >
                            Ver
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                  {clientesPagina.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                        Nenhum cliente encontrado
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Paginação */}
          {totalPaginas > 1 && (
            <div className="flex items-center justify-center gap-2 mt-4">
              <button
                disabled={pagina === 1}
                onClick={() => setPagina((p) => p - 1)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Anterior
              </button>
              <span className="text-sm text-gray-500">Página {pagina} de {totalPaginas}</span>
              <button
                disabled={pagina === totalPaginas}
                onClick={() => setPagina((p) => p + 1)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Próxima
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal de detalhes */}
      {clienteSelecionado && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white">
              <h3 className="text-lg font-bold text-[#1e3a5f]">{clienteSelecionado.nome}</h3>
              <button
                onClick={() => { setClienteSelecionado(null); setConfirmandoDelete(false) }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              {/* Resultado triagem */}
              <div className="p-4 rounded-lg border border-gray-200 bg-gray-50">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">{RESULTADO_ICONS[clienteSelecionado.resultado_triagem]}</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-bold ${RESULTADO_STYLES[clienteSelecionado.resultado_triagem]}`}>
                    {clienteSelecionado.resultado_triagem}
                  </span>
                </div>
                <p className="text-sm text-gray-700">{clienteSelecionado.motivo_resultado}</p>
              </div>

              {/* CRM — Acompanhamento */}
              <div className="p-4 rounded-lg border-2 border-[#1e3a5f]/20 bg-[#1e3a5f]/5">
                <h4 className="text-xs font-bold text-[#1e3a5f] uppercase mb-3 flex items-center gap-2">
                  <span>📊</span> CRM — Acompanhamento
                </h4>

                <div className="mb-3">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Status do cliente</label>
                  <div className="flex flex-wrap gap-2">
                    {CRM_OPTIONS.map((op) => {
                      const cfg = CRM_CONFIG[op]
                      return (
                        <button
                          key={op}
                          onClick={() => { setCrmStatus(op); setCrmSalvo(false) }}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                            crmStatus === op
                              ? cfg.style + ' ring-2 ring-offset-1 ring-[#1e3a5f]'
                              : 'bg-white text-gray-500 border-gray-300 hover:border-gray-400'
                          }`}
                        >
                          {cfg.icone} {op}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="mb-3">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Observações</label>
                  <textarea
                    value={crmObs}
                    onChange={(e) => { setCrmObs(e.target.value); setCrmSalvo(false) }}
                    placeholder="Ex: Cliente ligou em 10/05, vai pensar. Retornar em 2 semanas..."
                    rows={3}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6] resize-none"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={handleSalvarCrm}
                    disabled={salvandoCrm}
                    className="px-4 py-1.5 bg-[#1e3a5f] text-white text-xs font-medium rounded-lg hover:bg-[#2d4f7c] disabled:opacity-60 transition-colors"
                  >
                    {salvandoCrm ? 'Salvando...' : 'Salvar status'}
                  </button>
                  {crmSalvo && (
                    <span className="text-xs text-green-600 font-medium">✅ Salvo com sucesso</span>
                  )}
                </div>
              </div>

              {/* Dados pessoais */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Dados Pessoais</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-gray-500">CPF:</span> <span className="font-medium">{clienteSelecionado.cpf || '—'}</span></div>
                  <div><span className="text-gray-500">Telefone:</span> <span className="font-medium">{clienteSelecionado.telefone || '—'}</span></div>
                  <div><span className="text-gray-500">Sexo:</span> <span className="font-medium">{clienteSelecionado.sexo || '—'}</span></div>
                  <div><span className="text-gray-500">Idade:</span> <span className="font-medium">{clienteSelecionado.idade_calculada} anos</span></div>
                  <div><span className="text-gray-500">Data Nasc.:</span> <span className="font-medium">{clienteSelecionado.data_nascimento || '—'}</span></div>
                </div>
              </div>

              {/* Contribuição */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Contribuição</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-gray-500">TC:</span> <span className="font-medium">{clienteSelecionado.tempo_contribuicao ?? '—'} anos</span></div>
                  <div><span className="text-gray-500">Situação:</span> <span className="font-medium">{clienteSelecionado.situacao_contributiva || '—'}</span></div>
                  <div><span className="text-gray-500">Servidor:</span> <span className="font-medium">{clienteSelecionado.servidor_publico ? 'Sim' : 'Não'}</span></div>
                  {clienteSelecionado.tipo_previdencia && (
                    <div><span className="text-gray-500">Previdência:</span> <span className="font-medium">{clienteSelecionado.tipo_previdencia}</span></div>
                  )}
                </div>
              </div>

              {/* Renda */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Renda e Família</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-gray-500">BPC/LOAS:</span> <span className="font-medium">{clienteSelecionado.e_bpc ? 'Sim' : 'Não'}</span></div>
                  <div><span className="text-gray-500">Pessoas na casa:</span> <span className="font-medium">{clienteSelecionado.num_pessoas_casa ?? '—'}</span></div>
                  <div><span className="text-gray-500">Renda familiar:</span> <span className="font-medium">R$ {clienteSelecionado.renda_familiar_total?.toFixed(2) ?? '—'}</span></div>
                  <div><span className="text-gray-500">Renda per capita:</span> <span className="font-medium">R$ {clienteSelecionado.renda_per_capita?.toFixed(2) ?? '—'}</span></div>
                </div>
              </div>

              {/* Projeções */}
              {clienteSelecionado.projecoes_datas && clienteSelecionado.projecoes_datas.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Projeções</h4>
                  <div className="space-y-2">
                    {clienteSelecionado.projecoes_datas.map((p, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm">
                        <span>📅</span>
                        <div>
                          <span className="font-medium capitalize">{p.dataFormatada}</span>
                          <span className="text-gray-500"> — {p.descricao}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                <p className="text-xs text-gray-400">
                  Atendimento realizado em {formatarData(clienteSelecionado.created_at)}
                </p>
                {!confirmandoDelete ? (
                  <button
                    onClick={() => setConfirmandoDelete(true)}
                    className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors"
                  >
                    Excluir registro
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-red-600 font-medium">Confirmar exclusão?</span>
                    <button
                      onClick={handleDeletar}
                      disabled={excluindo}
                      className="px-3 py-1 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors"
                    >
                      {excluindo ? 'Excluindo...' : 'Sim, excluir'}
                    </button>
                    <button
                      onClick={() => setConfirmandoDelete(false)}
                      className="px-3 py-1 border border-gray-300 text-gray-600 text-xs rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  function formatarData(iso) {
    if (!iso) return '—'
    try {
      return format(parseISO(iso), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
    } catch {
      return '—'
    }
  }
}
