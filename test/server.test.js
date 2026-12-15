'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { TOOLS, handle } = require('../index.js');
const core = require('../lib/core.js');

const call = (name, args) => {
  const r = handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } });
  assert.strictEqual(r.result.isError, false, JSON.stringify(r));
  return r.result.structuredContent;
};

test('tools/list exposes six documented tools', () => {
  const r = handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  assert.strictEqual(r.result.tools.length, 6);
  assert.strictEqual(TOOLS.length, 6);
  for (const t of r.result.tools) {
    assert.ok(t.description.length > 40, t.name);
    assert.strictEqual(t.annotations.readOnlyHint, true);
  }
});

test('review_contract flags demo contract risks with disclaimer', () => {
  const r = call('review_contract', { text: core.DEMO_CONTRACT });
  assert.ok(r.riskScore >= 60, String(r.riskScore));
  assert.strictEqual(r.level, 'Critical');
  assert.ok(r.findings.some(f => f.ruleId === 'liability-unlimited'));
  assert.ok(r.findings.some(f => f.ruleId === 'auto-renewal'));
  assert.ok(/Not legal advice/.test(r.disclaimer));
  assert.ok(/clauseguard-demo/.test(r.note) && /\$499\/mo/.test(r.note));
});

test('segment_clauses + check_missing_clauses', () => {
  const s = call('segment_clauses', { text: core.DEMO_CONTRACT });
  assert.strictEqual(s.clauseCount, 10);
  const bare = call('check_missing_clauses', { text: 'Provider will do some work.' });
  assert.strictEqual(bare.missingCount, 5);
  const full = call('check_missing_clauses', { text: core.DEMO_CONTRACT_V2 });
  assert.ok(full.present.some(p => p.ruleId === 'missing-liability-cap'));
  assert.ok(/Not legal advice/.test(full.disclaimer));
});

test('compare_contract_versions shows risk drop', () => {
  const c = call('compare_contract_versions',
    { before: core.DEMO_CONTRACT, after: core.DEMO_CONTRACT_V2 });
  assert.ok(c.riskDelta < 0, JSON.stringify(c));
  assert.ok(c.added.length >= 1 && c.removed.length >= 1);
});

test('suggest_redlines filters by severity, most severe first', () => {
  const all = call('suggest_redlines', { text: core.DEMO_CONTRACT });
  assert.ok(all.redlineCount > 5);
  assert.strictEqual(all.redlines[0].severity, 'critical');
  const crit = call('suggest_redlines', { text: core.DEMO_CONTRACT, minSeverity: 'critical' });
  assert.ok(crit.redlines.every(f => f.severity === 'critical'));
  assert.ok(crit.redlineCount < all.redlineCount);
  assert.ok(crit.redlines[0].redline.length > 20);
});

test('contract_report markdown and csv', () => {
  const md = call('contract_report', { text: core.DEMO_CONTRACT, title: 'Vendor MSA' });
  assert.strictEqual(md.format, 'markdown');
  assert.ok(/# Contract Review Report — Vendor MSA/.test(md.report));
  assert.ok(/Not legal advice/.test(md.report));
  const csv = call('contract_report', { text: core.DEMO_CONTRACT, format: 'csv' });
  assert.ok(csv.report.startsWith('severity,category,title,clause,advice,redline'));
});

test('stdio protocol smoke: initialize + tools/list', async () => {
  const proc = spawn(process.execPath, [path.join(__dirname, '..', 'index.js')], { stdio: ['pipe', 'pipe', 'pipe'] });
  const lines = [];
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', d => lines.push(...d.split('\n').filter(Boolean)));
  proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }) + '\n');
  proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }) + '\n');
  await new Promise(r => setTimeout(r, 800));
  proc.kill();
  const msgs = lines.map(l => JSON.parse(l));
  assert.strictEqual(msgs[0].result.serverInfo.name, 'clauseguard-mcp');
  assert.ok(/NOT legal advice/.test(msgs[0].result.instructions));
  assert.strictEqual(msgs[1].result.tools.length, 6);
});
