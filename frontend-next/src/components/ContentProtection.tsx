/**
 * ==============================================================================
 * CONTENTPROTECTION.TSX - Sistema de Proteção de Conteúdo
 * ==============================================================================
 * 
 * RESPONSABILIDADE:
 * -----------------
 * Componente e hooks para proteção de conteúdo premium.
 * Bloqueia cópia, clique direito e seleção em áreas protegidas.
 * 
 * USO:
 * ----
 * 1. Wrapper para conteúdo: <ProtectedContent>...</ProtectedContent>
 * 2. Hook para verificação: const { isPro } = useContentProtection()
 * 3. Blur para free users: <PremiumGate>...</PremiumGate>
 * 
 * SEGURANÇA:
 * ----------
 * ⚠️ Esta proteção é de UX apenas! 
 * A verdadeira proteção DEVE estar no backend (não enviar dados).
 * Usuários avançados podem desabilitar JS.
 * 
 * Autor: Equipe PainelMacro
 * Última Atualização: 2026-01-04
 * ==============================================================================
 */

import React, { useEffect, ReactNode, useCallback } from 'react';

// =============================================================================
// INTERFACES
// =============================================================================
interface ProtectedContentProps {
    children: ReactNode;
    className?: string;
    blockCopy?: boolean;
    blockContextMenu?: boolean;
    blockKeyboardShortcuts?: boolean;
}

interface PremiumGateProps {
    children: ReactNode;
    isPro?: boolean;
    blurIntensity?: number;
    upgradeMessage?: string;
    className?: string;
}

// =============================================================================
// PROTECTED CONTENT WRAPPER
// =============================================================================
/**
 * Envolve conteúdo sensível com proteções anti-cópia.
 * 
 * @example
 * <ProtectedContent>
 *   <table>...dados sensíveis...</table>
 * </ProtectedContent>
 */
export const ProtectedContent: React.FC<ProtectedContentProps> = ({
    children,
    className = '',
    blockCopy = true,
    blockContextMenu = true,
    blockKeyboardShortcuts = true,
}) => {
    // Handler para bloquear cópia
    const handleCopy = useCallback((e: ClipboardEvent) => {
        if (blockCopy) {
            e.preventDefault();
            console.warn('[ContentProtection] Cópia bloqueada');
        }
    }, [blockCopy]);

    // Handler para bloquear clique direito
    const handleContextMenu = useCallback((e: MouseEvent) => {
        if (blockContextMenu) {
            e.preventDefault();
            console.warn('[ContentProtection] Menu de contexto bloqueado');
        }
    }, [blockContextMenu]);

    // Handler para bloquear Ctrl+C, Ctrl+A, etc.
    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        if (!blockKeyboardShortcuts) return;

        const isCtrlOrCmd = e.ctrlKey || e.metaKey;
        const blockedKeys = ['c', 'a', 'x', 'p', 's'];

        if (isCtrlOrCmd && blockedKeys.includes(e.key.toLowerCase())) {
            e.preventDefault();
            console.warn(`[ContentProtection] Atalho Ctrl+${e.key.toUpperCase()} bloqueado`);
        }

        // Bloquear PrintScreen
        if (e.key === 'PrintScreen') {
            e.preventDefault();
        }
    }, [blockKeyboardShortcuts]);

    useEffect(() => {
        const element = document.querySelector('.protected-content');

        if (element) {
            element.addEventListener('copy', handleCopy as EventListener);
            element.addEventListener('contextmenu', handleContextMenu as EventListener);
            element.addEventListener('keydown', handleKeyDown as EventListener);
        }

        return () => {
            if (element) {
                element.removeEventListener('copy', handleCopy as EventListener);
                element.removeEventListener('contextmenu', handleContextMenu as EventListener);
                element.removeEventListener('keydown', handleKeyDown as EventListener);
            }
        };
    }, [handleCopy, handleContextMenu, handleKeyDown]);

    return (
        <div
            className={`protected-content ${className}`}
            data-protected="true"
            onCopy={(e) => blockCopy && e.preventDefault()}
            onContextMenu={(e) => blockContextMenu && e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
        >
            {children}
        </div>
    );
};

