import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AgenticWebRuntime, validateManifest, validateNetworkDefinition, expandInstructions, filterPrivateContext } from "../public/runtime/runtime.js";
import { createMissionState, createSiteActions } from "../public/site-actions.js";
import { createStaticServer } from "../server.mjs";
import { validateSite } from "../tools/validate-oaw.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "../public");

async function loadLocalArtifacts() {
  const manifest = JSON.parse(await fs.readFile(path.join(PUBLIC_DIR, "agent-manifest.json"), "utf8"));
  const network = JSON.parse(await fs.readFile(path.join(PUBLIC_DIR, "agent_army_sdlc.network.json"), "utf8"));
  const links = JSON.parse(await fs.readFile(path.join(PUBLIC_DIR, "links.json"), "utf8"));
  return { manifest, network, links };
}

test("MVP 0.3 static artifacts pass schema validation", async () => {
  const report = await validateSite(PUBLIC_DIR);
  assert.equal(report.allPassed, true, JSON.stringify(report.checks));
  const { manifest, network } = await loadLocalArtifacts();
  assert.equal(validateManifest(manifest).valid, true);
  assert.equal(validateNetworkDefinition(network, "commander").valid, true);
  assert.equal(expandInstructions("Hello {site_name}", network.commondefs.replacement_strings), "Hello Agent Army Web");
});

test("Private context filtering is deny-by-default", () => {
  const leaked = { apiKey: "secret", userEmail: "a@b.com", publicTag: "sdlc" };
  assert.deepEqual(filterPrivateContext(leaked, []), {});
  assert.deepEqual(filterPrivateContext(leaked, ["publicTag"]), { publicTag: "sdlc" });
});

test("Commander runs feature mission in offline Demo mode and passes Quality Gate (exit 0)", async () => {
  const { manifest, network, links } = await loadLocalArtifacts();
  const stateRef = { current: createMissionState() };
  const rt = new AgenticWebRuntime({ manifest, network, links, siteActions: createSiteActions(stateRef) });
  const res = await rt.runMission("Plan HMAC webhook signature verification", { missionStateRef: stateRef });
  assert.equal(res.mode, "demo");
  assert.equal(res.exitCode, 0);
  assert.ok(res.artifacts.length >= 4);
  assert.equal(stateRef.current.qualityGate.status, "PASSED");

  const reportRes = await rt.runMission("Export After-Action Report", { missionStateRef: stateRef });
  assert.match(reportRes.reply, /Agent Army — After-Action Report/);
});

test("Irreversible site action requires explicit visitor confirmation", async () => {
  const { manifest, network, links } = await loadLocalArtifacts();
  const stateRef = { current: createMissionState() };
  stateRef.current.artifacts.push({ agent: "architect", artifact: "design", content: "keep me" });
  const rt = new AgenticWebRuntime({
    manifest, network, links,
    siteActions: createSiteActions(stateRef),
    confirmAction: async () => false
  });
  const declined = await rt.runMission("Reset the mission board", { missionStateRef: stateRef });
  assert.match(declined.reply, /cancelled/i);
  assert.equal(stateRef.current.artifacts.length, 1);
});

test("Live HTTP static server serves CORS-enabled artifacts and peer loader validates exact network", async () => {
  const server = createStaticServer(PUBLIC_DIR);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = "http://127.0.0.1:" + port;
  try {
    const liveValidation = await validateSite(baseUrl);
    assert.equal(liveValidation.allPassed, true, JSON.stringify(liveValidation.checks));

    const { manifest, network, links } = await loadLocalArtifacts();
    const rt = new AgenticWebRuntime({ manifest, network, links, confirmPeerCall: async () => true });
    const peer = await rt.loadPeerNetwork(baseUrl, "agent_army_sdlc");
    assert.equal(peer.status, "loaded");
    assert.equal(peer.networkEntry.front_man, "commander");

    await assert.rejects(() => rt.loadPeerNetwork(baseUrl, "nonexistent_network"), /exact network/);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
