import { createClient } from '@supabase/supabase-js'

/**
 * Credenciais públicas do Supabase, lidas em tempo de build pelo Vite.
 * A chave anon é pública por design; nunca use a service_role no frontend.
 */
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

if (import.meta.env.DEV && !isSupabaseConfigured) {
  console.info(
    '[Supabase] Credenciais não configuradas. O app segue em modo demonstração. ' +
      'Copie .env.example para .env.local e preencha as variáveis.',
  )
}

/**
 * Cliente Supabase ou null enquanto as variáveis de ambiente não estiverem definidas.
 * Assim a interface pode ser apresentada sem quebrar o build ou o runtime.
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

/**
 * Use em fluxos que exigem o banco (ex.: agendamentos). Em modo demonstração,
 * lança um erro claro em vez de falhar silenciosamente.
 */
export function getSupabaseClient() {
  if (!supabase) {
    throw new Error(
      'Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY em .env.local.',
    )
  }

  return supabase
}
