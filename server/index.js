import express from 'express'
import { execFile } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)
const app = express()
let busy = false
const MAX_STEPS = 200
const SKIP = /(^|\/)(node_modules|dist|build)\/|package-lock\.json$|yarn\.lock$|\.min\.(js|css)$/

const git = (args) =>
  run('git', args, {
    timeout: 120000,
    maxBuffer: 100 * 1024 * 1024,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  })

function parseLog(log) {
  const totals = {}
  return log.split('\x01').slice(1).map((block) => {
    const [header, ...rows] = block.split('\n')
    const [author, date, message] = header.split('\x02')
    const changes = {}
    for (const row of rows) {
      const [added, removed, file] = row.split('\t')
      if (!file || added === '-' || SKIP.test(file)) continue
      const path = file.includes('/') ? file : `root/${file}`
      totals[path] = Math.max((totals[path] || 0) + Number(added) - Number(removed), 0)
      changes[path] = totals[path]
    }
    return { author, date, message, changes }
  })
}

// Merge neighbouring commits so big repos stay smooth
function shrink(commits) {
  const size = Math.ceil(commits.length / MAX_STEPS)
  const out = []
  for (let i = 0; i < commits.length; i += size) {
    const group = commits.slice(i, i + size)
    out.push({ ...group.at(-1), changes: Object.assign({}, ...group.map((c) => c.changes)) })
  }
  return out
}

app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', process.env.WEB_ORIGIN || 'http://localhost:5173')
  next()
})

app.get('/api/history', async (req, res) => {
  const repo = String(req.query.repo || '').replace(/(\.git)?\/?$/, '')
  if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(repo)) {
    return res.status(400).json({ error: 'Use a link like https://github.com/user/repo' })
  }
  if (busy) return res.status(429).json({ error: 'Server busy, try again shortly' })
  busy = true
  const dir = await mkdtemp(join(tmpdir(), 'ctm-'))
  try {
    await git(['clone', '--bare', '--single-branch', repo, dir])
    const { stdout } = await git([
      '-C', dir, '-c', 'core.quotepath=false', 'log', '--reverse', '--first-parent',
      '--diff-merges=first-parent', '--no-renames', '--numstat', '--format=%x01%an%x02%aI%x02%s',
    ])
    res.json({ commits: shrink(parseLog(stdout)) })
  } catch (err) {
    console.error(err.message)
    res.status(500).json({ error: 'Could not read that repository. Is it public?' })
  } finally {
    await rm(dir, { recursive: true, force: true })
    busy = false
  }
})

app.listen(process.env.PORT || 3001, '0.0.0.0', () => console.log('API on http://localhost:3001'))
