import { Sparkles, Sword, Target, User } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const CLASS_ICONS: Readonly<Record<string, LucideIcon | undefined>> = {
  Sword,
  Sparkles,
  Target,
}

export function resolveClassIcon(iconName: string): LucideIcon {
  return CLASS_ICONS[iconName] ?? User
}