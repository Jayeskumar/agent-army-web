/**
 * Agent Army Web — Open Agentic Web Browser Runtime (MVP Profile 0.3)
 * Pure ES Module runtime with zero external dependencies.
 */

export function validateManifest(manifest) {
  const errors = [];
  if (!manifest || typeof manifest !== "object") {
    return { valid: false, errors: ["Manifest must be a JSON object."] };
  }
  if (!Array.isArray(manifest.networks) || manifest.networks.length === 0) {
    errors.push("Manifest must declare a non-empty networks[] array.");
  } else {
    for (const net of manifest.networks) {
      if (!net.name) errors.push("Network entry missing required name.");
      if (!net.front_man) errors.push("Network " + (net.name || "?") + " missing required front_man.");
      if (!net.hocon) errors.push("Network " + (net.name || "?") + " missing required hocon.");
    }
  }
  if (!manifest.llm_router || typeof manifest.llm_router !== "object") {
    errors.push("Manifest missing llm_router metadata.");
  }
  if (!manifest.peer_policy || typeof manifest.peer_policy !== "object") {
    errors.push("Manifest missing peer_policy metadata.");
  }
  return { valid: errors.length === 0, errors };
}

export function validateNetworkDefinition(network, expectedFrontMan) {
  const errors = [];
  if (!network || typeof network !== "object") {
    return { valid: false, errors: ["Network definition must be a JSON object."] };
  }
  if (!Array.isArray(network.tools) || network.tools.length === 0) {
    errors.push("Network definition must declare a non-empty tools[] array.");
  } else {
    const names = new Set();
    for (const t of network.tools) {
      if (!t.name) {
        errors.push("Tool/agent entry missing name.");
        continue;
      }
      if (names.has(t.name)) errors.push("Duplicate agent/tool name: " + t.name);
      names.add(t.name);
      if (!t.toolbox) {
        if (!t.function || !t.function.description) errors.push("Agent " + t.name + " missing function.description.");
        if (!t.instructions) errors.push("Agent " + t.name + " missing instructions.");
      }
    }
    if (expectedFrontMan && !names.has(expectedFrontMan)) {
      errors.push("Declared front_man " + expectedFrontMan + " not found in tools[].");
    }
  }
  return { valid: errors.length === 0, errors };
}

export function expandInstructions(template, replacementStrings = {}) {
  if (!template) return "";
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(replacementStrings, key)
      ? String(replacementStrings[key])
      : match
  );
}

export function filterPrivateContext(privateContext, allowedFields = []) {
  if (!privateContext || typeof privateContext !== "object") return {};
  const allowSet = new Set(Array.isArray(allowedFields) ? allowedFields : []);
  const out = {};
  for (const key of Object.keys(privateContext)) {
    if (allowSet.has(key)) out[key] = privateContext[key];
  }
  return out;
}

export class AgenticWebRuntime {
  constructor({
    manifest,
    network,
    links = { version: 1, networks: {} },
    siteActions = {},
    confirmAction = async () => true,
    confirmPeerCall = async () => true,
    onTrace = () => {},
    fetchImpl = globalThis.fetch?.bind(globalThis)
  }) {
    const mv = validateManifest(manifest);
    if (!mv.valid) throw new Error("Invalid agent-manifest.json: " + mv.errors.join("; "));
    const primary = manifest.networks[0];
    const nv = validateNetworkDefinition(network, primary.front_man);
    if (!nv.valid) throw new Error("Invalid network definition: " + nv.errors.join("; "));

    this.manifest = manifest;
    this.primaryNetwork = primary;
    this.network = network;
    this.links = links;
    this.siteActions = siteActions;
    this.confirmAction = confirmAction;
    this.confirmPeerCall = confirmPeerCall;
    this.onTrace = onTrace;
    this.fetchImpl = fetchImpl;

    this.maxSteps = Number(network.max_steps || 12);
    this.replacements = network.commondefs?.replacement_strings || {};
    this.agentMap = new Map();
    for (const tool of network.tools) {
      this.agentMap.set(tool.name, {
        ...tool,
        resolvedInstructions: tool.instructions
          ? expandInstructions(tool.instructions, this.replacements)
          : null
      });
    }
  }

  getFrontMan() {
    return this.agentMap.get(this.primaryNetwork.front_man);
  }

