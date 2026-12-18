export const CASEBOOK_KEY = 'shijia-v26-casebook'
export const CASEBOOK_CHANGED = 'shijia-casebook-changed'
export const MAX_CASEBOOK_RECORDS = 200

export function readCasebook() {
  const records = JSON.parse(localStorage.getItem(CASEBOOK_KEY) ?? '[]')
  if (!Array.isArray(records)) throw new Error('Invalid casebook')
  return records
}

export function writeCasebook(records) {
  localStorage.setItem(CASEBOOK_KEY, JSON.stringify(records.slice(0, MAX_CASEBOOK_RECORDS)))
  window.dispatchEvent(new Event(CASEBOOK_CHANGED))
}

export function appendCasebookRecord(record) {
  writeCasebook([record, ...readCasebook()])
}

export function clearCasebook() {
  localStorage.removeItem(CASEBOOK_KEY)
  window.dispatchEvent(new Event(CASEBOOK_CHANGED))
}
