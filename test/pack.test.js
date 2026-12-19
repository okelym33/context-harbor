import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createPack, redact } from '../src/pack.js';

const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url));
async function fixture(t, files) {
  const root = await mkdtemp(path.join(tmpdir(), 'context-harbor-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await writeFile(path.join(root, name), text);
  }
  return root;
}
const git = (root, ...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });

test('packs text, excludes sensitive files, dependencies, binary and invalid UTF-8', async t => {
  const root = await fixture(t, { 'src/a.js': 'hello', '.env': 'SECRET=hidden', 'node_modules/pkg/a.js': 'dependency', 'image.dat': Buffer.from([0, 1]), 'bad.txt': Buffer.from([0xff]) });
  const pack = await createPack({ root });
  assert.equal(pack.summary.included, 1);
  assert.match(pack.document, /hello/);
  assert.doesNotMatch(pack.document, /hidden|dependency/);
  assert.equal(pack.manifest.find(f => f.path === '.env').reason, 'sensitive-filename');
  assert.equal(pack.manifest.find(f => f.path === 'bad.txt').reason, 'non-utf8');
});

test('redacts provider tokens, assignments, bearer tokens and private keys', () => {
  const token = 'ghp_' + 'a'.repeat(36);
  const raw = `${token}\napi_key = "abc123"\npassword=hello\nAuthorization: Bearer abcdefghijklmnop\n-----BEGIN RSA PRIVATE KEY-----\nabc\n-----END RSA PRIVATE KEY-----`;
  const clean = redact(raw);
  assert.equal(clean.count, 5);
  assert.doesNotMatch(clean.text, /abc123|hello|abcdefghijklmnop|BEGIN RSA|ghp_/);
  assert.match(clean.text, /REDACTED/);
});

test('task ranking and a hard budget keep complete files, deterministically', async t => {
  const root = await fixture(t, { 'a.txt': 'x'.repeat(700), 'src/auth.js': 'authentication logic', 'README.md': 'project' });
  const pack = await createPack({ root, task: 'auth', maxChars: 512 });
  assert.ok(pack.document.length <= 512);
  assert.match(pack.document, /authentication logic/);
  assert.equal(pack.manifest.find(f => f.path === 'a.txt').reason, 'budget');
  assert.deepEqual(await createPack({ root, task: 'auth', maxChars: 512 }), pack);
  assert.equal(pack.budget.usedChars, pack.document.length);
});

test('root and nested globs, directory excludes, config validation', async t => {
  const root = await fixture(t, { '.contextharbor.json': JSON.stringify({ exclude: ['**/*.test.js', 'private'] }), 'a.test.js': 'test', 'src/b.test.js': 'test', 'src/main.js': 'ok', 'private/note.txt': 'hidden' });
  const pack = await createPack({ root, exclude: ['.contextharbor.json'] });
  assert.equal(pack.summary.included, 1);
  await writeFile(path.join(root, '.contextharbor.json'), '{broken');
  await assert.rejects(createPack({ root }), /Invalid/);
});

