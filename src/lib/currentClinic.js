/**
 * Clínica corrente nesta etapa do produto.
 *
 * Enquanto não existe rota por slug nem troca de clínica por sessão, todo o
 * aplicativo opera a clínica padrão criada pela migration multi-tenant.
 * Componentes não devem conhecer este ID: a camada de dados é o único lugar
 * que o aplica às consultas e gravações.
 *
 * O UUID precisa ser o mesmo de public.clinics.id para o slug "lumiere",
 * definido em supabase/schema.sql e na migration de fundação multi-tenant.
 */
export const CURRENT_CLINIC = Object.freeze({
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'lumiere',
})
