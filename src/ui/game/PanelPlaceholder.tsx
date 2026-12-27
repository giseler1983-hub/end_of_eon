import type { LucideIcon } from 'lucide-react'

interface PanelPlaceholderProps {
  readonly icon: LucideIcon
  readonly title: string
  readonly text: string
}

export function PanelPlaceholder({ icon: Icon, title, text }: PanelPlaceholderProps) {
  return (
    <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 text-center">
      <span className="text-zinc-700">
        <Icon size={32} />
      </span>
      <div className="text-sm font-medium uppercase tracking-widest text-zinc-500">{title}</div>
      <p className="max-w-[260px] text-xs leading-relaxed text-zinc-600">{text}</p>
    </div>
  )
}