  async invokeSiteAction(toolName, args = {}) {
    const shortName = toolName.startsWith("website_") ? toolName.slice("website_".length) : toolName;
    const allowed = this.manifest.actions?.agentTools || [];
    if (!allowed.includes(shortName)) {
      return { status: "error", error: "Action " + shortName + " is not permitted by agent-manifest.json." };
    }
    const action = this.siteActions[shortName];
    if (!action) {
      return { status: "error", error: "Action " + shortName + " is not registered on this page." };
    }
    if (action.effect === "irreversible") {
      const approved = await this.confirmAction({ action: shortName, description: action.description, args });
      if (!approved) {
        this.onTrace({ type: "action_cancelled", tool: toolName, args });
        return { status: "cancelled", result: { ok: false, reason: "Visitor declined irreversible action." } };
      }
    }
    this.onTrace({ type: "tool_call", tool: toolName, effect: action.effect, args });
    const result = await action.handler(args);
    this.onTrace({ type: "tool_result", tool: toolName, status: "succeeded", result });
    return { status: "succeeded", result };
  }

  async loadPeerNetwork(peerBaseUrl, requestedNetworkName, { allowUnlistedWithConsent = true } = {}) {
    const parsed = new URL(peerBaseUrl);
    const origin = parsed.origin;
    const policy = this.manifest.peer_policy || { mode: "closed", deny_origins: [] };

    if ((policy.deny_origins || []).includes(origin)) {
      throw new Error("Peer origin " + origin + " is explicitly denied by peer_policy.");
    }

    const inAllowed = (this.manifest.allowed_peers || []).includes(origin);
    if (policy.mode === "closed" && !inAllowed && !allowUnlistedWithConsent) {
      throw new Error("Peer origin " + origin + " is not in allowed_peers.");
    }

    const approved = await this.confirmPeerCall({ origin, peerBaseUrl, requestedNetworkName, inAllowedPeers: inAllowed });
    if (!approved) {
      return { status: "cancelled", reason: "Visitor declined peer site connection." };
    }

    const manifestUrl = new URL("agent-manifest.json", peerBaseUrl.endsWith("/") ? peerBaseUrl : peerBaseUrl + "/").toString();
    const mRes = await this.fetchImpl(manifestUrl, { mode: "cors", credentials: "omit" });
    if (!mRes.ok) throw new Error("Failed to fetch peer manifest (" + mRes.status + ") from " + manifestUrl);
    const peerManifest = await mRes.json();
    const mv = validateManifest(peerManifest);
    if (!mv.valid) throw new Error("Peer manifest invalid: " + mv.errors.join("; "));

    const targetNet = peerManifest.networks.find(n => n.name === requestedNetworkName);
    if (!targetNet) {
      throw new Error("Peer site does not publish exact network " + requestedNetworkName + ".");
    }

    const hoconUrl = new URL(targetNet.hocon, manifestUrl).toString();
    const nRes = await this.fetchImpl(hoconUrl, { mode: "cors", credentials: "omit" });
    if (!nRes.ok) throw new Error("Failed to fetch peer network (" + nRes.status + ") from " + hoconUrl);
    const peerNetwork = await nRes.json();
    const nv = validateNetworkDefinition(peerNetwork, targetNet.front_man);
    if (!nv.valid) throw new Error("Peer network invalid: " + nv.errors.join("; "));

    this.onTrace({ type: "peer_loaded", origin, network: targetNet.name, front_man: targetNet.front_man, toolCount: peerNetwork.tools.length });

    return { status: "loaded", origin, manifestUrl, hoconUrl, manifest: peerManifest, networkEntry: targetNet, network: peerNetwork };
  }

  async runMission(userRequest, { inference = { provider: "demo" }, missionStateRef = null } = {}) {
    const request = String(userRequest || "").trim();
    if (!request) throw new Error("Request cannot be empty.");

    const trace = [];
    const emit = (ev) => {
      const entry = { ...ev, at: new Date().toISOString() };
      trace.push(entry);
      this.onTrace(entry);
    };

    emit({ type: "mission_start", front_man: this.primaryNetwork.front_man, provider: inference.provider || "demo", request });

    if (!inference || inference.provider === "demo" || !inference.apiKey) {
      const res = await this._runDemoOrchestration(request, emit, missionStateRef);
      emit({ type: "mission_end", mode: "demo", exit_code: res.exitCode ?? 0 });
      return { ...res, trace, mode: "demo" };
    }

    const res = await this._runByokInference(request, inference, emit, missionStateRef);
    emit({ type: "mission_end", mode: inference.provider, exit_code: res.exitCode ?? 0 });
    return { ...res, trace, mode: inference.provider };
  }

