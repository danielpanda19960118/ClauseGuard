# ClauseGuard MCP — free contract clause risk-flagging tools for AI assistants

<!-- mcp-name: io.github.danielpanda19960118/clauseguard-mcp -->

A free, MIT-licensed [Model Context Protocol](https://modelcontextprotocol.io)
server that gives Claude, ChatGPT, Cursor and other MCP clients real
contract-review tools. Zero dependencies, runs locally over stdio,
no data leaves your machine.

**Honest limits:** deterministic **rule-based flagging only — this is NOT
legal advice** and not a law firm, and not a substitute for qualified
counsel. Rules catch common patterns (unlimited liability, broad indemnity,
auto-renewal, broad IP assignment, non-competes, long payment terms, and
more); unusual drafting, defined terms, schedules, and
jurisdiction-specific enforceability need human review. Suggested redlines
are negotiation starting points, not approved legal drafting.

> Need a portfolio dashboard, custom playbooks, version-comparison UI,
> report export and multi-tenant hosting for a whole team? That's the
> **ClauseGuard rental**: **https://clauseguard-demo.pages.dev** — from
> $499/mo, with a 14-day paid pilot fully credited toward month one.

## Tools

| Tool | What it does |
|---|---|
| `review_contract` | 0–100 risk score, severity/category breakdown, all findings with advice + redlines |
| `segment_clauses` | Split contract text into numbered clauses with headings and word counts |
| `check_missing_clauses` | Liability cap, termination, confidentiality, governing law, payment terms — present or missing |
| `compare_contract_versions` | Added/removed clauses and risk-score delta between two versions |
| `suggest_redlines` | Findings most-severe-first with excerpt, advice and a suggested redline clause |
| `contract_report` | Shareable Markdown or CSV review report (with disclaimer) |

## Install

```bash
npx -y clauseguard-mcp-server
```

Claude Code:

```bash
claude mcp add --transport stdio clauseguard -- npx -y clauseguard-mcp-server
```

Generic MCP client config:

```json
{
  "mcpServers": {
    "clauseguard": {
      "command": "npx",
      "args": ["-y", "clauseguard-mcp-server"]
    }
  }
}
```

Requires Node.js >= 18. No API keys, no environment variables.

## Example prompts

- "Review this vendor contract and flag the riskiest clauses: [paste text]"
- "Compare these two versions of the agreement — did the risk go up or down?"
- "Which standard protections are missing from this contract?"

## Development

```bash
npm test
```

## License

MIT. The hosted ClauseGuard product is a separate commercial rental; this
free server is a genuinely useful subset, not a trial that phones home.
