'use client'

import dynamic from 'next/dynamic'

// Dynamic imports para evitar SSR de componentes que usam ECharts/DOM
const ClientLayout = dynamic(() => import('@/components/ClientLayout').then(mod => ({ default: mod.ClientLayout })), { ssr: false })
const HomeView = dynamic(() => import('@/components/Home/HomeView').then(mod => ({ default: mod.HomeView })), { ssr: false })

export default function HomePage() {
  return (
    <ClientLayout>
      <HomeView />
    </ClientLayout>
  )
}
