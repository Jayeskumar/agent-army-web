/**
 * Agent Army Web — Grounded Page-Local Site Actions (MVP Profile 0.3)
 * Adapted from Jayeskumar/agent_army (https://github.com/Jayeskumar/agent_army).
 */

export const AGENT_ARMY_ROSTER = [
  { name: "commander", title: "Commander", division: "command", mode: "front_man", summary: "Plans missions dynamically and dispatches specialist divisions." },
  { name: "product_strategist", title: "Product Strategist", division: "sdlc_strategy", mode: "read", summary: "Produces requirements with scope, non-goals, and Given/When/Then acceptance criteria." },
  { name: "architect", title: "Software Architect", division: "sdlc_strategy", mode: "read_write", summary: "Produces system design, interfaces, trade-offs, and ADRs." },
  { name: "tech_lead", title: "Tech Lead", division: "sdlc_strategy", mode: "read", summary: "Converts requirements & design into an executable step-by-step plan." },
  { name: "developer", title: "Software Engineer", division: "sdlc_engineering", mode: "read_write", summary: "Implements production code and unit tests matching repository style." },
  { name: "frontend_engineer", title: "Frontend Engineer", division: "sdlc_engineering", mode: "read_write", summary: "Builds accessible, responsive browser UIs and component state." },
  { name: "data_engineer", title: "Data Engineer", division: "sdlc_engineering", mode: "read_write", summary: "Designs schemas, migrations, and data pipelines." },
  { name: "refactorer", title: "Refactoring Specialist", division: "sdlc_engineering", mode: "read_write", summary: "Simplifies complex modules while preserving behavior." },
  { name: "bug_hunter", title: "Bug Hunter", division: "sdlc_engineering", mode: "read_write", summary: "Isolates root causes and writes minimal regression tests." },
  { name: "code_reviewer", title: "Code Reviewer", division: "sdlc_quality", mode: "read", summary: "Audits changes for correctness, edge cases, and blocking defects." },
  { name: "test_engineer", title: "Test Engineer", division: "sdlc_quality", mode: "read_write", summary: "Designs unit, integration, boundary, and regression test matrices." },
  { name: "qa_validator", title: "QA Validator", division: "sdlc_quality", mode: "read", summary: "Verifies acceptance criteria end-to-end before release." },
  { name: "performance_analyst", title: "Performance Analyst", division: "sdlc_quality", mode: "read", summary: "Profiles latency, memory, and query bottlenecks." },
  { name: "security_auditor", title: "Security Auditor", division: "sdlc_security", mode: "read", summary: "Audits OWASP Top 10, auth/crypto, injection, and trust boundaries." },
  { name: "dependency_auditor", title: "Dependency Auditor", division: "sdlc_security", mode: "read", summary: "Checks supply-chain risk, licenses, and vulnerable packages." },
  { name: "threat_modeler", title: "Threat Modeler", division: "sdlc_security", mode: "read", summary: "Maps trust boundaries, attack surfaces, and mitigations." },
  { name: "devops_engineer", title: "DevOps Engineer", division: "sdlc_operations", mode: "read_write", summary: "Builds CI/CD workflows, containers, and IaC." },
  { name: "release_manager", title: "Release Manager", division: "sdlc_operations", mode: "read", summary: "Plans staged rollouts, feature flags, and rollback triggers." },
  { name: "incident_responder", title: "Incident Responder", division: "sdlc_operations", mode: "read", summary: "Coordinates triage, mitigation, and postmortems." },
  { name: "observability_engineer", title: "Observability Engineer", division: "sdlc_operations", mode: "read_write", summary: "Adds structured logs, metrics, and distributed traces." },
  { name: "docs_writer", title: "Technical Writer", division: "sdlc_knowledge", mode: "read_write", summary: "Writes clear developer docs, guides, and changelogs." },
  { name: "api_documenter", title: "API Documenter", division: "sdlc_knowledge", mode: "read_write", summary: "Documents OpenAPI schemas, endpoints, and examples." },
  { name: "onboarding_guide", title: "Onboarding Guide", division: "sdlc_knowledge", mode: "read_write", summary: "Creates contributor quickstarts and architecture walkthroughs." },
  { name: "issue_triager", title: "Issue Triager", division: "sdlc_maintenance", mode: "read", summary: "Classifies, deduplicates, and prioritizes incoming issues." },
  { name: "tech_debt_scout", title: "Tech Debt Scout", division: "sdlc_maintenance", mode: "read", summary: "Identifies maintainability hotspots and prioritized cleanup." }
];

export const AGENT_ARMY_PIPELINES = {
  feature: {
    name: "feature",
    description: "End-to-end feature delivery with design, implementation, tests, security, and review quality gate.",
    stages: ["product_strategist", "architect", "tech_lead", "developer", "test_engineer", "code_reviewer", "security_auditor"],
    quality_gate: true
  },
  bugfix: {
    name: "bugfix",
    description: "Root-cause isolation, minimal fix, regression test, and review gate.",
    stages: ["bug_hunter", "developer", "test_engineer", "code_reviewer"],
    quality_gate: true
  },
  review: {
    name: "review",
    description: "Parallel quality and security review of a pull request or design.",
    stages: ["code_reviewer", "security_auditor", "test_engineer"],
    quality_gate: true
  },
  security: {
    name: "security",
    description: "Deep threat modeling, dependency check, and OWASP security audit.",
    stages: ["threat_modeler", "security_auditor", "dependency_auditor"],
    quality_gate: true
  },
  audit: {
    name: "audit",
    description: "Full codebase health audit synthesized into a now/next/later roadmap.",
    stages: ["architect", "security_auditor", "performance_analyst", "tech_debt_scout", "tech_lead"],
    quality_gate: false
  },
  release: {
    name: "release",
    description: "Release readiness verification, rollout plan, and rollback checklist.",
    stages: ["qa_validator", "security_auditor", "release_manager", "docs_writer"],
    quality_gate: true
  }
};

