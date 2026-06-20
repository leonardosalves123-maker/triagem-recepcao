import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Verifica se o Supabase está configurado
export const supabaseConfigurado =
  supabaseUrl &&
  supabaseKey &&
  supabaseUrl !== 'sua_url_aqui' &&
  supabaseKey !== 'sua_chave_aqui'

export const supabase = supabaseConfigurado
  ? createClient(supabaseUrl, supabaseKey)
  : null