// =============================================================================
// PREMIUM GATE - Blur para usuários não-PRO
// =============================================================================
/**
 * Oculta visualmente conteúdo para usuários gratuitos.
 * 
 * ⚠️ IMPORTANTE: Isto é apenas UX! Os dados NÃO devem ser enviados
 * pela API se o usuário não for PRO.
 * 
 * @example
 * <PremiumGate isPro={user.isPro}>
 *   <TabelaDadosSensiveis />
 * </PremiumGate>
 */
export const PremiumGate: React.FC<PremiumGateProps> = ({
    children,
    isPro = false,
    blurIntensity = 8,
    upgradeMessage = 'Conteúdo exclusivo para assinantes PRO',
    className = '',
}) => {
    if (isPro) {
        return <>{children}</>;
    }

    return (
        <div className={`relative ${className}`}>
            {/* Conteúdo borrado */}
            <div
                className="premium-blur"
                style={{ filter: `blur(${blurIntensity}px)` }}
                aria-hidden="true"
            >
                {children}
            </div>

            {/* Overlay com mensagem */}
            <div className="premium-blur-overlay">
                <div className="text-center p-6 bg-zinc-900/90 rounded-xl border border-zinc-700 shadow-2xl max-w-sm">
                    <div className="w-12 h-12 mx-auto mb-4 bg-amber-500/10 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2">
                        {upgradeMessage}
                    </h3>
                    <p className="text-sm text-zinc-400 mb-4">
                        Faça upgrade para acessar todos os dados e análises.
                    </p>
                    <button className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-2 px-4 rounded-lg font-bold text-sm transition-colors">
                        Assinar PRO
                    </button>
                </div>
            </div>
        </div>
    );
};

// =============================================================================
// GLOBAL PROTECTION INITIALIZER
// =============================================================================
/**
 * Inicializa proteções globais (chamar uma vez no App.tsx)
 */
export const initGlobalContentProtection = (): void => {
    // Bloquear clique direito globalmente em áreas protegidas
    document.addEventListener('contextmenu', (e) => {
        const target = e.target as HTMLElement;
        if (target.closest('.protected-content') || target.closest('[data-protected="true"]')) {
            e.preventDefault();
        }
    });

    // Bloquear arrastar imagens
    document.addEventListener('dragstart', (e) => {
        const target = e.target as HTMLElement;
        if (target.tagName === 'IMG' && target.closest('.protected-content')) {
            e.preventDefault();
        }
    });

    // Bloquear Ctrl+Shift+I (DevTools) - Apenas UX, fácil de contornar
    document.addEventListener('keydown', (e) => {
        // Ctrl+Shift+I, Ctrl+Shift+J, F12
        if (
            (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
            e.key === 'F12'
        ) {
            // Apenas log, não bloqueia (usuários legítimos podem precisar)
            console.warn('[ContentProtection] DevTools shortcut detectado');
        }
    });

    console.log('[ContentProtection] Proteções globais inicializadas');
};

// =============================================================================
// HOOK PARA USO EM COMPONENTES
// =============================================================================
/**
 * Hook para verificar status PRO e aplicar proteções.
 * 
 * @example
 * const { isPro, protectionProps } = useContentProtection();
 * return <div {...protectionProps}>...</div>;
 */
export const useContentProtection = () => {
    // TODO: Integrar com sistema de autenticação real
    // Por enquanto, simula que todos são usuários gratuitos
    const isPro = false;

    const protectionProps = {
        className: 'protected-content',
        'data-protected': 'true',
        onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
        onCopy: (e: React.ClipboardEvent) => e.preventDefault(),
        onDragStart: (e: React.DragEvent) => e.preventDefault(),
    };

    return {
        isPro,
        protectionProps,
    };
};

export default ProtectedContent;


