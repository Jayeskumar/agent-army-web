#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateManifest, validateNetworkDefinition } from "../public/runtime/runtime.js";

async function loadJson(target, relPath) {
  if (/^https?:\/\//i.test(target)) {
    const base = target.endsWith("/") ? target : target + "/";
    const url = new URL(relPath.replace(/^\.\//, ""), base).toString();
    const res = await fetch(url);
    const cors = res.headers.get("access-control-allow-origin");
    if (!res.ok) throw new Error("HTTP " + res.status + " fetching " + url);
    return { data: await res.json(), cors, source: url };
  }
  const fullPath = path.resolve(target, relPath);
  const raw = await fs.readFile(fullPath, "utf8");
  return { data: JSON.parse(raw), cors: null, source: fullPath };
}

export async function validateSite(target) {
  const checks = [];
  const isHttp = /^https?:\/\//i.test(target);

  const manifestRes = await loadJson(target, "agent-manifest.json");
  const mv = validateManifest(manifestRes.data);
  checks.push({ check: "agent-manifest.json schema", ok: mv.valid, details: mv.errors });
  if (isHttp) {
    checks.push({
      check: "agent-manifest.json CORS header",
      ok: Boolean(manifestRes.cors),
      details: manifestRes.cors ? ["ACAO: " + manifestRes.cors] : ["Missing Access-Control-Allow-Origin header"]
    });
  }

  for (const net of manifestRes.data.networks || []) {
    const netRes = await loadJson(target, net.hocon);
    const nv = validateNetworkDefinition(netRes.data, net.front_man);
    checks.push({
      check: "network " + net.name + " (" + net.hocon + ") schema",
      ok: nv.valid,
      details: nv.errors.length ? nv.errors : [netRes.data.tools.length + " agents/tools, front_man=" + net.front_man]
    });
    if (isHttp) {
      checks.push({
        check: "network " + net.name + " CORS header",
        ok: Boolean(netRes.cors),
        details: netRes.cors ? ["ACAO: " + netRes.cors] : ["Missing Access-Control-Allow-Origin header"]
      });
    }
  }

  const linksRes = await loadJson(target, "links.json");
  const linksOk = linksRes.data && linksRes.data.version === 1 && typeof linksRes.data.networks === "object";
  checks.push({
    check: "links.json peer-link map",
    ok: Boolean(linksOk),
    details: linksOk ? ["version=1"] : ["Expected { version: 1, networks: {...} }"]
  });

  return { target, allPassed: checks.every(c => c.ok), checks };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const target = process.argv[2] || "./public";
  const report = await validateSite(target);
  console.log("Open Agentic Web MVP 0.3 Validation — " + report.target);
  for (const c of report.checks) {
    console.log("  [" + (c.ok ? "PASS" : "FAIL") + "] " + c.check + (c.details?.length ? " — " + c.details.join("; ") : ""));
  }
  process.exit(report.allPassed ? 0 : 1);
}
