#!/usr/bin/env node
// Hook SessionStart và Stop: chạy lệnh kiểm khai trong <gốc repo>/.claude/verify.json.
//
// SessionStart ghi lại trạng thái file lúc mở phiên. Stop chỉ chạy lệnh kiểm khi có
// file đổi so với lần ghi gần nhất, nên câu hỏi thường không phải chờ build.
// Lỗi của chính hook không bao giờ chặn Claude; nó chỉ hiện cảnh báo cho người dùng.
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const MAX_BLOCKS = 3 // số lần bắt Claude sửa tiếp trong một lượt
const TOTAL_BUDGET_MS = 840_000 // nhỏ hơn timeout 900 giây trong hooks.json
const DEFAULT_TIMEOUT_S = 300
const TAIL_CHARS = 4000
const HASH_LIMIT_BYTES = 5_000_000
const STATE_MAX_AGE_MS = 14 * 24 * 3600 * 1000

function git(cwd, args) {
  const r = spawnSync('git', ['-c', 'core.quotepath=off', ...args], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
  })
  return r.status === 0 ? r.stdout : null
}

export function globToRegExp(glob) {
  let out = ''
  let inBraces = false
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === '*' && glob[i + 1] === '*') {
      i++
      if (glob[i + 1] === '/') {
        i++
        out += '(?:.*/)?'
      } else out += '.*'
    } else if (c === '*') out += '[^/]*'
    else if (c === '?') out += '[^/]'
    else if (c === '{') {
      inBraces = true
      out += '(?:'
    } else if (c === '}' && inBraces) {
      inBraces = false
      out += ')'
    } else if (c === ',' && inBraces) out += '|'
    else out += c.replace(/[\\^$.|+()[\]{}]/g, '\\$&')
  }
  return new RegExp(`^${out}$`)
}

function hashFile(file) {
  try {
    const st = fs.lstatSync(file)
    if (!st.isFile()) return 'other'
    if (st.size > HASH_LIMIT_BYTES) return `${st.size}:${st.mtimeMs}`
    return createHash('sha1').update(fs.readFileSync(file)).digest('hex')
  } catch {
    return 'deleted'
  }
}

// Mọi file khác với commit `base`, kèm hash nội dung hiện tại.
function changedSince(root, base) {
  const files = new Set()
  const diff = base ? git(root, ['diff', '--name-only', '--no-renames', '-z', base]) : git(root, ['ls-files', '-z'])
  if (diff === null) return null
  const untracked = git(root, ['ls-files', '--others', '--exclude-standard', '-z']) ?? ''
  for (const f of (diff + untracked).split('\0')) if (f) files.add(f)
  return Object.fromEntries([...files].sort().map((f) => [f, hashFile(path.join(root, f))]))
}

function snapshot(root) {
  const head = git(root, ['rev-parse', '--verify', '-q', 'HEAD'])?.trim() || null
  return { head, files: changedSince(root, head) ?? {} }
}

function filesChanged(root, baseline) {
  // Commit gốc có thể đã mất (rebase rồi gc); khi đó so với HEAD hiện tại.
  const now = changedSince(root, baseline.head) ?? snapshot(root).files
  const names = new Set([...Object.keys(now), ...Object.keys(baseline.files)])
  // File bẩn từ trước mà nay trùng với commit gốc thì không còn trong `now`: vẫn là thay đổi.
  return [...names].filter((f) => now[f] !== baseline.files[f]).sort()
}

const digest = (value) => createHash('sha1').update(JSON.stringify(value)).digest('hex')

function statePath(sessionId, root) {
  const base = process.env.CLAUDE_PLUGIN_DATA || path.join(os.tmpdir(), 'hvnn-proof-kit')
  const dir = path.join(base, 'verify-state')
  fs.mkdirSync(dir, { recursive: true })
  return path.join(dir, `${digest([sessionId, root])}.json`)
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  } catch (e) {
    if (e.code === 'ENOENT') return null
    throw e
  }
}

function pruneOldState(file) {
  const dir = path.dirname(file)
  for (const name of fs.readdirSync(dir)) {
    const f = path.join(dir, name)
    try {
      if (Date.now() - fs.statSync(f).mtimeMs > STATE_MAX_AGE_MS) fs.rmSync(f)
    } catch {}
  }
}

function parseConfig(raw) {
  if (!raw || !Array.isArray(raw.checks)) throw new Error('thiếu mảng "checks"')
  return raw.checks.map((c, i) => {
    if (typeof c?.command !== 'string' || !c.command.trim()) throw new Error(`checks[${i}] thiếu "command"`)
    if (c.paths !== undefined && !(Array.isArray(c.paths) && c.paths.every((p) => typeof p === 'string')))
      throw new Error(`checks[${i}].paths phải là mảng chuỗi`)
    if (c.timeoutSeconds !== undefined && !(c.timeoutSeconds > 0))
      throw new Error(`checks[${i}].timeoutSeconds phải là số dương`)
    return {
      name: c.name || c.command,
      command: c.command,
      cwd: c.cwd || '.',
      paths: c.paths?.map(globToRegExp),
      timeoutMs: (c.timeoutSeconds || DEFAULT_TIMEOUT_S) * 1000,
    }
  })
}

