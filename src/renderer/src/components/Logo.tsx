/** The SquashMedia mark: a shelf tag with a reduced sticker on it. */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3 5.5A2.5 2.5 0 0 1 5.5 3h8.1a2.5 2.5 0 0 1 1.77.73l5.4 5.4a2.5 2.5 0 0 1 0 3.54l-7.9 7.9a2.5 2.5 0 0 1-3.54 0l-5.4-5.4A2.5 2.5 0 0 1 3 13.4z"
        fill="#ffffff"
      />
      <circle cx="7.6" cy="7.6" r="1.6" fill="var(--color-shell)" />
      <rect x="9.6" y="11.2" width="8.4" height="5.2" rx="1" transform="rotate(-45 13.8 13.8)" fill="var(--color-sticker)" />
    </svg>
  )
}