test('Git discovery honors gitignore; changed mode includes staged, unstaged, untracked', async t => {
  const root = await fixture(t, { '.gitignore': 'ignored.txt\n', 'keep.txt': 'original', 'stage.txt': 'original', 'stable.txt': 'unchanged' });
  git(root, 'init', '-q');
  git(root, 'add', '.');
  git(root, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture');
  await writeFile(path.join(root, 'keep.txt'), 'modified');
  await writeFile(path.join(root, 'stage.txt'), 'staged');
  git(root, 'add', 'stage.txt');
  await writeFile(path.join(root, 'new file.txt'), 'new');
  await writeFile(path.join(root, 'ignored.txt'), 'ignored');
  const all = await createPack({ root });
  assert.equal(all.mode, 'git');
  assert.ok(!all.manifest.some(f => f.path === 'ignored.txt'));
  const changed = await createPack({ root, changed: true });
  assert.deepEqual(changed.manifest.map(f => f.path).sort(), ['keep.txt', 'new file.txt', 'stage.txt']);
  assert.match(changed.document, /staged/);
});

test('oversized files are omitted; markdown fences do not terminate content blocks', async t => {
  const root = await fixture(t, { 'big.txt': 'x'.repeat(100), 'small.md': '```\ntext\n```' });
  const pack = await createPack({ root, maxFileBytes: 20 });
  assert.equal(pack.manifest.find(f => f.path === 'big.txt').reason, 'too-large');
  assert.match(pack.document, /````\n```/);
});

test('symlinks never include external content', async t => {
  const root = await fixture(t, { 'a.txt': 'inside' });
  const external = await fixture(t, { 'outside.txt': 'OUTSIDE_SECRET' });
  try { await symlink(path.join(external, 'outside.txt'), path.join(root, 'link.txt')); }
  catch (error) { if (error.code === 'EPERM') { t.skip('Windows symlink permission unavailable'); return; } throw error; }
  const pack = await createPack({ root });
  assert.equal(pack.manifest.find(f => f.path === 'link.txt').reason, 'symlink');
  assert.doesNotMatch(pack.document, /OUTSIDE_SECRET/);
});

test('CLI produces JSON, dry-run excludes contents, and refuses overwrite', async t => {
  const root = await fixture(t, { 'a.txt': 'UNIQUE_CONTENT' });
  const run = args => spawnSync(process.execPath, [cli, 'pack', root, ...args], { encoding: 'utf8' });
  const json = run(['--format', 'json']);
  assert.equal(json.status, 0, json.stderr);
  assert.equal(JSON.parse(json.stdout).summary.included, 1);
  const dry = run(['--dry-run']);
  assert.doesNotMatch(dry.stdout, /UNIQUE_CONTENT/);
  assert.equal(JSON.parse(dry.stdout).document, undefined);
  const out = path.join(root, 'result.md');
  assert.equal(run(['--output', out]).status, 0);
  assert.equal(run(['--output', out]).status, 1);
  assert.match(await readFile(out, 'utf8'), /UNIQUE_CONTENT/);
});

test('CLI rejects invalid flags and budgets', async t => {
  const root = await fixture(t, { 'a.txt': 'test' });
  for (const args of [['--unknown'], ['--task'], ['--max-chars', 'NaN'], ['--format', 'xml']]) {
    const result = spawnSync(process.execPath, [cli, 'pack', root, ...args], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
  }
  await assert.rejects(createPack({ root, changed: true }), /Git/);
});

test('task secrets are redacted and manifest hashes describe sanitized content', async t => {
  const root = await fixture(t, { 'a.txt': 'password="hidden"' });
  const pack = await createPack({ root, task: 'api_key="TASK_SECRET"' });
  assert.doesNotMatch(JSON.stringify(pack), /TASK_SECRET|hidden/);
  assert.equal(pack.manifest[0].sha256.length, 64);
});

test('English and Traditional Chinese help, pack framing and errors', async t => {
  const root = await fixture(t, { 'a.txt': 'content' });
  for (const lang of ['en', 'zh-TW']) {
    const help = spawnSync(process.execPath, [cli, '--help', '--lang', lang], { encoding: 'utf8' });
    assert.equal(help.status, 0);
    assert.match(help.stdout, lang === 'en' ? /Usage:/ : /用法/);
    const result = spawnSync(process.execPath, [cli, 'pack', root, '--lang', lang], { encoding: 'utf8' });
    assert.equal(result.status, 0);
    assert.match(result.stdout, lang === 'en' ? /untrusted data/ : /不受信任/);
    assert.match(result.stderr, lang === 'en' ? /files/ : /個檔案/);
  }
  const invalid = spawnSync(process.execPath, [cli, 'pack', root, '--max-chars', '0', '--lang', 'zh-TW'], { encoding: 'utf8' });
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /必須/);
});
