/**
 * Camada de armazenamento com fallback para localStorage
 * quando o Supabase não está configurado.
 */
import { supabase, supabaseConfigurado } from './supabase'

// ─── localStorage helpers ───────────────────────────────────────────────────

function getClientes() {
  try {
    return JSON.parse(localStorage.getItem('triagem_clientes') || '[]')
  } catch {
    return []
  }
}

function saveClientes(lista) {
  localStorage.setItem('triagem_clientes', JSON.stringify(lista))
}

// ─── API pública ─────────────────────────────────────────────────────────────

export async function inserirCliente(registro) {
  if (supabaseConfigurado) {
    const { data, error } = await supabase.from('clientes').insert([registro]).select().single()
    if (error) throw error
    return data
  }

  // Fallback: localStorage
  const clientes = getClientes()
  const novo = {
    ...registro,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  }
  clientes.unshift(novo)
  saveClientes(clientes)
  return novo
}

export async function listarClientes({ resultado, sexo, dataInicio, dataFim, busca, responsavel } = {}) {
  if (supabaseConfigurado) {
    let query = supabase
      .from('clientes')
      .select('*')
      .order('created_at', { ascending: false })

    if (resultado) query = query.eq('resultado_triagem', resultado)
    if (sexo) query = query.eq('sexo', sexo)
    if (dataInicio) query = query.gte('created_at', dataInicio + 'T00:00:00-03:00')
    if (dataFim) query = query.lte('created_at', dataFim + 'T23:59:59-03:00')
    if (busca) query = query.ilike('nome', `%${busca}%`)
    if (responsavel) query = query.eq('responsavel_triagem', responsavel)

    const { data, error } = await query
    if (error) throw error
    return data || []
  }

  // Fallback: localStorage
  let clientes = getClientes()

  if (resultado) clientes = clientes.filter((c) => c.resultado_triagem === resultado)
  if (sexo) clientes = clientes.filter((c) => c.sexo === sexo)
  if (dataInicio) {
    const inicio = new Date(dataInicio + 'T00:00:00-03:00').toISOString()
    clientes = clientes.filter((c) => c.created_at >= inicio)
  }
  if (dataFim) {
    const fim = new Date(dataFim + 'T23:59:59-03:00').toISOString()
    clientes = clientes.filter((c) => c.created_at <= fim)
  }
  if (busca) clientes = clientes.filter((c) => c.nome?.toLowerCase().includes(busca.toLowerCase()))
  if (responsavel) clientes = clientes.filter((c) => c.responsavel_triagem === responsavel)

  return clientes
}

export async function contarPorResultado() {
  if (supabaseConfigurado) {
    const { data, error } = await supabase.from('clientes').select('resultado_triagem')
    if (error) throw error
    const contagem = { QUALIFICADO: 0, ATENDIMENTO_PAGO: 0, BASE_DE_DADOS: 0, total: 0 }
    ;(data || []).forEach((c) => {
      contagem.total++
      if (contagem[c.resultado_triagem] !== undefined) contagem[c.resultado_triagem]++
    })
    return contagem
  }

  // Fallback: localStorage
  const clientes = getClientes()
  const contagem = { QUALIFICADO: 0, ATENDIMENTO_PAGO: 0, BASE_DE_DADOS: 0, total: 0 }
  clientes.forEach((c) => {
    contagem.total++
    if (contagem[c.resultado_triagem] !== undefined) contagem[c.resultado_triagem]++
  })
  return contagem
}

export async function atualizarStatusCRM(id, { status_crm, observacao_crm }) {
  if (supabaseConfigurado) {
    const { error } = await supabase
      .from('clientes')
      .update({ status_crm, observacao_crm })
      .eq('id', id)
    if (error) throw error
    return
  }

  // Fallback: localStorage
  const clientes = getClientes().map((c) =>
    c.id === id ? { ...c, status_crm, observacao_crm } : c
  )
  saveClientes(clientes)
}

export async function deletarCliente(id) {
  if (supabaseConfigurado) {
    const { error } = await supabase.from('clientes').delete().eq('id', id)
    if (error) throw error
    return
  }

  // Fallback: localStorage
  const clientes = getClientes().filter((c) => c.id !== id)
  saveClientes(clientes)
}

export async function triagensPorDia(dias = 7) {
  const hoje = new Date()
  const labels = []
  const valores = []

  for (let i = dias - 1; i >= 0; i--) {
    const d = new Date(hoje)
    d.setDate(d.getDate() - i)
    const label = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
    const dataStr = d.toISOString().split('T')[0]
    labels.push(label)

    if (supabaseConfigurado) {
      const { count } = await supabase
        .from('clientes')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', dataStr + 'T00:00:00')
        .lte('created_at', dataStr + 'T23:59:59')
      valores.push(count || 0)
    } else {
      const clientes = getClientes()
      const count = clientes.filter((c) => c.created_at?.startsWith(dataStr)).length
      valores.push(count)
    }
  }

  return { labels, valores }
}
