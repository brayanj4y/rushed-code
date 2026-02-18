import { describe, it, expect } from "vitest";
import { AgentRegistry } from "../src/orchestrator/AgentRegistry.js";
import { ExplainerAgent } from "../src/agents/ExplainerAgent.js";
import { CodeReaderAgent } from "../src/agents/CodeReaderAgent.js";
import { IntentClassifier } from "../src/orchestrator/IntentClassifier.js";

describe("AgentRegistry", () => {
    it("should register and retrieve agents", () => {
        const registry = new AgentRegistry();
        const explainer = new ExplainerAgent();
        registry.register(explainer);

        expect(registry.get("Explainer")).toBe(explainer);
        expect(registry.getAll()).toHaveLength(1);
    });
});

describe("ExplainerAgent", () => {
    it("should have correct name and system prompt", () => {
        const agent = new ExplainerAgent();
        expect(agent.name).toBe("Explainer");
        expect(agent.systemPrompt).toContain("helpful coding assistant");
    });
});

describe("CodeReaderAgent", () => {
    it("should have tools", () => {
        const agent = new CodeReaderAgent();
        expect(agent.tools).toBeDefined();
        expect(agent.tools.length).toBeGreaterThan(0);
        expect(agent.tools[0].name).toBe("read_file");
    });
});
