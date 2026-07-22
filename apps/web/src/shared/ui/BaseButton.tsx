import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface BaseButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly children?: ReactNode
  readonly tone: 'casino' | 'live'
}

export function BaseButton({ children, className = '', tone, ...props }: BaseButtonProps) {
  return (
    <button
      className={`rounded-lg px-4 py-2 font-semibold text-white shadow-sm transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 ${tone === 'casino' ? 'bg-red-600 hover:bg-red-500' : 'bg-emerald-600 hover:bg-emerald-500'} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
