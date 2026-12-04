import { createContext } from 'react'

export const AuthContext = createContext(null)

export const STAFF_ROLES = ['owner', 'staff']
export const ACCESS_DENIED_MESSAGE = 'Acesso restrito à equipe autorizada'
export const DEMO_EMAIL = 'demo@lumiere.local'
export const DEMO_PASSWORD = 'lumiere-demo'

/**
 * Valida se a sessão do Supabase tem um usuário. O helper não decide permissão:
 * isso é responsabilidade de isOwnerOrStaff.
 */
export function isAuthenticated(session) {
  return Boolean(session?.user)
}

/**
 * Lê o papel confiável de app_metadata.role (não user_metadata), que só pode
 * ser alterado com a service role no servidor.
 */
export function isOwnerOrStaff(user) {
  return STAFF_ROLES.includes(user?.app_metadata?.role)
}
