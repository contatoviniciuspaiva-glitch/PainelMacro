/**
 * DataViewSelector - Dropdown for switching data visualization mode
 * 
 * Position: Top-right corner of projection charts
 * Options: Original (Nível), Variação % (MoM), Acumulado 12m (YoY), No Ano (YTD)
 */

import React from 'react';
import { ChevronDown, Eye } from 'lucide-react';
import { DataViewMode } from '../../hooks/useDataTransformer';

interface DataViewSelectorProps {
    value: DataViewMode;
    onChange: (mode: DataViewMode) => void;
    disabled?: boolean;
    className?: string;
}

const VIEW_OPTIONS: { value: DataViewMode; label: string; shortLabel: string }[] = [
    { value: 'original', label: 'Original (Nível)', shortLabel: 'Nível' },
    { value: 'mom', label: 'Variação % (MoM)', shortLabel: 'MoM %' },
    { value: 'yoy', label: 'Acumulado 12m', shortLabel: '12M' },
    { value: 'ytd', label: 'No Ano (YTD)', shortLabel: 'YTD' }
];

export const DataViewSelector: React.FC<DataViewSelectorProps> = ({
    value,
    onChange,
    disabled = false,
    className = ''
}) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const dropdownRef = React.useRef<HTMLDivElement>(null);

    // Close on outside click
    React.useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = VIEW_OPTIONS.find(opt => opt.value === value) || VIEW_OPTIONS[0];

    return (
        <div ref={dropdownRef} className={`relative ${className}`}>
            <button
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                className={`
                    flex items-center gap-1.5 px-2.5 py-1.5 
                    bg-zinc-900 border border-zinc-700 rounded-md
                    text-[11px] font-medium text-zinc-300
                    hover:border-emerald-500/50 hover:text-white
                    transition-colors
                    ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                `}
            >
                <Eye size={12} className="text-emerald-500" />
                <span>{selectedOption.shortLabel}</span>
                <ChevronDown size={12} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && !disabled && (
                <div className="absolute top-full right-0 mt-1 w-44 bg-[#0c0c0e] border border-zinc-700 rounded-lg shadow-xl z-50 overflow-hidden">
                    <div className="py-1">
                        <div className="px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-zinc-500">
                            Visão do Dado
                        </div>
                        {VIEW_OPTIONS.map(option => (
                            <button
                                key={option.value}
                                onClick={() => {
                                    onChange(option.value);
                                    setIsOpen(false);
                                }}
                                className={`
                                    w-full text-left px-3 py-2 text-xs
                                    hover:bg-zinc-800 transition-colors
                                    ${option.value === value
                                        ? 'text-emerald-400 bg-emerald-500/10'
                                        : 'text-zinc-300'
                                    }
                                `}
                            >
                                <div className="flex items-center justify-between">
                                    <span>{option.label}</span>
                                    {option.value === value && (
                                        <span className="text-emerald-500">✓</span>
                                    )}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DataViewSelector;


