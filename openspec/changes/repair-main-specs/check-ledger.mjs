#!/usr/bin/env node
// Checks ledger.csv: every main-spec and archived requirement must have a recorded, evidenced outcome.
// Usage: check-ledger.mjs --base <sha> [--mismatches | --batch <NN>] | --base <sha> --draft | --self-test
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ARCHIVE = 'openspec/changes/archive';
const LEGACY_ARCHIVE = 'openspec/archive';
const SPECS = 'openspec/specs';
const COLUMNS = ['capability', 'requirement', 'source', 'outcome', 'target', 'scenarios_before', 'scenarios_after', 'evidence'];
const PRESENT = new Set(['kept', 'reworded', 'split', 'merged', 'restored']);
const ABSENT = new Set(['replaced', 'removed', 'not-current']);
const OUTCOMES = new Set([...PRESENT, ...ABSENT, 'mismatch']);

const git = (root, ...args) =>
  execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'pipe'] });

const PREFIX = /^(?:(?:ADDED|MODIFIED|REMOVED|RENAMED)\b[\s:—–-]*)+/;
export const cleanName = (name) => name.replace(PREFIX, '').replace(/\s+/g, ' ').trim();
export const nameKey = (name) => cleanName(name).replace(/[`*"“”]/g, '').toLowerCase();

const sectionKind = (title) => title.match(/^(ADDED|MODIFIED|REMOVED|RENAMED)\b/)?.[1] ?? 'CURRENT';

export function parseSpec(text) {
  const requirements = [];
  let kind = 'CURRENT';
  let current = null;
  let fenced = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const heading = fenced ? null : line.match(/^(#{2,4})\s+(.*)$/);
    if (heading) {
      const [, hashes, title] = heading;
      const requirement = hashes.length < 4 && title.match(/^Requirement(?:\s+[A-Z]+\d+)?\s*:\s*(.+)$/);
      const scenario = hashes.length === 4 && title.match(/^Scenario\b[^:]*:\s*(.+)$/);
      if (requirement) {
        current = { name: cleanName(requirement[1]), kind, scenarios: [], body: [] };
        const prefix = requirement[1].match(/^(ADDED|MODIFIED|REMOVED|RENAMED)\b/);
        if (prefix && kind === 'CURRENT') current.kind = prefix[1];
        requirements.push(current);
        continue;
      }
      if (scenario && current) current.scenarios.push(scenario[1].trim());
      else if (hashes.length === 2) {
        kind = sectionKind(title);
        current = null;
      } else if (hashes.length === 3) current = null;
    }
    current?.body.push(line);
  }
  return requirements.map((r) => ({ ...r, body: r.body.join('\n').trim() }));
}

export function parseRenames(text) {
  const names = [...text.matchAll(/^\s*(?:-\s*|###\s*(?:Requirement:\s*)?)?(FROM|TO):\s*`?(?:###\s*Requirement:\s*)?(.+?)`?\s*$/gm)];
  const pairs = [];
  for (let i = 0; i + 1 < names.length; i += 1) {
    if (names[i][1] === 'FROM' && names[i + 1][1] === 'TO') pairs.push([cleanName(names[i][2]), cleanName(names[i + 1][2])]);
  }
  return pairs;
}

export function archiveOrder(root, base) {
  const log = git(root, 'log', '--first-parent', '-m', '--reverse', '--no-renames', '--diff-filter=A', '--name-only', '--format=%x00%H', base, '--', ARCHIVE, LEGACY_ARCHIVE);
  const seen = new Set();
  for (const block of log.split('\0').slice(1)) {
    const names = block.split('\n').slice(1).map((p) => p.match(/^openspec\/(?:changes\/)?archive\/([^/]+)\/./)?.[1]).filter(Boolean);
    for (const name of [...new Set(names)].sort()) seen.add(name);
  }
  return [...seen];
}

function blobs(root, base, dir) {
  const files = git(root, 'ls-tree', '-r', '--name-only', base, '--', dir).split('\n').filter((p) => p.endsWith('.md'));
  if (!files.length) return new Map();
  const out = execFileSync('git', ['-C', root, 'cat-file', '--batch'], { input: files.map((f) => `${base}:${f}`).join('\n') + '\n', maxBuffer: 1 << 29 });
  const result = new Map();
  let at = 0;
  for (const file of files) {
    const end = out.indexOf(10, at);
    const size = Number(out.subarray(at, end).toString().split(' ')[2]);
    result.set(file, out.subarray(end + 1, end + 1 + size).toString());
    at = end + 1 + size + 1;
  }
  return result;
}

const capabilityOf = (path) => (basename(path) === 'spec.md' ? basename(dirname(path)) : basename(path, '.md'));

// Latest archived state of each requirement: capability -> key -> { name, state, change, scenarios, body }
export function replay(root, base) {
  const files = [...blobs(root, base, LEGACY_ARCHIVE), ...blobs(root, base, ARCHIVE)];
  const byChange = new Map();
  for (const [path, text] of files) {
    const match = path.match(/^openspec\/(?:changes\/)?archive\/([^/]+)\/specs\/(.+)$/);
    if (!match) continue;
    if (!byChange.has(match[1])) byChange.set(match[1], []);
    byChange.get(match[1]).push([capabilityOf(path), text]);
  }
  const state = new Map();
  for (const change of archiveOrder(root, base)) {
    for (const [capability, text] of byChange.get(change) ?? []) {
      if (!state.has(capability)) state.set(capability, new Map());
      const reqs = state.get(capability);
      const parsed = parseSpec(text);
      const set = (r, s) => reqs.set(nameKey(r.name), { ...r, state: s, change });
      for (const [from, to] of parseRenames(text)) {
        const old = reqs.get(nameKey(from));
        reqs.set(nameKey(from), { name: from, scenarios: [], body: '', ...old, state: 'replaced', change });
        reqs.set(nameKey(to), { scenarios: [], body: '', ...old, name: to, state: 'current', change });
      }
      parsed.filter((r) => r.kind === 'REMOVED').forEach((r) => set(r, 'removed'));
      parsed.filter((r) => r.kind === 'ADDED' || r.kind === 'MODIFIED' || r.kind === 'CURRENT').forEach((r) => set(r, 'current'));
    }
  }
  return state;
}

export function baseSpecs(root, base) {
  const specs = new Map();
  for (const [path, text] of blobs(root, base, SPECS)) specs.set(capabilityOf(path), [...(specs.get(capabilityOf(path)) ?? []), ...parseSpec(text)]);
  return specs;
}

export function treeSpecs(root) {
  const dir = join(root, SPECS);
  const specs = new Map();
  for (const name of existsSync(dir) ? readdirSync(dir) : []) {
    const file = join(dir, name, 'spec.md');
    if (existsSync(file)) specs.set(name, parseSpec(readFileSync(file, 'utf8')));
  }
  return specs;
}

// Spec files outside openspec/specs/<capability>/spec.md, which the validator skips.
export function misplaced(root) {
  const dir = join(root, SPECS);
  const files = existsSync(dir) ? readdirSync(dir, { recursive: true }).map((f) => f.replaceAll('\\', '/')) : [];
  return files.filter((f) => f.endsWith('.md') && !/^[^/]+\/spec\.md$/.test(f)).sort();
}

// Keeps only the errors a batch owner can fix: its own rows and its own capabilities.
export function batchErrors(errors, rows) {
  const own = new Set(rows.map((r) => r.capability));
  return errors.filter((e) => !e.startsWith('no row: ') && !e.startsWith('misplaced') && (!e.startsWith('no row targets: ') || own.has(e.slice(16).split(' / ')[0])));
}

export function parseCsv(text) {
  const rows = [[]];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i += 1; } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') {
      rows.at(-1).push(field);
      field = '';
      if (c === '\n') rows.push([]);
    } else if (c !== '\r') field += c;
  }
  if (field || rows.at(-1).length) rows.at(-1).push(field);
  const [header, ...body] = rows.filter((r) => r.length > 1);
  return (body ?? []).map((r) => Object.fromEntries((header ?? []).map((h, i) => [h, r[i] ?? ''])));
}

