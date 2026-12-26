#!/usr/bin/env node
/**
 * Static counterpart of .claude/workflows/validate-sparkrun-recipes.js Discover.
 *
 * That file is a Claude Code agent workflow (agent()/phase()/top-level return)
 * and cannot run under Node. This script walks the same trees:
 *   - from the repo root: recipes/<family>/*.yaml (skip recipes/mods/)
 *     plus any *.yaml sitting directly in the given directory (old flat layout)
 *   - from a recipes/ (or other) directory: recurse, skip mods/
 * and requires a top-level model: and runtime: key.
 *
 * Then it checks each recipe against the repo's rules and prints one
 * `WARN <check> <recipe>: <detail>` line per finding:
 *   container-mutable   container: is missing or a floating tag (IMAGE-POLICY.md)
 *   revision-not-passed model_revision: is set on a vLLM/SGLang recipe but
 *                       command: never passes --revision (CLAUDE.md)
 *   mod-missing         a mods: entry does not resolve next to the recipe
 *   gpu-mem-band        defaults.gpu_memory_utilization is outside 0.70-0.82
 *                       with no comment on its line (CLAUDE.md)
 *   status-index        metadata.status is not a CONTEXT.md value, the recipe
 *                       has no INDEX.md row, or the status claims more than
 *                       INDEX.md records
 * Findings are warnings (exit 0) until each check is promoted; --strict makes
 * any finding fail. Recipes are read line by line, not with a YAML library,
 * because the repo has no dependencies and gpu-mem-band reads comments.
 *
 * Usage: node scripts/validate-recipes.mjs [--dir PATH] [--strict]
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

function resolveDir() {
  const flag = process.argv.indexOf('--dir')
  if (flag >= 0 && process.argv[flag + 1]) return path.resolve(process.argv[flag + 1])
  if (process.env.SPARKRUN_RECIPES_DIR) return path.resolve(process.env.SPARKRUN_RECIPES_DIR)
  return process.cwd()
}

function isRecipeYaml(text) {
  return /(^|\n)model\s*:/.test(text) && /(^|\n)runtime\s*:/.test(text)
}

function shouldSkipDir(name) {
  return name === 'mods' || name === 'node_modules' || name === '.git'
}

function walk(abs, rel, out) {
  let entries
  try {
    entries = fs.readdirSync(abs, { withFileTypes: true })
  } catch (err) {
    console.error(`FAIL cannot read ${abs}: ${err.message}`)
    process.exit(1)
  }
  for (const ent of entries) {
    if (ent.isDirectory()) {
      if (shouldSkipDir(ent.name)) continue
      walk(path.join(abs, ent.name), rel ? `${rel}/${ent.name}` : ent.name, out)
    } else if (ent.isFile() && /\.ya?ml$/i.test(ent.name)) {
      const fileRel = rel ? `${rel}/${ent.name}` : ent.name
      let text
      try {
        text = fs.readFileSync(path.join(abs, ent.name), 'utf8')
      } catch (err) {
        out.push({ rel: fileRel, error: `unreadable (${err.message})` })
        continue
      }
      if (isRecipeYaml(text)) out.push({ rel: fileRel, ok: true })
    }
  }
}

function collectDirectYaml(dir, out) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!ent.isFile() || !/\.ya?ml$/i.test(ent.name)) continue
    let text
    try {
      text = fs.readFileSync(path.join(dir, ent.name), 'utf8')
    } catch (err) {
      out.push({ rel: ent.name, error: `unreadable (${err.message})` })
      continue
    }
    if (isRecipeYaml(text)) out.push({ rel: ent.name, ok: true })
  }
}

const dir = resolveDir()
const found = []
const recipesSub = path.join(dir, 'recipes')
if (fs.existsSync(recipesSub) && fs.statSync(recipesSub).isDirectory()) {
  walk(recipesSub, 'recipes', found)
  collectDirectYaml(dir, found)
} else {
  walk(dir, '', found)
}

found.sort((a, b) => a.rel.localeCompare(b.rel))
const ok = found.filter((f) => f.ok)
const failed = found.filter((f) => f.error)

if (!ok.length) {
  console.error(`No recipe YAMLs (with model: + runtime: keys) found under ${dir}`)
  process.exit(1)
}

console.log(`Discovered ${ok.length} recipe YAML files under ${dir}`)
for (const f of ok) console.log(`  ${f.rel}`)
for (const f of failed) console.error(`FAIL ${f.rel}: ${f.error}`)
if (failed.length) process.exit(1)

// ---- rule checks -----------------------------------------------------------

function stripComment(value) {
  const m = value.match(/^((?:[^#'"]|'[^']*'|"[^"]*")*?)\s+#(.*)$/)
  return m ? { value: m[1].trim(), comment: m[2].trim() } : { value: value.trim(), comment: '' }
}

function unquote(v) {
  return v.replace(/^(['"])(.*)\1$/, '$2')
}

// Reads the subset of YAML recipes use: top-level scalars, one level of the
// defaults:/metadata: maps, a block-list mods:, and a block-scalar command:.
function readRecipe(text) {
  const r = { top: {}, defaults: {}, metadata: {}, mods: [], command: '' }
  let section = null
  for (const line of text.split('\n')) {
    if (/^\s*(#.*)?$/.test(line)) {
      if (section === 'command' && line.trim() !== '' && !line.startsWith(' ')) section = null
      else if (section === 'command') r.command += line + '\n'
      continue
    }
    const indent = line.match(/^ */)[0].length
    if (indent === 0) {
      section = null
      const m = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/)
      if (!m) continue
      const [, key, rest] = m
      const { value } = stripComment(rest)
      if (key === 'defaults' || key === 'metadata' || key === 'mods') section = key
      else if (key === 'command') {
        if (/^[|>][-+]?$/.test(value)) section = 'command'
        else r.command = unquote(value)
      }
      if (!['defaults', 'metadata', 'mods', 'command'].includes(key)) r.top[key] = unquote(value)
      continue
    }
    if (section === 'command') r.command += line + '\n'
    else if (section === 'mods') {
      const m = line.match(/^\s+-\s+(.*)$/)
      if (m) r.mods.push(unquote(stripComment(m[1]).value))
    } else if (section === 'defaults' || section === 'metadata') {
      const m = line.match(/^ {2}([A-Za-z_][\w-]*):\s*(.*)$/)
      if (m) {
        const { value, comment } = stripComment(m[2])
        r[section][m[1]] = { value: unquote(value), comment }
      }
    }
  }
  return r
}

