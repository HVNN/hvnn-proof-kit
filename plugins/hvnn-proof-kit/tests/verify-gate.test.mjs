// Chạy hook như Claude Code chạy: tiến trình riêng, JSON qua stdin, repo git thật.
// Chạy: node --test plugins/hvnn-proof-kit/tests/*.test.mjs
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { globToRegExp } from '../scripts/verify-gate.mjs'

const HOOK = fileURLToPath(new URL('../scripts/verify-gate.mjs', import.meta.url))
// Đạt khi app.cs chứa "ok"; mỗi lần chạy ghi thêm một dòng vào runs.log (đã gitignore).
const CHECK_JS = `const fs=require('fs');fs.appendFileSync('runs.log','x\\n');const s=fs.readFileSync('app.cs','utf8');if(!s.includes('ok')){console.error('LOI: '+s);process.exit(3)}`

function project(t, config) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'hvnn kit-'))) // có dấu cách
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'hvnn-data-'))
  t.after(() => [dir, data].forEach((d) => fs.rmSync(d, { recursive: true, force: true })))
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: dir })
  const write = (f, s) => {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true })
    fs.writeFileSync(path.join(dir, f), s)
  }
  write('app.cs', 'ok')
  write('check.cjs', CHECK_JS)
  write('.gitignore', 'runs.log\n')
  if (config !== null)
    write('.claude/verify.json', typeof config === 'string' ? config : JSON.stringify(config ?? { checks: [{ name: 'kiểm', command: 'node check.cjs', paths: ['**/*.cs'] }] }))
  git('init', '-q')
  git('add', '-A')
  git('commit', '-qm', 'init')
  const hook = (event, extra = {}) => {
    const env = { ...process.env, CLAUDE_PLUGIN_DATA: data, CLAUDE_PROJECT_DIR: dir }
    delete env.NODE_TEST_CONTEXT
    const r = spawnSync(process.execPath, [HOOK], {
      input: JSON.stringify({ session_id: 's1', cwd: dir, hook_event_name: event, stop_hook_active: false, background_tasks: [], ...extra }),
      env,
      encoding: 'utf8',
    })
    assert.equal(r.status, 0, r.stderr)
    return r.stdout ? JSON.parse(r.stdout) : null
  }
  const runs = () => (fs.existsSync(path.join(dir, 'runs.log')) ? fs.readFileSync(path.join(dir, 'runs.log'), 'utf8').length / 2 : 0)
  return { dir, git, write, hook, runs }
}

test('không có verify.json thì không làm gì', (t) => {
  const p = project(t, null)
  p.hook('SessionStart')
  p.write('app.cs', 'hỏng')
  assert.equal(p.hook('Stop'), null)
})

test('không đổi file thì không chạy lệnh', (t) => {
  const p = project(t)
  p.hook('SessionStart')
  assert.equal(p.hook('Stop'), null)
  assert.equal(p.runs(), 0)
})

test('file bẩn từ trước phiên không bị tính', (t) => {
  const p = project(t)
  p.write('app.cs', 'hỏng sẵn')
  p.hook('SessionStart')
  assert.equal(p.hook('Stop'), null)
  assert.equal(p.runs(), 0)
})

test('hỏng thì chặn kèm output; sửa xong thì đạt', (t) => {
  const p = project(t)
  p.hook('SessionStart')
  p.write('app.cs', 'hỏng')
  const r = p.hook('Stop')
  assert.equal(r.decision, 'block')
  assert.match(r.reason, /exit code 3/)
  assert.match(r.reason, /LOI: hỏng/)
  p.write('app.cs', 'ok lại')
  const r2 = p.hook('Stop', { stop_hook_active: true })
  assert.equal(r2.decision, undefined)
  assert.match(r2.systemMessage, /đạt/)
  assert.equal(p.hook('Stop'), null)
  assert.equal(p.runs(), 2)
})

