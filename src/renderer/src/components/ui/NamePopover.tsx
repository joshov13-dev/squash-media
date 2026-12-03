import * as Popover from '@radix-ui/react-popover'
import { type ReactNode, useId, useState } from 'react'
import { Button, POPUP_COLLISION } from './controls'

/** A small popover that asks for a name, for saving presets. */
export function NamePopover({
  children,
  label,
  placeholder,
  submit,
  onSave,
  align = 'end',
}: {
  /** The trigger. */
  children: ReactNode
  label: string
  placeholder: string
  submit: string
  onSave: (name: string) => void
  align?: 'start' | 'center' | 'end'
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const id = useId()
  const save = (): void => {
    const n = name.trim()
    if (!n) return
    onSave(n)
    setName('')
    setOpen(false)
  }
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>{children}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align={align}
          sideOffset={6}
          collisionPadding={POPUP_COLLISION}
          className="z-50 w-64 rounded-lg border border-line bg-raised p-3 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)]"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <label className="block text-[12px] font-medium text-ink-2" htmlFor={id}>
              {label}
            </label>
            <input
              id={id}
              // biome-ignore lint/a11y/noAutofocus: the popover opens to type a name, so focus goes straight to the box
              autoFocus
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              placeholder={placeholder}
              className="mt-1.5 h-8 w-full rounded-md bg-ground px-2.5 outline-none placeholder:text-ink-3 focus:bg-hover"
            />
            <div className="mt-2.5 flex justify-end">
              <Button size="sm" variant="primary" type="submit" disabled={!name.trim()}>
                {submit}
              </Button>
            </div>
          </form>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
