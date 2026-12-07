export default function CalendarBoundaryNotice({ notes }) {
  if (!notes.length) return null
  return <ul aria-label="排盘边界提醒" className="mb-3 list-disc space-y-1 border-l-2 border-[var(--qm-secondary)] pl-6 text-sm leading-6 text-[var(--qm-ink-soft)]">
    {notes.map(note => <li key={note}>{note}</li>)}
  </ul>
}
