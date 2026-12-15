#!/usr/bin/env node
'use strict';
/**
 * ClauseGuard MCP server (free, MIT).
 * Contract clause risk-flagging tools for AI assistants: review a contract,
 * segment clauses, detect missing clauses, compare two versions, suggest
 * redlines, and export a report.
 * Honest limits: deterministic rule-based flagging only. This is NOT legal
 * advice and not a substitute for qualified counsel. Unusual drafting,
 * defined terms, schedules and jurisdiction-specific enforceability need
 * human review. Portfolio dashboard, custom playbooks, version comparison
 * UI and multi-tenant hosting live in the ClauseGuard rental:
 * https://clauseguard-demo.pages.dev (from $499/mo, 14-day paid pilot).
 * Zero dependencies; stdio JSON-RPC transport. Logs go to stderr only.
 */
const core = require('./lib/core.js');

const FUNNEL = 'Need a portfolio dashboard, custom playbooks, report export and multi-tenant hosting for a whole team? ClauseGuard rental: https://clauseguard-demo.pages.dev (from $499/mo, 14-day paid pilot credited to month one).';
const DISCLAIMER = 'Rule-based flagging only. Not legal advice. Have a qualified lawyer review before signing.';
const RANK = { critical: 0, high: 1, medium: 2, low: 3 };
const bySeverity = (a, b) => (RANK[a.severity] - RANK[b.severity]) || (b.score - a.score);
const textProp = { type: 'string', description: 'Full plain text of the contract.' };

