import { AgenticWebRuntime } from "./runtime/runtime.js";
import { createMissionState, createSiteActions } from "./site-actions.js";

const stateRef = { current: createMissionState() };
let runtime = null;
let inferenceConfig = loadInferenceConfig();

function loadInferenceConfig() {
  try {
    const raw = sessionStorage.getItem("agent_army_byok");
    if (raw) return JSON.parse(raw);
  } catch {}
  return { provider: "demo", baseUrl: "https://api.otari.ai/api/v1", model: "alibaba/qwen3.8-flash", apiKey: "" };
}

function saveInferenceConfig(cfg) {
  inferenceConfig = cfg;
  try { sessionStorage.setItem("agent_army_byok", JSON.stringify(cfg)); } catch {}
  updateProviderLabel();
}

function updateProviderLabel() {
  const el = document.getElementById("active-provider-label");
  if (!el) return;
  if (inferenceConfig.provider === "demo" || !inferenceConfig.apiKey) {
    el.textContent = "Demo (No Key)";
  } else {
    el.textContent = inferenceConfig.provider.toUpperCase() + " · " + (inferenceConfig.model || "default");
  }
}

function askConsent(title, bodyText) {
  return new Promise((resolve) => {
    const dialog = document.getElementById("consent-dialog");
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").textContent = bodyText;
    const approveBtn = document.getElementById("modal-approve");
    const cancelBtn = document.getElementById("modal-cancel");
    const cleanup = (val) => {
      approveBtn.onclick = null;
      cancelBtn.onclick = null;
      dialog.close();
      resolve(val);
    };
    approveBtn.onclick = () => cleanup(true);
    cancelBtn.onclick = () => cleanup(false);
    dialog.showModal();
  });
}

function appendMessage(role, meta, text) {
  const log = document.getElementById("chat-log");
  const div = document.createElement("div");
  div.className = "msg " + (role === "user" ? "msg-user" : "msg-agent");
  const m = document.createElement("div");
  m.className = "msg-meta";
  m.textContent = meta;
  const body = document.createElement("div");
  body.textContent = text;
  div.appendChild(m);
  div.appendChild(body);
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

function renderBoard(trace = []) {
  const st = stateRef.current;
  const gatePill = document.getElementById("gate-pill");
  if (st.qualityGate) {
    const pass = st.qualityGate.exit_code === 0;
    gatePill.className = "badge " + (pass ? "badge-pass" : "badge-block");
    gatePill.textContent = "Quality Gate: " + st.qualityGate.status + " (exit " + st.qualityGate.exit_code + ")";
  } else {
    gatePill.className = "badge badge-neutral";
    gatePill.textContent = "Quality Gate: Pending";
  }

  const traceEl = document.getElementById("trace-list");
  if (trace.length) {
    traceEl.innerHTML = "";
    for (const ev of trace) {
      const li = document.createElement("li");
      if (ev.type === "agent_dispatch") li.textContent = "Dispatch: " + ev.from + " -> " + ev.to + " (" + ev.artifact + ")";
      else if (ev.type === "tool_call") li.textContent = "Site Action: " + ev.tool + " [" + ev.effect + "]";
      else if (ev.type === "llm_call") li.textContent = "BYOK LLM: " + ev.provider + " (" + ev.model + ")";
      else if (ev.type === "peer_loaded") li.textContent = "Peer Loaded: " + ev.origin + " / " + ev.network;
      else li.textContent = ev.type + (ev.exit_code !== undefined ? " (exit " + ev.exit_code + ")" : "");
      traceEl.appendChild(li);
    }
  }

  const artEl = document.getElementById("artifacts-list");
  if (!st.artifacts.length) {
    artEl.innerHTML = '<p class="muted">No specialist artifacts yet.</p>';
    return;
  }
  artEl.innerHTML = "";
  for (const a of st.artifacts) {
    const card = document.createElement("div");
    card.className = "artifact-card";
    const title = document.createElement("div");
    title.className = "artifact-title";
    title.textContent = a.artifact + " · " + a.agent;
    const content = document.createElement("div");
    content.textContent = a.content;
    card.appendChild(title);
    card.appendChild(content);
    artEl.appendChild(card);
  }
}

async function runPrompt(promptText) {
  if (!runtime) return;
  appendMessage("user", "Visitor", promptText);
  const sendBtn = document.getElementById("send-btn");
  sendBtn.disabled = true;
  try {
    const result = await runtime.runMission(promptText, { inference: inferenceConfig, missionStateRef: stateRef });
    appendMessage("agent", "Commander (" + result.mode + " · exit " + result.exitCode + ")", result.reply);
    renderBoard(result.trace);
  } catch (err) {
    appendMessage("agent", "Runtime Error", String(err.message || err));
  } finally {
    sendBtn.disabled = false;
  }
}

async function boot() {
  const badge = document.getElementById("spec-badge");
  try {
    const [mRes, lRes] = await Promise.all([fetch("./agent-manifest.json"), fetch("./links.json")]);
    const manifest = await mRes.json();
    const links = await lRes.json();
    const primary = manifest.networks[0];
    const nRes = await fetch(primary.hocon);
    const network = await nRes.json();

    const siteActions = createSiteActions(stateRef);
    runtime = new AgenticWebRuntime({
      manifest,
      network,
      links,
      siteActions,
      confirmAction: ({ action, description }) =>
        askConsent("Confirm Irreversible Site Action", "The agent wants to run website_" + action + ": " + description),
      confirmPeerCall: ({ origin, requestedNetworkName, inAllowedPeers }) =>
        askConsent(
          "Approve Cross-Origin Peer Agent?",
          "Load external network " + requestedNetworkName + " from " + origin + (inAllowedPeers ? " (in allowed_peers)." : " (unlisted origin — requires explicit consent).") + " Your LLM keys and private context will NOT be shared."
        )
    });

    badge.className = "badge badge-pass";
    badge.textContent = "MVP 0.3 Verified · " + network.tools.length + " tools";

    const pills = document.getElementById("sample-queries");
    for (const q of primary.sample_queries || []) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill";
      btn.textContent = q;
      btn.onclick = () => runPrompt(q);
      pills.appendChild(btn);
    }

    // Site base directory (works at root "/" and under a subpath such as "/agent-army-web/").
    document.getElementById("peer-url-input").value = new URL("./", window.location.href).href;
    document.getElementById("network-summary").textContent = JSON.stringify(
      { network: primary.name, front_man: primary.front_man, agents: network.tools.filter(t => !t.toolbox).map(t => t.name), site_actions: manifest.actions.agentTools },
      null, 2
    );

    appendMessage(
      "agent",
      "Commander (Browser Runtime Ready)",
      "Loaded " + primary.name + " from ./agent-manifest.json and " + primary.hocon + ". Click a sample mission above or type your own engineering request. Switch to BYOK Inference to run with your own Mozilla Otari, Anthropic Claude, or OpenAI key."
    );
  } catch (err) {
    badge.className = "badge badge-block";
    badge.textContent = "Manifest Error";
    appendMessage("agent", "Boot Error", String(err.message || err));
  }

  updateProviderLabel();
  document.getElementById("provider-select").value = inferenceConfig.provider;
  document.getElementById("base-url-input").value = inferenceConfig.baseUrl || "";
  document.getElementById("model-input").value = inferenceConfig.model || "";
  document.getElementById("api-key-input").value = inferenceConfig.apiKey || "";
}

