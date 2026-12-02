// Must be the first import of every entry point. Node creates its worker
// thread pool once, on first use, from UV_THREADPOOL_SIZE. sharp encodes run
// on that pool, and so does every file read and write in the main process, so
// with the default of 4 a batch of photos made previews, History and settings
// saves wait behind long encodes. Leave room for both.
import os from 'node:os'

if (!process.env.UV_THREADPOOL_SIZE) {
  const cores = os.availableParallelism?.() ?? os.cpus().length
  process.env.UV_THREADPOOL_SIZE = String(Math.max(8, Math.min(32, cores + 4)))
}

/** Pool threads SquashMedia's own photo work may use, keeping 4 free for file access. */
export function imageThreadBudget(): number {
  return Math.max(1, Number(process.env.UV_THREADPOOL_SIZE) - 4)
}