  async _runDemoOrchestration(request, emit, missionStateRef) {
    const lower = request.toLowerCase();
    const artifacts = [];
    let steps = 0;
    const stepGuard = () => {
      steps += 1;
      if (steps > this.maxSteps) throw new Error("Exceeded max_steps budget (" + this.maxSteps + ").");
    };

    if (lower.includes("reset") && (lower.includes("board") || lower.includes("mission") || lower.includes("clear"))) {
      stepGuard();
      const res = await this.invokeSiteAction("website_reset_mission_board", { reason: request });
      if (res.status === "cancelled") {
        return { reply: "Mission board reset was **cancelled** — you declined the irreversible action confirmation, so all artifacts remain intact.", artifacts: [], exitCode: 0 };
      }
      return { reply: "Mission board cleared. New Mission ID: " + res.result.new_mission_id + ".", artifacts: [], exitCode: 0 };
    }

    if (lower.includes("export") || lower.includes("after-action") || lower.includes("after action") || lower.includes("report")) {
      stepGuard();
      const res = await this.invokeSiteAction("website_export_after_action_report", {});
      return { reply: res.result.markdown, artifacts: [], exitCode: res.result.exit_code ?? 0, reportMarkdown: res.result.markdown };
    }

    if (lower.includes("roster") || lower.includes("pipeline") || lower.includes("division") || lower.includes("available")) {
      stepGuard();
      const rosterRes = await this.invokeSiteAction("website_list_roster", {});
      stepGuard();
      const pipeRes = await this.invokeSiteAction("website_inspect_pipeline", {});
      const pipeLines = pipeRes.result.pipelines
        .map(p => "- **" + p.name + "** (" + p.stages.join(" -> ") + ") — " + p.description)
        .join("\n");
      return {
        reply: [
          "### Agent Army Web — Active Roster & Pipelines",
          "Adapted from Jayeskumar/agent_army: **" + rosterRes.result.total_agents + " SDLC specialists** across **" + rosterRes.result.divisions.length + " divisions** (" + rosterRes.result.divisions.join(", ") + ").",
          "",
          "#### Available Pipelines",
          pipeLines,
          "",
          "Ask me to plan a **feature**, run a **security/code review audit**, or **export an After-Action Report**."
        ].join("\n"),
        artifacts: [],
        exitCode: 0
      };
    }

    const isSecurity = lower.includes("security") || lower.includes("audit") || lower.includes("jwt") || lower.includes("review") || lower.includes("owasp");
    const pipelineName = isSecurity ? "review" : "feature";
    stepGuard();
    await this.invokeSiteAction("website_inspect_pipeline", { pipeline: pipelineName });

    if (missionStateRef?.current) {
      missionStateRef.current.title = request;
      missionStateRef.current.pipeline = pipelineName;
    }

    const specialistsToRun = isSecurity
      ? [
          {
            agent: "security_auditor",
            artifact: "security_audit",
            content: [
              "**Scope:** " + request,
              "- **HIGH (Mitigated in plan):** Enforce strict algorithm allow-list (HS256/RS256), reject alg: none, and validate iss, aud, and exp claims.",
              "- **MEDIUM:** Apply constant-time signature verification (crypto.timingSafeEqual) and enforce short token TTL + refresh rotation.",
              "- **Trust Boundary Check:** Never log raw bearer tokens or expose credentials across CORS/peer boundaries."
            ].join("\n")
          },
          {
            agent: "code_reviewer",
            artifact: "code_review",
            content: [
              "- **NON-BLOCKING:** Extract token parsing and claim validation into pure, unit-testable functions.",
              "- **NON-BLOCKING:** Return consistent 401 Unauthorized responses without leaking signature failure internals.",
              "- **Verdict:** 0 unresolved BLOCKING issues after applying the security checklist."
            ].join("\n")
          },
          {
            agent: "test_engineer",
            artifact: "test_plan",
            content: [
              "1. **Valid token:** returns 200 and attaches verified principal to request context.",
              "2. **Expired / tampered / alg=none token:** rejects with 401 and zero state mutation.",
              "3. **Missing Authorization header / malformed Bearer prefix:** rejects cleanly with 401."
            ].join("\n")
          }
        ]
      : [
          {
            agent: "product_strategist",
            artifact: "requirements",
            content: [
              "**Objective:** " + request,
              "- **Non-goals:** No external SaaS dependencies; keep verification stateless and deterministic.",
              "- **AC-1:** Given a valid request payload & signature, When verified within the replay window, Then accept (200).",
              "- **AC-2:** Given a stale timestamp or invalid signature, When verified, Then reject (401) and log structured reason."
            ].join("\n")
          },
          {
            agent: "architect",
            artifact: "design",
            content: [
              "- **Components:** Raw-body middleware -> Signature verifier (HMAC-SHA256 + timingSafeEqual) -> Replay window guard (5-min skew + nonce cache).",
              "- **Trade-off:** Stateless timestamp window + bounded LRU nonce set avoids database round-trips on hot paths."
            ].join("\n")
          },
          {
            agent: "tech_lead",
            artifact: "plan",
            content: [
              "1. Add raw-body capture before JSON parsing.",
              "2. Implement verifySignature(rawBody, header, secret, now) pure helper.",
              "3. Wire unit + negative replay tests and run CI quality gate."
            ].join("\n")
          },
          {
            agent: "security_auditor",
            artifact: "security_audit",
            content: [
              "- Constant-time digest comparison prevents timing side-channels.",
              "- Replay window capped at 300s; secrets read only from runtime environment.",
              "- **Blocking findings:** 0."
            ].join("\n")
          },
          {
            agent: "test_engineer",
            artifact: "test_plan",
            content: [
              "- Positive: valid HMAC + fresh timestamp passes.",
              "- Negative: modified payload byte, wrong secret, replayed nonce, and timestamp > 300s all fail closed."
            ].join("\n")
          }
        ];

    for (const sp of specialistsToRun) {
      stepGuard();
      emit({ type: "agent_dispatch", from: "commander", to: sp.agent, artifact: sp.artifact });
      artifacts.push(sp);
      if (missionStateRef?.current) {
        missionStateRef.current.artifacts.push({ ...sp, createdAt: new Date().toISOString() });
      }
      emit({ type: "agent_complete", agent: sp.agent, artifact: sp.artifact });
    }

    const forceBlock = lower.includes("block") || lower.includes("fail gate");
    stepGuard();
    const gateRes = await this.invokeSiteAction("website_run_quality_gate", {
      blocking_findings: forceBlock ? 1 : 0,
      tests_defined: true,
      security_checked: true,
      summary: forceBlock
        ? "1 unresolved BLOCKING security finding detected — release blocked (exit code 2)."
        : "All " + specialistsToRun.length + " specialist artifacts verified with 0 blocking findings (exit code 0)."
    });

    const summaryLines = [
      "### Commander Mission Summary (" + pipelineName + " pipeline)",
      "Dispatched **" + specialistsToRun.length + " specialist agents** in-browser: " + specialistsToRun.map(s => s.agent).join(" -> ") + ".",
      "",
      ...artifacts.map(a => "#### " + a.artifact + " (" + a.agent + ")\n" + a.content),
      "",
      "---",
      "**Quality Gate Verdict:** **" + gateRes.result.status + "** (exit code " + gateRes.result.exit_code + ") — " + gateRes.result.summary
    ];

    return { reply: summaryLines.join("\n"), artifacts, qualityGate: gateRes.result, exitCode: gateRes.result.exit_code };
  }