const STATUS_RANK = { 'no-weights': 0, 'nas-only': 0, lints: 0, serves: 1, unfit: 1, verified: 2, benchmarked: 3 }
const FLOATING_TAGS = new Set(['latest', 'nightly', 'main', 'master', 'dev', 'edge', 'stable'])
const REVISION_RUNTIMES = new Set(['vllm', 'vllm-ray', 'vllm-distributed', 'sglang'])
const GPU_MEM_BAND = [0.7, 0.82]

function containerFinding(container) {
  if (!container) return 'no container: set; the platform default is a :latest tag'
  if (container.includes('@sha256:')) return null
  const last = container.split('/').pop()
  if (!last.includes(':')) return `${container} has no tag`
  const tag = last.split(':').pop()
  return FLOATING_TAGS.has(tag) ? `${container} uses the floating tag :${tag}` : null
}

// INDEX.md evidence per recipe file: the strongest bar its rows record.
function readIndex(text) {
  const rows = new Map()
  let headline = false
  for (const line of text.split('\n')) {
    if (line.startsWith('|') && /\|\s*c=1 tok\/s\s*\|/.test(line)) headline = true
    else if (!line.startsWith('|')) headline = false
    const m = line.match(/^\|[^|]*\|\s*`([^`]+\.ya?ml)`/)
    if (!m) continue
    const upper = line.toUpperCase()
    let rank = 0
    if (headline || /BENCHMARKED|MEASURED/.test(upper)) rank = 3
    else if (/VERIFIED/.test(upper)) rank = 2
    else if (/SERVES/.test(upper)) rank = 1
    const prev = rows.get(m[1]) || { rank: -1, unfit: false }
    rows.set(m[1], { rank: Math.max(prev.rank, rank), unfit: prev.unfit || /UNFIT/.test(upper) })
  }
  return rows
}

const indexPath = path.join(dir, 'INDEX.md')
const index = fs.existsSync(indexPath) ? readIndex(fs.readFileSync(indexPath, 'utf8')) : null
const findings = []
const warn = (check, rel, detail) => findings.push({ check, rel, detail })

for (const f of ok) {
  const abs = path.join(dir, f.rel)
  const r = readRecipe(fs.readFileSync(abs, 'utf8'))
  const name = path.basename(f.rel)

  const c = containerFinding(r.top.container)
  if (c) warn('container-mutable', f.rel, c)

  if (r.top.model_revision && REVISION_RUNTIMES.has(r.top.runtime) && !/--revision\b/.test(r.command))
    warn('revision-not-passed', f.rel, `model_revision ${r.top.model_revision} never reaches the ${r.top.runtime} engine`)

  for (const mod of r.mods)
    if (!fs.existsSync(path.resolve(path.dirname(abs), mod))) warn('mod-missing', f.rel, `${mod} does not exist next to the recipe`)

  const g = r.defaults.gpu_memory_utilization
  if (g) {
    const v = Number(g.value)
    if (Number.isNaN(v)) warn('gpu-mem-band', f.rel, `gpu_memory_utilization ${g.value} is not a number`)
    else if ((v < GPU_MEM_BAND[0] || v > GPU_MEM_BAND[1]) && !g.comment)
      warn('gpu-mem-band', f.rel, `gpu_memory_utilization ${v} is outside ${GPU_MEM_BAND.join('-')} with no comment saying why`)
  }

  const status = r.metadata.status?.value
  if (index) {
    const row = index.get(name)
    if (!status) warn('status-index', f.rel, 'no metadata.status')
    else if (!(status in STATUS_RANK)) warn('status-index', f.rel, `metadata.status ${status} is not a CONTEXT.md value`)
    else if (!row) warn('status-index', f.rel, `metadata.status ${status} but INDEX.md has no row for ${name}`)
    else if (status === 'unfit' && !row.unfit) warn('status-index', f.rel, 'metadata.status unfit but INDEX.md never says UNFIT')
    else if (status !== 'unfit' && STATUS_RANK[status] > row.rank)
      warn('status-index', f.rel, `metadata.status ${status} claims more than INDEX.md records`)
  }
}

for (const w of findings) console.log(`WARN ${w.check} ${w.rel}: ${w.detail}`)
const byCheck = {}
for (const w of findings) byCheck[w.check] = (byCheck[w.check] || 0) + 1
console.log(`Rule checks: ${findings.length} finding(s)${findings.length ? ' (' + Object.entries(byCheck).map(([k, n]) => `${k} ${n}`).join(', ') + ')' : ''}`)
if (!index) console.log(`Rule checks: no INDEX.md in ${dir}, status-index skipped`)
if (findings.length && process.argv.includes('--strict')) process.exit(1)
