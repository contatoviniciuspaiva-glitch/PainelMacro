'use client'

/**
 * ClientLayout - Wrapper client-side para o layout principal
 * Contém Header, navegação e sidebar
 */
import React, { useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Header } from '@/components/Layout/Header'
import { NewsSidebar } from '@/components/Layout/NewsSidebar'

interface ClientLayoutProps {
    children: React.ReactNode
}

export function ClientLayout({ children }: ClientLayoutProps) {
    const pathname = usePathname()
    const router = useRouter()
    const [activeTab, setActiveTabState] = useState('home')

    // Sync route with activeTab state for Header highlighting
    useEffect(() => {
        if (pathname === '/') setActiveTabState('home')
        else if (pathname === '/panorama') setActiveTabState('panorama')
        else if (pathname === '/economy') setActiveTabState('economy')
        else if (pathname === '/calendar') setActiveTabState('calendar')
    }, [pathname])

    // Navigate to route
    const setActiveTab = (tab: string) => {
        setActiveTabState(tab)
        if (tab === 'home') router.push('/')
        else if (tab === 'panorama') router.push('/panorama')
        else if (tab === 'economy') router.push('/economy')
        else if (tab === 'calendar') router.push('/calendar')
    }

    const showGlobalSidebar = activeTab !== 'panorama' && activeTab !== 'economy'

    return (
        <div className="min-h-screen bg-[#09090b] text-zinc-300 font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
            <Header activeTab={activeTab} setActiveTab={setActiveTab} />

            <main className="flex relative">
                <div className={`flex-1 ${showGlobalSidebar ? 'lg:mr-72' : ''} min-h-[calc(100vh-64px)] flex flex-col w-full`}>
                    <div className={`w-full ${activeTab === 'economy' ? 'p-0' : 'p-4 md:p-6 space-y-8'}`}>
                        {children}
                    </div>
                </div>

                {showGlobalSidebar && <NewsSidebar />}
            </main>
        </div>
    )
}


