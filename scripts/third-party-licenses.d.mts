export declare const ALLOWED: Set<string>
export declare function spdxAllowed(expression: string, allowed?: Set<string>): boolean
export declare function collect(): {
  packages: { name: string; version: string; licence: string; homepage?: string; texts: string[] }[]
  problems: string[]
  warnings: string[]
}
