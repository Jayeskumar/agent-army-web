# Devpost Submission Pack — Open Agentic Web Challenge

**Hackathon:** Open Agentic Web Challenge (Cognizant / Devpost)
**Deadline:** Monday, January 11, 2027 at 9:30 PM IST (8:00 AM PST / 16:00 UTC)
**Entrant:** Jayeskumar M (`jayesakil@gmail.com`, GitHub: `https://github.com/Jayeskumar`)

---

## Project Name
**Agent Army Web**

## Tagline (<= 60–100 chars)
Browser-native SDLC multi-agent network on the Open Agentic Web — zero backend, BYOK, quality gates.

## Selected Track / Category
Open Agentic Web Challenge — General Submission (Public Open Agentic Website + Reusable Community Validator Tool)

## Public Links
- **Live Public Agentic Website URL (GitHub Pages, verified HTTP 200):** https://jayeskumar.github.io/agent-army-web/
- **Public Manifest URL (verified HTTP 200, valid JSON, `Access-Control-Allow-Origin: *`):** https://jayeskumar.github.io/agent-army-web/agent-manifest.json
- **Public Network Definition URL (verified HTTP 200):** https://jayeskumar.github.io/agent-army-web/agent_army_sdlc.network.json
- **Public Links Map URL (verified HTTP 200):** https://jayeskumar.github.io/agent-army-web/links.json
- **GitHub Repository URL (public):** https://github.com/Jayeskumar/agent-army-web (adapted from `https://github.com/Jayeskumar/agent_army`)
- **YouTube Demo Video URL (<= 2 min, public, entrant voice):** `<YOUTUBE_VIDEO_URL>`

---

## Inspiration
Most multi-agent developer tools lock orchestration behind server-side Python runtimes, proprietary SaaS wrappers, or single-vendor API keys. Earlier, I built **Agent Army** (`https://github.com/Jayeskumar/agent_army`), an open-source multi-agent SDLC framework where a Commander coordinates 25 specialist engineering agents with CI-style quality gates (`0` pass, `2` blocked) and Markdown After-Action Reports.

When the **Open Agentic Web Challenge** published **MVP Profile 0.3**, I saw an opportunity to prove that even a sophisticated multi-agent engineering workflow does not need a backend server: the entire agent graph can live as a portable, inspectable Neuro SAN JSON document that runs directly in any visitor's browser, funded by the visitor's own LLM router/key, and composable with peer agentic websites across the open web.

## What it does
**Agent Army Web** is a 100% static, browser-native Open Agentic Web site that brings multi-agent SDLC orchestration to any web browser:
1. **Portable Multi-Agent Graph (`/agent_army_sdlc.network.json`):** Declares a 9-agent Neuro SAN network (`commander` front agent dispatching `product_strategist`, `architect`, `tech_lead`, `developer`, `code_reviewer`, `test_engineer`, `security_auditor`, and `release_manager`) plus 5 grounded local `website_*` site actions.
2. **In-Browser Mission Control UI:** Visitors click a sample mission (or enter their own engineering goal), watch the live execution trace as the Commander dispatches specialists and grounded site actions, inspect generated artifacts, evaluate a deterministic **CI Quality Gate** (exit code `0` or `2`), and export a structured **Markdown After-Action Report**.
3. **Trust Boundaries & Consent:** Irreversible page actions (`website_reset_mission_board`) require explicit visitor confirmation via a browser modal. Cross-origin peer site loading resolves `agent-manifest.json` and exact network names via `links.json`, requires explicit consent, omits credentials, and enforces deny-by-default private context filtering.
4. **Zero-Friction Testing + BYOK Pluggable Inference:** Works immediately in **Offline Deterministic Demo Mode** (no API key needed for judges or first-time visitors) and seamlessly switches to **visitor BYOK** for **Mozilla Otari** (`https://api.otari.ai/api/v1`), **Anthropic Claude**, or **OpenAI / OpenRouter** — with credentials kept strictly in browser `sessionStorage`.
5. **Reusable Community Tool (`tools/validate-oaw.mjs`):** A zero-dependency CLI validator that any Open Agentic Web builder can run against a local folder or live HTTPS URL to check `agent-manifest.json`, `.network.json`, `links.json`, and CORS headers.

## How we built it
- **Standards-first, zero dependencies:** Pure HTML5, CSS3, ES2025 JavaScript modules, and JSON — zero npm runtime packages required.
- **Exact MVP Profile 0.3 Schema:** Modeled `agent-manifest.json`, `agent_army_sdlc.network.json`, and `links.json` directly against `cognizant-ai-labs/agentic-web` (`docs/worldwide_agentic_web_mvp_spec.md`), plus optional `/.well-known/agent-card.json` (A2A) and `/.well-known/nsdeploy/site.json` discovery metadata.
- **Dual-mode Browser Runtime (`public/runtime/runtime.js`):** Implements manifest/network validation, `commondefs.replacement_strings` expansion, `max_steps` budgeting, site-action dispatch with irreversible confirmation, peer-origin policy + consent, and BYOK adapters.
- **Automated Verification:** Built a `node:test` compliance suite (`tests/spec-compliance.test.mjs`) and a CORS-enabled static server (`server.mjs`) plus `vercel.json` and `Dockerfile` for one-click deployment.

