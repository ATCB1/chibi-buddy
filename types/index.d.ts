/** The tightest rate-limit window right now, or null off a subscription. */
export type Usage = { percentUsed: number; kind: string; resetsAt?: string } | null

declare module 'claude-code' {
  interface PluginState {
    'chibi-buddy': { usage: Usage; isHappy: boolean; isHidden: boolean }
  }
}