export function createMissionState() {
  return {
    missionId: "mission-" + Math.random().toString(36).slice(2, 8),
    title: "No active mission yet",
    pipeline: "feature",
    artifacts: [],
    qualityGate: null,
    updatedAt: new Date().toISOString()
  };
}

export function createSiteActions(stateRef) {
  const getState = () => stateRef.current;

  return {
    list_roster: {
      name: "list_roster",
      effect: "read",
      description: "Returns the Agent Army SDLC specialist roster, optionally filtered by division.",
      parameters: { type: "object", properties: { division: { type: "string" } } },
      async handler(args = {}) {
        const div = args.division ? String(args.division).trim().toLowerCase() : "";
        const filtered = div
          ? AGENT_ARMY_ROSTER.filter(a => a.division.toLowerCase().includes(div))
          : AGENT_ARMY_ROSTER;
        const divisions = [...new Set(AGENT_ARMY_ROSTER.map(a => a.division))];
        return { ok: true, total_agents: AGENT_ARMY_ROSTER.length, matched: filtered.length, divisions, agents: filtered };
      }
    },

    inspect_pipeline: {
      name: "inspect_pipeline",
      effect: "read",
      description: "Returns stage definitions and quality-gate configuration for an Agent Army SDLC pipeline (or lists all pipelines).",
      parameters: { type: "object", properties: { pipeline: { type: "string" } } },
      async handler(args = {}) {
        const name = args.pipeline ? String(args.pipeline).trim().toLowerCase() : "";
        if (!name) return { ok: true, pipelines: Object.values(AGENT_ARMY_PIPELINES) };
        const found = AGENT_ARMY_PIPELINES[name];
        if (!found) {
          return { ok: false, reason: "Unknown pipeline: " + name + ". Available: " + Object.keys(AGENT_ARMY_PIPELINES).join(", ") };
        }
        return { ok: true, pipeline: found };
      }
    },

    run_quality_gate: {
      name: "run_quality_gate",
      effect: "undoable",
      description: "Evaluates blocking review/security findings and test coverage on the current mission board, recording an Agent Army CI exit code (0 = PASS, 2 = BLOCKED).",
      parameters: {
        type: "object",
        properties: {
          blocking_findings: { type: "number" },
          tests_defined: { type: "boolean" },
          security_checked: { type: "boolean" },
          summary: { type: "string" }
        },
        required: ["blocking_findings", "tests_defined", "security_checked"]
      },
      async handler(args = {}) {
        const blocking = Number(args.blocking_findings ?? 0);
        const testsOk = Boolean(args.tests_defined);
        const secOk = Boolean(args.security_checked);
        const passed = blocking === 0 && testsOk && secOk;
        const exitCode = passed ? 0 : 2;
        const verdict = {
          exit_code: exitCode,
          status: passed ? "PASSED" : "BLOCKED_BY_QUALITY_GATE",
          blocking_findings: blocking,
          tests_defined: testsOk,
          security_checked: secOk,
          summary: args.summary || (passed
            ? "All checks passed: 0 blocking findings, tests defined, security audited."
            : "Blocked by quality gate: resolve blocking findings or missing test/security checks before release."),
          evaluated_at: new Date().toISOString()
        };
        const st = getState();
        st.qualityGate = verdict;
        st.updatedAt = verdict.evaluated_at;
        return { ok: true, ...verdict };
      }
    },

    export_after_action_report: {
      name: "export_after_action_report",
      effect: "read",
      description: "Builds a structured Markdown After-Action Report (matching army report) from the current mission board.",
      parameters: { type: "object", properties: {} },
      async handler() {
        const st = getState();
        const gateLine = st.qualityGate
          ? "**" + st.qualityGate.status + "** (exit code " + st.qualityGate.exit_code + ") — " + st.qualityGate.summary
          : "Not evaluated yet";
        const artifactSections = st.artifacts.length
          ? st.artifacts.map((a, i) => "### " + (i + 1) + ". " + a.artifact + " (" + a.agent + ")\n\n" + a.content).join("\n\n")
          : "_No specialist artifacts recorded yet. Run a mission first._";
        const markdown = [
          "# Agent Army — After-Action Report",
          "- **Mission ID:** " + st.missionId,
          "- **Objective:** " + st.title,
          "- **Pipeline:** " + st.pipeline,
          "- **Quality Gate:** " + gateLine,
          "- **Generated:** " + new Date().toISOString(),
          "",
          "## Specialist Artifacts (" + st.artifacts.length + ")",
          "",
          artifactSections
        ].join("\n");
        return {
          ok: true,
          mission_id: st.missionId,
          artifact_count: st.artifacts.length,
          exit_code: st.qualityGate ? st.qualityGate.exit_code : null,
          markdown
        };
      }
    },

    reset_mission_board: {
      name: "reset_mission_board",
      effect: "irreversible",
      description: "Clears all recorded specialist artifacts and quality-gate verdicts from the current mission board. Requires explicit visitor confirmation.",
      parameters: { type: "object", properties: { reason: { type: "string" } } },
      async handler(args = {}) {
        const fresh = createMissionState();
        stateRef.current = fresh;
        return {
          ok: true,
          reset: true,
          new_mission_id: fresh.missionId,
          reason: args.reason || "Visitor confirmed mission board reset."
        };
      }
    }
  };
}