function killTree(child) {
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true })
  else
    try {
      process.kill(-child.pid, 'SIGKILL')
    } catch {}
}

function run(check, root, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(check.command, {
      cwd: path.resolve(root, check.cwd),
      shell: true,
      detached: process.platform !== 'win32',
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      // CI=1 để Vitest, ng test và công cụ tương tự chạy một lần rồi thoát.
      env: { ...process.env, CI: process.env.CI || '1' },
    })
    let output = ''
    let timedOut = false
    const collect = (d) => {
      output = (output + d).slice(-TAIL_CHARS * 2)
    }
    child.stdout.setEncoding('utf8').on('data', collect)
    child.stderr.setEncoding('utf8').on('data', collect)
    const finish = (code) => {
      clearTimeout(timer)
      resolve({ code, timedOut, output: output.trim().slice(-TAIL_CHARS) })
    }
    const timer = setTimeout(() => {
      timedOut = true
      killTree(child)
      finish(null)
    }, timeoutMs)
    child.on('error', (e) => {
      collect(String(e))
      finish(null)
    })
    // 'exit' chứ không phải 'close': tiến trình nền (vd. MSBuild node reuse) có thể giữ pipe mở.
    child.on('exit', (code) => setTimeout(() => finish(code), 100))
  })
}

async function onStop(input, root, checks, file) {
  // Còn agent chạy nền thì lượt này chưa phải là kết thúc; kiểm khi chúng xong.
  const busy = (input.background_tasks || []).some((t) => ['subagent', 'workflow', 'teammate'].includes(t.type))
  if (busy) return null

  const state = readJson(file) || { baseline: { head: snapshot(root).head, files: {} } }
  if (!input.stop_hook_active) state.blocks = 0

  const changed = filesChanged(root, state.baseline)
  const due = checks.filter((c) => !c.paths || changed.some((f) => c.paths.some((re) => re.test(f))))
  if (!changed.length || !due.length) return null

  const current = snapshot(root)
  const fingerprint = digest([current, due.map((c) => [c.command, c.cwd])])
  // Code chưa đổi từ lần báo hỏng trước: Claude đã biết và chọn dừng, không lặp lại.
  if (state.failed === fingerprint) return null

  const deadline = Date.now() + TOTAL_BUDGET_MS
  for (const check of due) {
    const result = await run(check, root, Math.max(1, Math.min(check.timeoutMs, deadline - Date.now())))
    if (result.code === 0) continue

    state.failed = fingerprint
    state.blocks = (state.blocks || 0) + 1
    fs.writeFileSync(file, JSON.stringify(state))
    const how = result.timedOut ? 'quá thời gian cho phép' : `exit code ${result.code}`
    if (state.blocks > MAX_BLOCKS)
      return { systemMessage: `hvnn-proof-kit: "${check.name}" vẫn hỏng (${how}) sau ${MAX_BLOCKS} lần sửa. Code hiện chưa đạt lệnh kiểm.` }
    return {
      decision: 'block',
      reason:
        `Lệnh kiểm "${check.name}" không đạt (${how}).\n` +
        `Lệnh: ${check.command}\nThư mục: ${check.cwd}\n\nOutput cuối:\n${result.output || '(không có output)'}\n\n` +
        'Hãy sửa nguyên nhân gốc. Nếu lỗi có từ trước, nằm ngoài yêu cầu hoặc do môi trường, đừng sửa lan: ' +
        'nói rõ với người dùng là lệnh kiểm chưa đạt và vì sao, rồi dừng.',
    }
  }

  // Lấy trạng thái sau khi kiểm, vì build hoặc formatter có thể đã sinh file.
  fs.writeFileSync(file, JSON.stringify({ baseline: snapshot(root), blocks: 0 }))
  return { systemMessage: `hvnn-proof-kit: đạt ${due.map((c) => `"${c.name}"`).join(', ')}.` }
}

async function main() {
  const input = JSON.parse(fs.readFileSync(0, 'utf8'))
  const cwd = process.env.CLAUDE_PROJECT_DIR || input.cwd
  const root = git(cwd, ['rev-parse', '--show-toplevel'])?.trim()
  if (!root) return null

  const raw = readJson(path.join(root, '.claude', 'verify.json'))
  if (!raw) return null
  const checks = parseConfig(raw)

  const file = statePath(input.session_id, root)
  if (input.hook_event_name === 'SessionStart') {
    pruneOldState(file)
    // Resume và compact cũng kích hoạt SessionStart: giữ mốc cũ để không bỏ sót thay đổi.
    if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify({ baseline: snapshot(root), blocks: 0 }))
    return null
  }
  if (input.hook_event_name === 'Stop') return onStop(input, root, checks, file)
  return null
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  let result
  try {
    result = await main()
  } catch (e) {
    result = { systemMessage: `hvnn-proof-kit: không chạy được lệnh kiểm (.claude/verify.json): ${e.message}` }
  }
  if (result) process.stdout.write(JSON.stringify(result), () => process.exit(0))
  else process.exit(0)
}
