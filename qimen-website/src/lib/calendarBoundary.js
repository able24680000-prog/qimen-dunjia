export function calendarBoundaryNotes(header) {
  const notes = header?.input_notes
  return Array.isArray(notes)
    ? [...new Set(notes.filter(note => typeof note === 'string' && /^(接近|距时辰边界)/.test(note)))]
    : []
}