document.addEventListener("DOMContentLoaded", () => {
  boot();

  document.getElementById("mission-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("mission-input");
    const val = input.value.trim();
    if (!val) return;
    input.value = "";
    runPrompt(val);
  });

  document.getElementById("export-btn").addEventListener("click", () => runPrompt("Export an After-Action Report"));
  document.getElementById("reset-btn").addEventListener("click", () => runPrompt("Reset the mission board"));

  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(b => { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
      document.querySelectorAll(".tab-content").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    });
  });

  const providerDefaults = {
    demo: { baseUrl: "https://api.otari.ai/api/v1", model: "agent-army-demo-v1" },
    otari: { baseUrl: "https://api.otari.ai/api/v1", model: "alibaba/qwen3.8-flash" },
    anthropic: { baseUrl: "https://api.anthropic.com/v1/messages", model: "claude-sonnet-4-20250514" },
    openai: { baseUrl: "https://api.openai.com/v1/chat/completions", model: "gpt-4o-mini" }
  };
  document.getElementById("provider-select").addEventListener("change", (e) => {
    const d = providerDefaults[e.target.value];
    if (d) {
      document.getElementById("base-url-input").value = d.baseUrl;
      document.getElementById("model-input").value = d.model;
    }
  });

  document.getElementById("byok-form").addEventListener("submit", (e) => {
    e.preventDefault();
    saveInferenceConfig({
      provider: document.getElementById("provider-select").value,
      baseUrl: document.getElementById("base-url-input").value.trim(),
      model: document.getElementById("model-input").value.trim(),
      apiKey: document.getElementById("api-key-input").value.trim()
    });
    document.getElementById("byok-status").textContent = "Saved in browser sessionStorage.";
  });

  document.getElementById("clear-key-btn").addEventListener("click", () => {
    document.getElementById("api-key-input").value = "";
    document.getElementById("provider-select").value = "demo";
    saveInferenceConfig({ provider: "demo", baseUrl: "https://api.otari.ai/api/v1", model: "agent-army-demo-v1", apiKey: "" });
    document.getElementById("byok-status").textContent = "Key cleared; reverted to Demo mode.";
  });

  document.getElementById("peer-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const out = document.getElementById("peer-output");
    if (!runtime) return;
    out.textContent = "Requesting consent & loading peer manifest...";
    try {
      const peerUrl = document.getElementById("peer-url-input").value.trim();
      const peerNet = document.getElementById("peer-network-input").value.trim();
      const res = await runtime.loadPeerNetwork(peerUrl, peerNet);
      out.textContent = JSON.stringify({ status: res.status, origin: res.origin, network: res.networkEntry?.name, front_man: res.networkEntry?.front_man, tools: res.network?.tools?.length }, null, 2);
    } catch (err) {
      out.textContent = "Peer load failed (fail-closed): " + String(err.message || err);
    }
  });
});
