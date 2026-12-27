import type { SaveFile } from './save'
import type { UiSnapshot } from './snapshot'

export type EngineStatus = 'running' | 'paused'

export type EngineCommand =
  | { readonly type: 'start' }
  | { readonly type: 'pause' }
  | { readonly type: 'reset' }
  | { readonly type: 'save' }
  | { readonly type: 'load'; readonly save: SaveFile }
  | { readonly type: 'newGame'; readonly heroName: string; readonly classId: string }

export type EngineEvent =
  | { readonly type: 'status'; readonly status: EngineStatus }
  | { readonly type: 'snapshot'; readonly snapshot: UiSnapshot }
  | { readonly type: 'saved'; readonly save: SaveFile }