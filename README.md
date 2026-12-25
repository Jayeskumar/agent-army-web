# Agent Army Web — Open Agentic Web (MVP Profile 0.3)

**Turn a 25-agent SDLC orchestration army into a portable, browser-native Open Agentic Web network — zero backend, pluggable BYOK inference, grounded site actions, and consent-gated peer federation.**

Adapted from [Jayeskumar/agent_army](https://github.com/Jayeskumar/agent_army) for the **Open Agentic Web Challenge** (Cognizant AI Lab, MIT NANDA, Mozilla Otari, AWS).

- **Live demo (GitHub Pages):** https://jayeskumar.github.io/agent-army-web/
- **Source code:** https://github.com/Jayeskumar/agent-army-web
- **Manifest:** https://jayeskumar.github.io/agent-army-web/agent-manifest.json

## Why Agent Army Web?

`agent_army` is a Python CLI multi-agent SDLC framework where a **Commander** dynamically dispatches 25 specialist agents across 7 engineering divisions with CI-style quality gates (`0` pass / `2` blocked) and Markdown After-Action Reports.

**Agent Army Web** brings that entire architecture to the **Open Agentic Web (MVP Profile 0.3)**:
- **Tenet 1 — Common Multi-Agent Representation:** The Commander and 8 core SDLC specialist agents (`product_strategist`, `architect`, `tech_lead`, `developer`, `code_reviewer`, `test_engineer`, `security_auditor`, `release_manager`) plus 5 grounded `website_*` toolbox actions are published as a declarative, data-only Neuro SAN JSON artifact (`public/agent_army_sdlc.network.json`).
- **Tenet 2 — Browser Execution & Site Composition:** `public/runtime/runtime.js` is a zero-dependency ES Module browser runtime that loads `agent-manifest.json`, validates schemas, expands `commondefs.replacement_strings`, orchestrates multi-agent missions, enforces explicit visitor confirmation on irreversible site actions (`website_reset_mission_board`), and discovers/loads cross-origin peer agent sites via `links.json` with explicit consent and deny-by-default private context.
- **Tenet 3 — Pluggable Inference (Zero Host LLM Cost):** Runs immediately out of the box in **Offline Deterministic Demo Mode** (no key required) and supports visitor **Bring-Your-Own-Key (BYOK)** directly from the browser for **Mozilla Otari** (`https://api.otari.ai/api/v1`), **Anthropic Claude**, and **OpenAI / OpenRouter**. Keys stay strictly in `sessionStorage` and never touch a backend or peer site.

## Public Open Agentic Web Artifacts

| Artifact | Path | Purpose |
| --- | --- | --- |
| Agent Site Manifest | `/agent-manifest.json` | Declares `agent_army_sdlc`, `front_man: "commander"`, `llm_router`, `peer_policy`, `linking`, and `actions` |
| Neuro SAN Network | `/agent_army_sdlc.network.json` | Data-only portable multi-agent graph (9 agents + 5 grounded site-action toolboxes) |
| Peer Link Map | `/links.json` | Publisher-owned default peer-network bindings (`version: 1`) |
| Browser Runtime | `/runtime/runtime.js` | Self-contained ES Module browser runtime (zero external dependencies) |
| Grounded Site Actions | `/site-actions.js` | Page-local tools (`list_roster`, `inspect_pipeline`, `run_quality_gate`, `export_after_action_report`, `reset_mission_board`) |
| Optional Discovery | `/.well-known/agent-card.json` & `/.well-known/nsdeploy/site.json` | A2A Agent Card & nsDeploy discovery metadata |

## Community Building Block Included

`tools/validate-oaw.mjs` is a standalone, zero-dependency **Open Agentic Web MVP Profile 0.3 Spec Validator CLI** you can run against any local static bundle or live HTTPS agentic website:

```bash
node tools/validate-oaw.mjs ./public
node tools/validate-oaw.mjs https://your-agentic-site.example
```

## Quick Start (Local)

Requires Node.js >= 20 (zero `npm install` dependencies required).

```bash
# 1. Validate MVP Profile 0.3 artifacts
npm run validate

# 2. Run the automated spec-compliance & runtime test suite
npm test

# 3. Start the CORS-enabled local static server (http://127.0.0.1:4173)
npm start
```

## Deployment (Static Hosting)

Because `public/` is 100% static HTML/CSS/JS/JSON with zero server-side inference:
- **Vercel:** Deploy the repository directly — `vercel.json` configures `outputDirectory: "public"` and sets `Access-Control-Allow-Origin: *` on `agent-manifest.json`, `*.network.json`, `links.json`, and `.well-known/*`.
- **GitHub Pages / Netlify / Cloudflare Pages / Render:** Publish `public/` as a static site (GitHub Pages serves static assets with `Access-Control-Allow-Origin: *` by default).
- **Docker:** `docker build -t agent-army-web . && docker run -p 4173:4173 agent-army-web`

## MVP Profile 0.3 Conformance Checklist

- [x] Public `agent-manifest.json` with `networks[]` (`name`, `front_man`, `hocon`), `llm_router`, `peer_policy`, `linking`, `deployment`, `actions`
- [x] Resolved, data-only Neuro SAN JSON network definition (`agent_army_sdlc.network.json`) with 9 agents + 5 grounded `website_*` toolbox actions
- [x] Public `links.json` peer-network link map (`version: 1`)
- [x] Browser-native ES Module runtime (`runtime/runtime.js`) with `max_steps` budget
- [x] Grounded site actions with explicit visitor confirmation for `irreversible` actions
- [x] Pluggable inference: Offline Demo mode + BYOK (Mozilla Otari, Anthropic Claude, OpenAI/OpenRouter)
- [x] Cross-origin peer loader with exact network-name resolution, explicit visitor consent, `credentials: "omit"`, and deny-by-default private context
- [x] CORS `Access-Control-Allow-Origin: *` headers on public agent artifacts

## License

MIT — © 2026 Jayeskumar M
