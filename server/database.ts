import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { type State, rowKey, departments, owner } from '../shared/model'
import { definitions } from '../shared/analytics'
import { generate } from '../shared/seed'
export class Store {
  db: DatabaseSync
  constructor(path: string) {
    this.db = new DatabaseSync(path)
    this.db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;')
    if (!this.db.prepare('PRAGMA user_version').get()?.user_version)
      this.db.exec(readFileSync(new URL('../db/001.sql', import.meta.url), 'utf8'))
    for (const d of definitions)
      this.db.prepare('INSERT OR REPLACE INTO definitions VALUES(?,?,?,?)').run(...d)
    for (const d of departments)
      this.db.prepare('INSERT OR REPLACE INTO departments VALUES(?,?)').run(d, owner(d))
  }
  list() {
    return this.db.prepare("SELECT id,json_extract(metadata,'$.name') as name FROM workspaces").all()
  }
  get(id: string): State {
    const head = this.db.prepare('SELECT metadata FROM workspaces WHERE id=?').get(id)
    if (!head) {
      if (!['demo', 'empty'].includes(id)) throw Error('Unknown workspace')
      const state = generate(undefined, id === 'empty')
      this.put(id, state, true)
      return state
    }
    return {
      ...JSON.parse(String(head.metadata)),
      rows: this.db
        .prepare('SELECT data FROM records WHERE workspace=? ORDER BY rowid')
        .all(id)
        .map((r) => JSON.parse(String(r.data))),
    }
  }
  put(id: string, state: State, init = false) {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const { rows, ...meta } = state
      const rev = this.db.prepare('SELECT rev FROM workspaces WHERE id=?').get(id)?.rev
      if ((!init && rev !== state.rev) || (init && rev != null))
        throw Error('Version conflict. Refresh to load recent changes.')
      if (!init) meta.rev++
      this.db
        .prepare(
          'INSERT INTO workspaces VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET rev=excluded.rev,metadata=excluded.metadata',
        )
        .run(id, meta.rev, JSON.stringify(meta))
      if (rows) {
        this.db.prepare('DELETE FROM records WHERE workspace=?').run(id)
        const stmt = this.db.prepare('INSERT INTO records VALUES (?,?,?,?,?,?)')
        for (const r of rows) stmt.run(id, rowKey(r), r._dept, r._table, r._date, JSON.stringify(r))
      }
      this.db.exec('COMMIT')
      return meta.rev
    } catch (e) {
      this.db.exec('ROLLBACK')
      throw e
    }
  }
}
