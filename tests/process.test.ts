import { describe, expect, it } from 'vitest'
import { runProcess, StallError } from '../src/main/utils/process'

const node = process.execPath

describe('runProcess', () => {
  it('kills a program that stops printing anything', async () => {
    const started = Date.now()
    await expect(
      runProcess(node, ['-e', 'process.stdout.write("x"); setTimeout(() => {}, 60000)'], { stallMs: 400 }),
    ).rejects.toBeInstanceOf(StallError)
    expect(Date.now() - started).toBeLessThan(10_000)
  })

  it('leaves a program alone while it keeps printing', async () => {
    const script = 'let n = 0; const t = setInterval(() => { process.stdout.write("."); if (++n === 8) { clearInterval(t) } }, 100)'
    const r = await runProcess(node, ['-e', script], { stallMs: 400 })
    expect(r.code).toBe(0)
  })

  it('decodes characters split across output chunks', async () => {
    // "é" is two bytes in UTF-8; write them separately.
    const script = 'process.stderr.write(Buffer.from([0xc3])); setTimeout(() => process.stderr.write(Buffer.from([0xa9])), 50)'
    const r = await runProcess(node, ['-e', script])
    expect(r.stderr).toBe('é')
  })
})