  async _runByokInference(request, inference, emit, missionStateRef) {
    const frontMan = this.getFrontMan();
    const rosterRes = await this.invokeSiteAction("website_list_roster", {});
    const systemPrompt = [
      frontMan.resolvedInstructions,
      "Grounded roster count: " + rosterRes.result.total_agents + " SDLC agents across " + rosterRes.result.divisions.join(", ") + ".",
      "Respond concisely in Markdown with: 1) Mission Plan & Dispatched Specialists, 2) Key Artifacts (requirements/design/security/tests), and 3) Quality Gate Verdict (exit code 0 or 2)."
    ].join("\n\n");

    let text = "";
    if (inference.provider === "anthropic") {
      const endpoint = inference.baseUrl || "https://api.anthropic.com/v1/messages";
      const model = inference.model || "claude-sonnet-4-20250514";
      emit({ type: "llm_call", provider: "anthropic", model, endpoint });
      const res = await this.fetchImpl(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": inference.apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({ model, max_tokens: 1200, system: systemPrompt, messages: [{ role: "user", content: request }] })
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error("Anthropic API error (" + res.status + "): " + errBody.slice(0, 300));
      }
      const data = await res.json();
      text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n");
    } else {
      const base = (inference.baseUrl || "https://api.otari.ai/api/v1").replace(/\/+$/, "");
      const endpoint = base.endsWith("/chat/completions") ? base : base + "/chat/completions";
      const model = inference.model || this.network.llm_config?.model_name || "alibaba/qwen3.8-flash";
      emit({ type: "llm_call", provider: inference.provider, model, endpoint });
      const res = await this.fetchImpl(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + inference.apiKey },
        body: JSON.stringify({ model, temperature: this.network.llm_config?.temperature ?? 0.2, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: request }] })
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error("LLM Router error (" + res.status + "): " + errBody.slice(0, 300));
      }
      const data = await res.json();
      text = data.choices?.[0]?.message?.content || "";
    }

    const artifact = { agent: "commander", artifact: "byok_mission_brief", content: text, createdAt: new Date().toISOString() };
    if (missionStateRef?.current) {
      missionStateRef.current.title = request;
      missionStateRef.current.artifacts.push(artifact);
    }
    const gateRes = await this.invokeSiteAction("website_run_quality_gate", {
      blocking_findings: 0,
      tests_defined: true,
      security_checked: true,
      summary: "BYOK (" + inference.provider + ") mission completed and logged."
    });
    return { reply: text, artifacts: [artifact], qualityGate: gateRes.result, exitCode: gateRes.result.exit_code };
  }
}
