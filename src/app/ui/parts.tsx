import type { ButtonHTMLAttributes, ReactNode } from 'react';
export const panel = 'rounded-2xl border border-line bg-panel';
export const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
export function Button({ on, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return <button type="button" aria-pressed={on} className={`cursor-pointer rounded-full px-3.5 py-2 whitespace-nowrap transition-colors ${focus} ${on ? 'bg-accent text-dark' : 'hover:bg-hover'} ${className}`} {...p} />;
}
export const Bar = ({ children, label, className = '' }: { children: ReactNode; label?: string; className?: string }) => <div role={label ? 'group' : undefined} aria-label={label} className={`pointer-events-auto flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-line bg-panel p-1 [scrollbar-width:none] ${className}`}>{children}</div>;
export const num = (v: number, d = 2) => v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