const TOOLS = [
  {
    name: 'review_contract',
    description: 'Review contract plain text with deterministic rules: 0-100 risk score and level, clause/word counts, severity and category breakdown, and every finding (liability, indemnity, termination, auto-renewal, IP, confidentiality, payment, jurisdiction, non-compete, warranty, data, assignment, plus missing clauses) with advice and a suggested redline. Rule-based flagging only, NOT legal advice.',
    inputSchema: { type: 'object', properties: { text: textProp }, required: ['text'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: ({ text }) => {
      const r = core.reviewContract(text || '');
      return { riskScore: r.riskScore, level: r.level, clauseCount: r.clauses.length,
        wordCount: r.wordCount, findingCount: r.findings.length,
        bySeverity: r.bySeverity, byCategory: r.byCategory,
        findings: [...r.findings].sort(bySeverity), disclaimer: DISCLAIMER, note: FUNNEL };
    },
  },
  {
    name: 'segment_clauses',
    description: 'Split contract plain text into numbered clauses (blank-line blocks and numbered headings), returning each clause index, heading, word count and text. Useful before quoting or discussing a specific clause. No interpretation is performed.',
    inputSchema: { type: 'object', properties: { text: textProp }, required: ['text'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: ({ text }) => { const clauses = core.segmentClauses(text || '');
      return { clauseCount: clauses.length, clauses }; },
  },
  {
    name: 'check_missing_clauses',
    description: 'Check whether key protections are present at all: liability cap, termination, confidentiality, governing law, and payment terms. Returns the missing ones as findings with advice and a suggested clause, plus the list of checks that passed. Rule-based presence check only, NOT legal advice.',
    inputSchema: { type: 'object', properties: { text: textProp }, required: ['text'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: ({ text }) => {
      const t = String(text || '');
      const missing = [], present = [];
      for (const m of core.MISSING) {
        if (m.check.test(t)) present.push({ ruleId: m.id, category: m.category });
        else missing.push({ ruleId: m.id, category: m.category, severity: m.severity,
          score: m.score, title: m.title, advice: m.advice, redline: m.redline });
      }
      return { missingCount: missing.length, missing: missing.sort(bySeverity), present,
        disclaimer: DISCLAIMER };
    },
  },
  {
    name: 'compare_contract_versions',
    description: 'Compare two contract versions (before vs after plain text): added and removed clauses, unchanged clause count, and the risk-score and finding-count delta, so you can see whether a counterparty revision made the contract safer or riskier. Rule-based flagging only, NOT legal advice.',
    inputSchema: { type: 'object', properties: {
      before: { type: 'string', description: 'Earlier contract version, plain text.' },
      after: { type: 'string', description: 'Later contract version, plain text.' },
    }, required: ['before', 'after'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: ({ before, after }) => ({ ...core.compareVersions(before || '', after || ''),
      disclaimer: DISCLAIMER, note: FUNNEL }),
  },
  {
    name: 'suggest_redlines',
    description: 'Return negotiation starting points for a contract: findings sorted most severe first, each with the flagged excerpt, plain-English advice and a suggested redline clause. Optionally filter by minimum severity (critical, high, medium, low). Redlines are templates, not approved legal drafting and NOT legal advice.',
    inputSchema: { type: 'object', properties: {
      text: textProp,
      minSeverity: { type: 'string', enum: ['critical', 'high', 'medium', 'low'],
        description: 'Only return findings at or above this severity. Default: low (all).' },
    }, required: ['text'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: ({ text, minSeverity }) => {
      const cap = RANK[minSeverity] ?? 3;
      const r = core.reviewContract(text || '');
      const redlines = r.findings.filter(f => RANK[f.severity] <= cap).sort(bySeverity)
        .map(f => ({ severity: f.severity, category: f.category, title: f.title,
          clauseIndex: f.clauseIndex, excerpt: f.excerpt, advice: f.advice, redline: f.redline }));
      return { riskScore: r.riskScore, level: r.level, redlineCount: redlines.length,
        redlines, disclaimer: DISCLAIMER };
    },
  },
  {
    name: 'contract_report',
    description: 'Generate a shareable contract-review report as Markdown (default) or CSV: risk score, clause/word counts, and every finding with advice and suggested redline. The report carries the not-legal-advice disclaimer. Rule-based flagging only.',
    inputSchema: { type: 'object', properties: {
      text: textProp,
      title: { type: 'string', description: 'Report title, e.g. the contract name.' },
      format: { type: 'string', enum: ['markdown', 'csv'], description: 'Output format. Default markdown.' },
    }, required: ['text'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: ({ text, title, format }) => {
      const r = core.reviewContract(text || '');
      const fmt = format === 'csv' ? 'csv' : 'markdown';
      return { format: fmt, riskScore: r.riskScore, level: r.level,
        findingCount: r.findings.length,
        report: fmt === 'csv' ? core.exportCsv(r) : core.exportReport(r, title),
        disclaimer: DISCLAIMER, note: FUNNEL };
    },
  },
];

function handle(msg) {
  const { id, method, params } = msg;
  const reply = result => ({ jsonrpc: '2.0', id, result });
  const fail = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
  switch (method) {
    case 'initialize':
      return reply({
        protocolVersion: params?.protocolVersion || '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: { name: 'clauseguard-mcp', version: '1.0.0' },
        instructions: 'Free contract clause risk-flagging tools (rule-based, NOT legal advice). ' + FUNNEL,
      });
    case 'ping': return reply({});
    case 'tools/list':
      return reply({ tools: TOOLS.map(({ run, ...t }) => t) });
    case 'tools/call': {
      const tool = TOOLS.find(t => t.name === params?.name);
      if (!tool) return fail(-32602, `Unknown tool: ${params?.name}`);
      try {
        const out = tool.run(params.arguments || {});
        return reply({ content: [{ type: 'text', text: JSON.stringify(out, null, 2) }], structuredContent: out, isError: false });
      } catch (e) {
        return reply({ content: [{ type: 'text', text: `Error: ${e.message}` }], isError: true });
      }
    }
    default:
      if (id === undefined) return null; // notification
      return fail(-32601, `Method not found: ${method}`);
  }
}

if (require.main === module) {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      try {
        const out = handle(JSON.parse(line));
        if (out) process.stdout.write(JSON.stringify(out) + '\n');
      } catch (e) { console.error('clauseguard-mcp:', e.message); }
    }
  });
  console.error('clauseguard-mcp running on stdio');
}

module.exports = { TOOLS, handle };
