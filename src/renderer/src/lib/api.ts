import type { SquashApi } from '@shared/ipc'

export const api: SquashApi = window.api

/** The message from a failed main-process call, without Electron's "Error invoking remote method" wrapper. */
export function ipcMessage(e: unknown): string {
  const text = e instanceof Error ? e.message : String(e)
  return text.replace(/^Error invoking remote method '[^']*': (?:[A-Za-z]*Error: )?/, '')
}
