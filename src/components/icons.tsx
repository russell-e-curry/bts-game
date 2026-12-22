export function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

export function TrashIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
    </svg>
  )
}

/** Skull and crossbones: marks an elimination card. Decorative unless given a label. */
export function SkullIcon({ className, label }: { className?: string; label?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {/* skull */}
      <path d="M12 2.5c-4.1 0-7 2.8-7 6.6 0 2.2 1 3.9 2.5 4.9v2.2c0 .5.4.9.9.9h7.2c.5 0 .9-.4.9-.9V14c1.5-1 2.5-2.7 2.5-4.9 0-3.8-2.9-6.6-7-6.6Z" />
      <circle cx="9.3" cy="9.6" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="14.7" cy="9.6" r="1.5" fill="currentColor" stroke="none" />
      <path d="M11.2 13.1 12 12l.8 1.1" />
      {/* crossbones */}
      <path d="M4 18.5 20 22M20 18.5 4 22" />
    </svg>
  )
}
