/* The part of the claude.ai artifact runtime used here. Absent from the installed app. */
interface ClaudeDocument {
  id: string
  exists: boolean
  data(): Record<string, unknown> | undefined
}
interface ClaudeSnapshot {
  docs: ClaudeDocument[]
  metadata: { fromCache: boolean }
}
interface ClaudeDb {
  doc(path: string): { get(): Promise<ClaudeDocument>; set(value: object): Promise<void> }
  collection(path: string): { onSnapshot(next: (s: ClaudeSnapshot) => void, error: () => void): void }
}
interface Window {
  claude?: {
    use?(capability: 'db'): Promise<ClaudeDb | null>
    hot?: {
      data?: unknown
      snapshot?(save: () => unknown): void
      ready?(start: (data: unknown) => void): void
    }
  }
}
