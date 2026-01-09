'use client'

import dynamic from 'next/dynamic'

// Dynamic imports para evitar SSR de componentes que usam ECharts/DOM
const ClientLayout = dynamic(() => import('@/components/ClientLayout').then(mod => ({ default: mod.ClientLayout })), { ssr: false })
const CalendarView = dynamic(() => import('@/components/Calendar/CalendarView').then(mod => ({ default: mod.CalendarView })), { ssr: false })

export default function CalendarPage() {
    return (
        <ClientLayout>
            <CalendarView />
        </ClientLayout>
    )
}
