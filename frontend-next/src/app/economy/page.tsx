'use client'

import dynamic from 'next/dynamic'

// Dynamic imports para evitar SSR de componentes que usam ECharts/DOM
const ClientLayout = dynamic(() => import('@/components/ClientLayout').then(mod => ({ default: mod.ClientLayout })), { ssr: false })
const EconomyView = dynamic(() => import('@/components/Economy/EconomyView').then(mod => ({ default: mod.EconomyView })), { ssr: false })

export default function EconomyPage() {
    return (
        <ClientLayout>
            <EconomyView />
        </ClientLayout>
    )
}
