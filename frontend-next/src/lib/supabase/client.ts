/**
 * Supabase Client - Browser (Client Components)
 * Usa cookies para armazenamento de sessão
 */
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
    return createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
}

// Singleton para componentes client-side
let browserClient: ReturnType<typeof createBrowserClient> | null = null

export function getSupabaseBrowserClient() {
    if (!browserClient) {
        browserClient = createClient()
    }
    return browserClient
}
