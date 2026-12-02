import { formatBytes, savingsPercent } from '@shared/format'
import { cn } from '@renderer/lib/cn'

/**
 * A shelf-edge price label. Before a run it reads "was 5.3 MB, now ?"; while
 * the file is being worked on the "now" slot counts up and a thin rule runs
 * along the bottom; once done the old size is struck through, the new size
 * sits large, and a yellow "reduced" sticker carries the saving.
 */
export function ShelfTag({
  before,
  after,
  progress,
  limitBytes,
  className,
}: {
  before: number
  /** The new size. Leave out while the file is still waiting or in progress. */
  after?: number
  /** 0 to 100 while the file is being compressed. */
  progress?: number
  limitBytes?: number
  className?: string
}) {
  const done = after !== undefined
  const pct = done ? savingsPercent(before, after) : 0
  const fits = !done || limitBytes === undefined || after <= limitBytes
  return (
    <div className={cn('relative flex items-end gap-2 overflow-visible rounded-md border border-line bg-raised py-1 pr-2.5 pl-2', className)}>
      <div className="flex flex-col items-end leading-none">
        <span className={cn('tag-num text-[13px] text-ink-2', done && 'line-through decoration-ink-3')}>
          <span className="sr-only">was </span>
          {formatBytes(before)}
        </span>
        <span className="tag-num text-[19px] font-bold text-ink">
          <span className="sr-only">now </span>
          {done ? (
            formatBytes(after)
          ) : progress !== undefined ? (
            `${Math.floor(progress)}%`
          ) : (
            <span role="img" aria-label="not known yet">
              ?
            </span>
          )}
        </span>
        {limitBytes !== undefined && (
          <span className={cn('mt-0.5 text-[10px] leading-none whitespace-nowrap', fits ? 'text-ink-3' : 'text-brick')}>
            {!done ? `aim ${formatBytes(limitBytes)}` : fits ? `fits ${formatBytes(limitBytes)}` : `over ${formatBytes(limitBytes)}`}
          </span>
        )}
      </div>
      {done &&
        (pct > 0 ? (
          <span
            className="tag-num -mt-3 -mr-4 self-start rounded-sm bg-sticker px-1.5 py-0.5 text-[14px] font-bold text-on-sticker shadow-[0_2px_4px_-1px_rgba(0,0,0,0.35)] motion-safe:animate-[sticker-in_220ms_cubic-bezier(0.16,1,0.3,1)_both] [transform:rotate(-3deg)]"
            role="img"
            aria-label={`${pct}% smaller`}
          >
            −{pct}%
          </span>
        ) : (
          <span className="text-[11px] text-ink-3">{pct < 0 ? `${-pct}% bigger` : 'no change'}</span>
        ))}
      {progress !== undefined && !done && (
        <span className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden rounded-b-md" aria-hidden>
          <span className="block h-full bg-ember transition-[width] duration-300" style={{ width: `${Math.max(2, progress)}%` }} />
        </span>
      )}
    </div>
  )
}