test('không chặn lặp khi code chưa đổi từ lần hỏng trước', (t) => {
  const p = project(t)
  p.hook('SessionStart')
  p.write('app.cs', 'hỏng')
  assert.equal(p.hook('Stop').decision, 'block')
  assert.equal(p.hook('Stop', { stop_hook_active: true }), null)
  assert.equal(p.hook('Stop'), null)
})

test('chặn tối đa 3 lần rồi cảnh báo người dùng', (t) => {
  const p = project(t)
  p.hook('SessionStart')
  for (let i = 0; i < 3; i++) {
    p.write('app.cs', `hỏng ${i}`)
    assert.equal(p.hook('Stop', { stop_hook_active: i > 0 }).decision, 'block')
  }
  p.write('app.cs', 'hỏng 4')
  const r = p.hook('Stop', { stop_hook_active: true })
  assert.equal(r.decision, undefined)
  assert.match(r.systemMessage, /vẫn hỏng/)
})

test('thay đổi đã commit trong phiên vẫn được kiểm', (t) => {
  const p = project(t)
  p.hook('SessionStart')
  p.write('app.cs', 'hỏng')
  p.git('commit', '-qam', 'x')
  assert.equal(p.hook('Stop').decision, 'block')
})

test('file mới chưa add cũng được kiểm; file ngoài paths thì không', (t) => {
  const p = project(t)
  p.hook('SessionStart')
  p.write('ghi chú.md', 'x')
  assert.equal(p.hook('Stop'), null)
  assert.equal(p.runs(), 0)
  p.write('src/Mới.cs', 'x')
  p.hook('Stop')
  assert.equal(p.runs(), 1)
})

test('SessionStart lần hai (resume, compact) giữ mốc cũ', (t) => {
  const p = project(t)
  p.hook('SessionStart')
  p.write('app.cs', 'hỏng')
  p.hook('SessionStart')
  assert.equal(p.hook('Stop').decision, 'block')
})

test('chờ khi còn subagent chạy nền', (t) => {
  const p = project(t)
  p.hook('SessionStart')
  p.write('app.cs', 'hỏng')
  assert.equal(p.hook('Stop', { background_tasks: [{ type: 'subagent' }] }), null)
  assert.equal(p.hook('Stop', { background_tasks: [{ type: 'shell' }] }).decision, 'block')
})

test('lệnh treo bị cắt theo timeout', (t) => {
  const p = project(t, { checks: [{ name: 'treo', command: 'node -e "setInterval(()=>{},1000)"', timeoutSeconds: 1 }] })
  p.hook('SessionStart')
  p.write('app.cs', 'x')
  const start = Date.now()
  assert.match(p.hook('Stop').reason, /quá thời gian/)
  assert.ok(Date.now() - start < 8000)
})

test('verify.json sai thì cảnh báo, không chặn', (t) => {
  for (const bad of ['{ hỏng', '{}', '{"checks":[{}]}']) {
    const r = project(t, bad).hook('Stop')
    assert.equal(r.decision, undefined)
    assert.match(r.systemMessage, /không chạy được/)
  }
})

test('repo chưa có commit nào', (t) => {
  const p = project(t)
  fs.rmSync(path.join(p.dir, '.git'), { recursive: true, force: true })
  p.git('init', '-q')
  p.hook('SessionStart')
  p.write('app.cs', 'hỏng')
  assert.equal(p.hook('Stop').decision, 'block')
})

test('glob', () => {
  const m = (g, f) => globToRegExp(g).test(f)
  assert.ok(m('**/*.cs', 'a.cs') && m('**/*.cs', 'x/y/a.cs') && !m('**/*.cs', 'a.csx'))
  assert.ok(m('web/**/*.{ts,tsx}', 'web/a.tsx') && m('web/**/*.{ts,tsx}', 'web/b/c.ts') && !m('web/**/*.{ts,tsx}', 'api/c.ts'))
  assert.ok(m('*.json', 'a.json') && !m('*.json', 'x/a.json'))
})
