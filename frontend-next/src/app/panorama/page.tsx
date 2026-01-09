'use client'

import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'

// Dynamic imports para evitar SSR de componentes que usam ECharts/DOM
const ClientLayout = dynamic(() => import('@/components/ClientLayout').then(mod => ({ default: mod.ClientLayout })), { ssr: false })
const MarketPanoramaView = dynamic(() => import('@/components/Panorama/MarketPanoramaView').then(mod => ({ default: mod.MarketPanoramaView })), { ssr: false })

export default function PanoramaPage() {
    const router = useRouter()

    const setActiveTab = (tab: string) => {
        if (tab === 'home') router.push('/')
        else if (tab === 'economy') router.push('/economy')
        else if (tab === 'calendar') router.push('/calendar')
    }

    return (
        <ClientLayout>
            <MarketPanoramaView setActiveTab={setActiveTab} />
        </ClientLayout>
    )
}
