import express from 'express'
import compression from 'compression'
import { z } from 'zod'
import { Store } from './database'
import { analyze, mapHeaders } from './ai'
import { generate } from '../shared/seed'
import { departments, fields, tables } from '../shared/model'
import { resolve } from 'node:path'
process.loadEnvFile &&
  (() => {
    try {
      process.loadEnvFile()
    } catch {}
  })()
const db = new Store(process.env.DB_FILE || 'db/signalscope.sqlite')
const app = express()
app.disable('x-powered-by')
app.use(compression(), express.json({ limit: '30mb' }))
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (req.method !== 'GET' && (req.get('X-SignalScope') !== '1' || !req.is('application/json')))
    return res.sendStatus(403)
  next()
})
const idOf = (id: string) =>
  z
    .string()
    .regex(/^(demo|empty|archive-\d+)$/)
    .parse(id)
app.get('/api/workspaces', (req, res) => res.json({ list: db.list(), ai: !!process.env.OPENAI_API_KEY }))
app.get('/api/state/:id', (req, res) => res.json(db.get(idOf(req.params.id))))
const row = z
  .object({
    _dept: z.enum(departments),
    _table: z.string(),
    _id: z.string().min(1),
    _date: z.iso.date(),
    _source: z.string(),
  })
  .catchall(z.union([z.string().max(4000), z.number()]))
const state = z
  .object({
    rev: z.number().int(),
    rows: z.array(row).optional(),
    name: z.string().min(1),
    anchor: z.string(),
    updated: z.string(),
    demo: z.boolean(),
    actions: z.array(z.object({}).passthrough()),
    log: z.array(z.unknown()),
    decisions: z.object({}).passthrough(),
    imports: z.array(z.unknown()),
    mappings: z.object({}).passthrough(),
    views: z.object({}).passthrough(),
    rules: z.object({}).passthrough(),
  })
  .passthrough()
app.put('/api/state/:id', (req, res) => {
  const parsed = state.parse(req.body)
  res.json({ rev: db.put(idOf(req.params.id), parsed as any) })
})
app.post('/api/reset', (req, res) => {
  const current = db.get('demo')
  if (current.rev !== req.body.rev) throw Error('Refresh before resetting.')
  if (current.imports.length)
    db.put(
      'archive-' + Date.now(),
      { ...current, name: 'Archive · ' + new Date().toLocaleString('en-GB'), demo: false },
      true,
    )
  db.put('demo', { ...generate(), rev: current.rev })
  res.json(db.get('demo'))
})
app.post('/api/mapping', async (req, res) => {
  const { dept, table, headers } = z
    .object({
      dept: z.enum(departments),
      table: z.string(),
      headers: z.array(z.string().max(120)).max(100),
      consent: z.literal(true),
    })
    .parse(req.body)
  if (!tables[dept].includes(table)) return res.sendStatus(400)
  res.json(await mapHeaders(headers, fields(dept, table)))
})
app.post('/api/analyze/:id', async (req, res) => {
  const { ids } = z
    .object({ ids: z.array(z.string()).max(60), consent: z.literal(true) })
    .parse(req.body)
  res.json(await analyze(db.get(idOf(req.params.id)).rows.filter((r) => ids.includes(r._id))))
})
app.use('/api', (e: any, req: express.Request, res: express.Response, next: express.NextFunction) =>
  res
    .status(409)
    .json({
      error: e.message?.startsWith('Version')
        ? e.message
        : 'Could not save this change. Check the data and refresh.',
    }),
)
if (process.argv.includes('--production')) {
  app.use(express.static('dist'))
  app.get('/{*path}', (_, res) => res.sendFile(resolve('dist/index.html')))
} else {
  const vite = await import('vite')
  app.use(
    (await vite.createServer({ server: { middlewareMode: true, hmr: false }, appType: 'spa' }))
      .middlewares,
  )
}
app.listen(Number(process.env.PORT || 3000), process.env.HOST || '0.0.0.0', () =>
  console.log('SignalScope ready'),
)