const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
export const toCsv = (rows) => [COLUMNS, ...rows.map((r) => COLUMNS.map((c) => r[c] ?? ''))].map((r) => r.map(cell).join(',')).join('\n') + '\n';

// Requirements that need a row: each occurrence in a main spec, and each archived one missing from main.
export function expectedRows(root, base) {
  const main = baseSpecs(root, base);
  const rows = [];
  for (const [capability, reqs] of main) {
    for (const r of reqs) rows.push({ capability, source: 'main', req: r });
  }
  for (const [capability, reqs] of replay(root, base)) {
    const present = new Set((main.get(capability) ?? []).map((r) => nameKey(r.name)));
    for (const [key, r] of reqs) if (!present.has(key)) rows.push({ capability, source: r.change, req: r });
  }
  return rows;
}

const parseTargets = (target, capability) =>
  target.split(' | ').filter(Boolean).map((t) => {
    const hash = t.indexOf('#');
    return hash < 0 ? { capability, name: t } : { capability: t.slice(0, hash), name: t.slice(hash + 1) };
  });

const rowKey = (capability, name, source) => `${capability}\u0000${nameKey(name)}\u0000${source}`;

function evidenceExists(root, evidence) {
  const paths = evidence.split(/[;\s]+/).map((p) => p.replace(/[(),`]/g, '').replace(/:\d+(-\d+)?$/, '')).filter(Boolean);
  return paths.some((p) => existsSync(join(root, p)) || existsSync(join(root, ARCHIVE, p)) || existsSync(join(root, LEGACY_ARCHIVE, p)));
}

export function check(root, base, rows, exempt = new Set(['main-spec-validation'])) {
  const errors = misplaced(root).map((f) => `misplaced spec file: ${f}`);
  const tree = treeSpecs(root);
  const find = (capability, name) => tree.get(capability)?.find((r) => nameKey(r.name) === nameKey(name));

  const pool = new Map();
  for (const row of rows) {
    const key = rowKey(row.capability, row.requirement, row.source);
    pool.set(key, [...(pool.get(key) ?? []), Number(row.scenarios_before)]);
  }
  for (const { capability, source, req } of expectedRows(root, base)) {
    const key = rowKey(capability, req.name, source);
    const counts = pool.get(key) ?? [];
    if (!counts.length) { errors.push(`no row: ${capability} / ${req.name} (${source})`); continue; }
    const at = counts.indexOf(req.scenarios.length);
    if (at < 0) errors.push(`scenarios_before is ${counts[0]}, base has ${req.scenarios.length}: ${capability} / ${req.name} (${source})`);
    counts.splice(Math.max(at, 0), 1);
  }

  const targeted = new Set();
  const targetKey = (t) => `${t.capability}\u0000${nameKey(t.name)}`;
  for (const row of rows) if (PRESENT.has(row.outcome) || row.outcome === 'mismatch') parseTargets(row.target, row.capability).forEach((t) => targeted.add(targetKey(t)));

  for (const row of rows) {
    const label = `${row.capability} / ${row.requirement} (${row.source}, ${row.outcome || 'no outcome'})`;
    if (!OUTCOMES.has(row.outcome)) { errors.push(`invalid outcome: ${label}`); continue; }
    if (row.outcome !== 'kept' && !evidenceExists(root, row.evidence)) errors.push(`no evidence: ${label}`);
    if (ABSENT.has(row.outcome)) {
      const here = { capability: row.capability, name: row.requirement };
      if (find(here.capability, here.name) && !targeted.has(targetKey(here))) errors.push(`still present: ${label}`);
      continue;
    }
    const targets = parseTargets(row.target, row.capability);
    if (!targets.length && row.outcome !== 'mismatch') errors.push(`no target: ${label}`);
    let after = 0;
    for (const t of targets) {
      const found = find(t.capability, t.name);
      if (!found) errors.push(`missing target ${t.capability}#${t.name}: ${label}`);
      else after += found.scenarios.length;
    }
    if (targets.length && Number(row.scenarios_after) !== after) errors.push(`scenarios_after is ${row.scenarios_after}, spec has ${after}: ${label}`);
    if (targets.length && after < Number(row.scenarios_before) && (row.outcome === 'kept' || !/scenarios:/.test(row.evidence))) {
      errors.push(`unexplained scenario loss ${row.scenarios_before} -> ${after}: ${label}`);
    }
  }
  for (const [capability, reqs] of tree) {
    if (exempt.has(capability)) continue;
    for (const r of reqs) if (!targeted.has(targetKey({ capability, name: r.name }))) errors.push(`no row targets: ${capability} / ${r.name}`);
  }
  return errors;
}

// First-pass rows. Outcomes the archive settles are filled in; the rest are left blank for review.
export function draft(root, base) {
  const state = replay(root, base);
  const expected = expectedRows(root, base);
  const lastCurrent = new Map();
  for (const e of expected) if (e.source === 'main' && e.req.kind !== 'REMOVED') lastCurrent.set(rowKey(e.capability, e.req.name, 'main'), e);
  return expected.map((e) => {
    const { capability, source, req } = e;
    const latest = state.get(capability)?.get(nameKey(req.name));
    const row = { capability, requirement: req.name, source, outcome: '', target: '', scenarios_before: req.scenarios.length, scenarios_after: '', evidence: latest?.change ?? '' };
    if (source === 'main' ? req.kind === 'REMOVED' && latest?.state !== 'current' : latest?.state !== 'current') row.outcome = latest?.state === 'replaced' ? 'replaced' : 'removed';
    else if (source === 'main' && lastCurrent.get(rowKey(capability, req.name, 'main')) !== e) row.outcome = 'replaced';
    return row;
  });
}

function selfTest() {
  let failed = 0;
  const run = (name, body) => {
    const root = mkdtempSync(join(tmpdir(), 'ledger-'));
    try {
      git(root, 'init', '-q', '-b', 'main');
      const write = (path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
      let clock = 1700000000;
      const commit = () => {
        clock += 60;
        git(root, 'add', '-A');
        execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'c'], { env: { ...process.env, GIT_AUTHOR_DATE: `${clock} +0000`, GIT_COMMITTER_DATE: `${clock} +0000` } });
        return git(root, 'rev-parse', 'HEAD').trim();
      };
      const problem = body({ root, write, commit });
      if (problem) throw new Error(problem);
      console.log(`ok   ${name}`);
    } catch (error) {
      failed += 1;
      console.log(`FAIL ${name}: ${error.message}`);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  };
  const req = (name, scenarios = ['S1']) => `### Requirement: ${name}\n\nIt SHALL work.\n\n${scenarios.map((s) => `#### Scenario: ${s}\n\n- **When** x\n- **Then** y\n`).join('\n')}\n`;
  const spec = (...reqs) => `# cap\n\n## Purpose\n\nP.\n\n## Requirements\n\n${reqs.join('')}`;
  const delta = (kind, ...reqs) => `## ${kind} Requirements\n\n${reqs.join('')}`;
  const main = 'openspec/specs/cap/spec.md';
  const arch = (name) => `${ARCHIVE}/${name}/specs/cap/spec.md`;
  const row = (over) => ({ capability: 'cap', requirement: 'A', source: 'main', outcome: 'kept', target: 'A', scenarios_before: 1, scenarios_after: 1, evidence: 'src.ts', ...over });
  const expect = (errors, pattern) => (errors.some((e) => pattern.test(e)) ? null : `expected ${pattern}, got ${JSON.stringify(errors)}`);
  const clean = (errors) => (errors.length ? `expected no errors, got ${JSON.stringify(errors)}` : null);

  run('T1 a main or archived requirement with no row fails', ({ root, write, commit }) => {
    write('src.ts', ''); write(main, spec(req('A'))); write(arch('2026-01-01-x'), delta('ADDED', req('Lost')));
    const base = commit();
    return expect(check(root, base, []), /no row: cap \/ A \(main\)/) ?? expect(check(root, base, [row()]), /no row: cap \/ Lost \(2026-01-01-x\)/)
      ?? clean(check(root, base, [row(), row({ requirement: 'Lost', source: '2026-01-01-x', outcome: 'not-current', target: '' })]));
  });
  run('T2 a kept requirement that lost a scenario fails', ({ root, write, commit }) => {
    write('src.ts', ''); write(main, spec(req('A', ['S1', 'S2'])));
    const base = commit();
    write(main, spec(req('A')));
    return expect(check(root, base, [row({ scenarios_before: 2 })]), /unexplained scenario loss 2 -> 1/);
  });
  run('T3 changes are ordered by archive commit, not folder date', ({ root, write, commit }) => {
    write(main, spec(req('A')));
    write(arch('2026-05-01-first'), delta('ADDED', req('A', ['old']))); commit();
    write(arch('undated'), delta('MODIFIED', req('A', ['middle']))); commit();
    write(arch('2026-01-01-last'), delta('MODIFIED', req('A', ['new'])));
    const base = commit();
    const order = archiveOrder(root, base).join();
    const latest = replay(root, base).get('cap').get('a');
    if (order !== '2026-05-01-first,undated,2026-01-01-last') return `order ${order}`;
    return latest.scenarios[0] === 'new' ? null : `latest ${latest.scenarios}`;
  });
  run('T4 a replaced requirement still in its spec fails', ({ root, write, commit }) => {
    write('src.ts', ''); write(main, spec(req('A')));
    return expect(check(root, commit(), [row({ outcome: 'replaced', target: '' })]), /still present/);
  });
  run('T5 a removed requirement still in its spec fails unless added again', ({ root, write, commit }) => {
    write('src.ts', ''); write(main, spec(req('A')));
    const base = commit();
    for (const outcome of ['removed', 'not-current']) {
      const problem = expect(check(root, base, [row({ outcome, target: '' })]), /still present/);
      if (problem) return problem;
    }
    return clean(check(root, base, [row(), row({ outcome: 'removed', target: '' })]));
  });
  run('T6 a missing target or missing evidence fails', ({ root, write, commit }) => {
    write('src.ts', ''); write(main, spec(req('A')));
    const base = commit();
    for (const outcome of ['split', 'merged', 'restored']) {
      const problem = expect(check(root, base, [row({ outcome, target: 'Nope' })]), /missing target cap#Nope/);
      if (problem) return problem;
    }
    for (const outcome of [...OUTCOMES].filter((o) => o !== 'kept')) {
      const problem = expect(check(root, base, [row({ outcome, evidence: 'gone.ts' })]), /no evidence/);
      if (problem) return problem;
    }
    return clean(check(root, base, [row({ evidence: '' })]));
  });
  run('T19 a misplaced spec file needs rows and must be moved', ({ root, write, commit }) => {
    write('openspec/specs/cap.md', spec(req('A')));
    const base = commit();
    const before = expect(check(root, base, []), /no row: cap \/ A \(main\)/) ?? expect(check(root, base, [row()]), /misplaced spec file: cap\.md/);
    if (before) return before;
    rmSync(join(root, 'openspec/specs/cap.md'));
    write(main, spec(req('A')));
    return clean(check(root, base, [row()]));
  });
  run('T21 a requirement in the legacy archive needs a row', ({ root, write, commit }) => {
    write('src.ts', ''); write(main, spec(req('A'))); write('openspec/archive/x/specs/cap/spec.md', delta('ADDED', req('Lost')));
    return expect(check(root, commit(), [row({})]), /no row: cap \/ Lost \(x\)/);
  });
  run('T22 a row that understates its original scenarios fails', ({ root, write, commit }) => {
    write('src.ts', ''); write(main, spec(req('A', ['S1', 'S2']))); const base = commit(); write(main, spec(req('A')));
    return expect(check(root, base, [row({})]), /scenarios_before is 1, base has 2: cap \/ A/);
  });
  run('T20 a batch reports its own problems and no others', ({ root, write, commit }) => {
    write(main, spec(req('A'), req('B'))); write('openspec/specs/other/spec.md', spec(req('C')));
    const errors = batchErrors(check(root, commit(), [row()]), [row()]);
    return errors.join() === 'no row targets: cap / B' ? null : JSON.stringify(errors);
  });
  return failed;
}

const args = process.argv.slice(2);
const option = (name) => args[args.indexOf(name) + 1];
const here = dirname(fileURLToPath(import.meta.url));
if (args.includes('--self-test')) process.exitCode = selfTest() ? 1 : 0;
else if (args.includes('--base')) {
  const root = git(here, 'rev-parse', '--show-toplevel').trim();
  const batch = args.includes('--batch') ? option('--batch') : null;
  const ledger = batch ? join(here, 'batches', `${batch}.csv`) : join(here, 'ledger.csv');
  if (args.includes('--draft')) writeFileSync(ledger, toCsv(draft(root, option('--base'))));
  else {
    const rows = existsSync(ledger) ? parseCsv(readFileSync(ledger, 'utf8')) : [];
    if (args.includes('--mismatches')) rows.filter((r) => r.outcome === 'mismatch').forEach((r) => console.log(`${r.capability} / ${r.requirement}: ${r.evidence}`));
    const all = check(root, option('--base'), rows);
    const errors = batch ? batchErrors(all, rows) : all;
    errors.forEach((e) => console.log(e));
    console.log(`${rows.length} rows, ${errors.length} errors`);
    process.exitCode = errors.length ? 1 : 0;
  }
}
