import {
  Circle,
  Footprints,
  Gem,
  Hand,
  HardHat,
  Link,
  Package,
  PersonStanding,
  Shield,
  Shirt,
  Sword,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const SLOT_ICONS: Readonly<Record<string, LucideIcon | undefined>> = {
  HardHat,
  Gem,
  Sword,
  Shirt,
  Shield,
  Circle,
  Link,
  Hand,
  PersonStanding,
  Footprints,
}

export function resolveSlotIcon(iconName: string): LucideIcon {
  return SLOT_ICONS[iconName] ?? Package
}