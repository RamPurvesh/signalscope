import { type State } from '../shared/model'
import { generate } from '../shared/seed'
export const local = import.meta.env.VITE_BROWSER_ONLY === '1'
export async function api(url: string, body?: unknown, method = 'POST') {
  const r = await fetch(
    '/api/' + url,
    body
      ? {
          method,
          headers: { 'X-SignalScope': '1', 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : undefined,
  )
  if (!r.ok) throw Error((await r.json()).error || 'Could not reach the workspace.')
  return r.json()
}
const storage = local
  ? new Promise<IDBDatabase>((ok, fail) => {
      const request = indexedDB.open('signalscope-v1', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('spaces')
      request.onsuccess = () => ok(request.result)
      request.onerror = () => fail(request.error)
    })
  : null
export async function read(id: string): Promise<State> {
  if (!local) return api('state/' + id)
  const db = (await storage)!
  return new Promise((ok, fail) => {
    const store = db.transaction('spaces', 'readwrite').objectStore('spaces'),
      req = store.get(id)
    req.onsuccess = () => {
      const s = req.result || generate(undefined, id === 'empty')
      if (!req.result) store.put(s, id)
      ok(s)
    }
    req.onerror = () => fail(req.error)
  })
}
export async function list() {
  if (!local) return api('workspaces')
  const db = (await storage)!
  return new Promise<any>((ok, fail) => {
    const req = db.transaction('spaces').objectStore('spaces').getAllKeys()
    req.onsuccess = () =>
      ok({
        list: req.result.map((id) => ({
          id,
          name: 'Archive · ' + new Date(Number(String(id).split('-')[1])).toLocaleString(),
        })),
        ai: false,
      })
    req.onerror = () => fail(req.error)
  })
}
export async function write(id: string, s: State, rowsChanged: boolean, reset = false): Promise<State> {
  if (!local) {
    if (reset) return api('reset', { rev: s.rev })
    return { ...s, ...(await api('state/' + id, rowsChanged ? s : { ...s, rows: undefined }, 'PUT')) }
  }
  const db = (await storage)!
  return new Promise((ok, fail) => {
    const tx = db.transaction('spaces', 'readwrite'),
      store = tx.objectStore('spaces'),
      req = store.get(id)
    const updated = { ...(reset ? generate() : s), rev: s.rev + 1 }
    req.onsuccess = () => {
      if (req.result.rev !== s.rev) {
        tx.abort()
        return
      }
      if (reset && s.imports.length)
        store.put({ ...s, demo: false, name: 'Archived demo' }, 'archive-' + Date.now())
      store.put(updated, id)
    }
    tx.onabort = () =>
      fail(Error('Unable to save. Check browser storage and refresh to load current changes.'))
    tx.oncomplete = () => ok(updated)
  })
}
