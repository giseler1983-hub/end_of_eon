export interface TabDef<T extends string> {
  readonly id: T
  readonly label: string
}

interface TabBarProps<T extends string> {
  readonly tabs: readonly TabDef<T>[]
  readonly active: T
  readonly onSelect: (id: T) => void
}

export function TabBar<T extends string>({ tabs, active, onSelect }: TabBarProps<T>) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1 border-b border-zinc-800 px-2 pt-2">
      {tabs.map((tab) => {
        const selected = tab.id === active
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelect(tab.id)}
            className={`rounded-t-md border-b-2 px-3 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
              selected
                ? 'border-amber-500/70 text-amber-200'
                : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}