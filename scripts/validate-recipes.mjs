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
 * Usage: node scripts/validate-recipes.mjs [--dir PATH]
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