## Challenges we ran into
- **Translating a Python CLI orchestrator into declarative data:** `agent_army` originally used Python classes and filesystem tools. Restructuring it into a portable, data-only Neuro SAN JSON graph with grounded `website_*` toolbox actions required separating agent instructions from browser-safe page state.
- **Enforcing real browser trust boundaries:** Ensuring peer-network loading fails closed on missing exact network names, never forwards visitor API keys, and always prompts for consent before cross-origin fetches or irreversible actions.
- **Making it testable without requiring an API key:** Designing a deterministic offline Demo mode that exercises the exact same runtime, site actions, quality gate, and After-Action Report pipeline as live BYOK inference.

## Accomplishments that we're proud of
- **100% MVP Profile 0.3 conformance** verified both statically and over live HTTP with CORS headers.
- **Zero-dependency browser runtime & community validator CLI** (`tools/validate-oaw.mjs`) that other hackathon builders can immediately reuse to check their own agentic websites.
- **Authentic open-source bridge** turning an existing multi-agent engineering tool (`Jayeskumar/agent_army`) into an inspectable, composable citizen of the Open Agentic Web.

## What we learned
- Declarative multi-agent graphs (`.network.json`) make agent behavior dramatically more auditable and portable than hardcoded backend orchestration.
- Separating **who publishes an agent** from **who funds inference (BYOK)** unlocks zero-cost static hosting for rich multi-agent developer tools.

## What's next
- Expand the browser network to expose all 25 SDLC specialists and business-function catalogues from `Jayeskumar/agent_army`.
- Add WebMCP / CORS-enabled MCP bridge support so browser agents can read public GitHub PR diffs directly from the visitor's browser.
- Submit Agent Army Web to `cognizant-ai-labs/agentic-web/docs/agentic_websites.md` so other agentic sites can delegate code-review and security-audit tasks to it.

## Built With
`html5`, `css3`, `javascript`, `es-modules`, `json-schema`, `neuro-san`, `open-agentic-web`, `mozilla-otari`, `anthropic-claude`, `node.js`, `docker`, `vercel`

## Mozilla Otari Note (Optional — only fill if submitting with an Otari account)
- **Otari Account Email:** `<optional: jayesakil@gmail.com if registered>`
- **Otari Feedback:** `<optional 1–2 sentences if tested with Otari credits>`

---

## <= 2-Minute Demo Video Script (Target: 1:45 — Human Voice, Browser Footage)

*Rules reminder: Under 2 minutes, public on YouTube, live browser footage, entrant speaking in their own voice (not AI-generated), no copyrighted music.*

- **[0:00 – 0:15] Intro & Problem (Browser open on Agent Army Web)**
  - *Screen:* Show the live Agent Army Web site with the green **"MVP 0.3 Verified · 14 tools"** badge in the header.
  - *Narration:* "Hi, I'm Jayeskumar. Most multi-agent developer tools require a backend server and vendor-controlled API keys. I adapted my open-source multi-agent framework, Agent Army, into **Agent Army Web** — a 100% static, browser-native Open Agentic Web site conforming to MVP Profile 0.3."

- **[0:15 – 0:35] Public Spec Artifacts (Click top-bar JSON links)**
  - *Screen:* Briefly click `agent-manifest.json` and `agent_army_sdlc.network.json` in new tabs, showing `front_man: "commander"`, the 9 specialist agents, and the 5 grounded `website_*` toolbox actions.
  - *Narration:* "Everything is declarative open web data. `agent-manifest.json` declares the Commander front agent, peer policy, and BYOK router. `agent_army_sdlc.network.json` defines nine SDLC specialist agents and five grounded site actions — all executed client-side by `runtime/runtime.js`."

- **[0:35 – 1:05] Live Multi-Agent Mission + Quality Gate (Back on main UI)**
  - *Screen:* Click the first sample pill (*"Plan a feature mission: add webhook signature verification..."*). Watch the Commander response, the **Execution Trace** (`commander -> product_strategist -> architect -> tech_lead -> security_auditor -> test_engineer -> website_run_quality_gate`), the **Specialist Artifacts** cards, and the green **Quality Gate: PASSED (exit 0)** pill. Click **Export Report (.md)**.
  - *Narration:* "When I dispatch a feature mission, the browser runtime orchestrates the Commander and five specialists in sequence, runs our grounded Quality Gate site action for a CI-style exit code 0, and exports a structured Markdown After-Action Report — all with zero backend."

- **[1:05 – 1:25] Trust Boundaries: Irreversible Confirmation + BYOK + Peer Discovery**
  - *Screen:* Click **Reset Board** -> show the **Confirm Irreversible Site Action** modal -> click **Decline** (artifacts stay safe). Switch to **BYOK Inference** tab (show Demo / Mozilla Otari / Anthropic / OpenAI selector). Switch to **Peers & Spec** tab -> click **Discover & Load Peer** -> approve consent modal -> show validated peer JSON output.
  - *Narration:* "Irreversible actions like resetting the board require explicit visitor confirmation. Under BYOK Inference, visitors can plug in their own Mozilla Otari, Claude, or OpenAI key — kept strictly in browser sessionStorage. And under Peers, the runtime loads external agentic sites only after explicit consent, with private context denied by default."

- **[1:25 – 1:45] Community Validator Tool & Closing**
  - *Screen:* Briefly show terminal running `npm run validate` and `npm test` (all green PASS) or return to the live site.
  - *Narration:* "I also built `validate-oaw`, a zero-dependency CLI validator any builder can run to check MVP 0.3 schema and CORS compliance. Everything is MIT-licensed and ready to compose with the Open Agentic Web. Thanks for watching!"
