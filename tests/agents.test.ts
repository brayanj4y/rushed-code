import { describe, it, expect, vi } from "vitest";
import { AgentRegistry } from "../src/orchestrator/AgentRegistry.js";
import { ExplainerAgent } from "../src/agents/ExplainerAgent.js";
import { CodeReaderAgent } from "../src/agents/CodeReaderAgent.js";
import { BaseAgent, AgentChunk } from "../src/agents/BaseAgent.js";

// Mock AnthropicClient
vi.mock("../src/llm/AnthropicClient.js", () => {
    return {
        AnthropicClient: vi.fn().mockImplementation(() => {
            return {
                stream: vi.fn().mockImplementation(async function* (messages, system, tools) {
                    // Simple mock streaming logic
                    // First time, return two tool calls
                    if (tools && tools.length > 0 && messages.length === 1) {
                        yield {
                            type: 'content_block_start',
                            index: 0,
                            content_block: { type: 'tool_use', id: 'call_1', name: tools[0].name }
                        };
                        yield {
                            type: 'content_block_delta',
                            index: 0,
                            delta: { type: 'input_json_delta', partial_json: '{"path": "test1.txt"}' }
                        };
                        yield {
                            type: 'content_block_start',
                            index: 1,
                            content_block: { type: 'tool_use', id: 'call_2', name: tools[0].name }
                        };
                        yield {
                            type: 'content_block_delta',
                            index: 1,
                            delta: { type: 'input_json_delta', partial_json: '{"path": "test2.txt"}' }
                        };
                        yield { type: 'message_stop' };
                    } else {
                        // Second time (after tool result), just return text
                        yield {
                            type: 'content_block_delta',
                            index: 0,
                            delta: { type: 'text_delta', text: 'Both tools executed successfully' }
                        };
                        yield { type: 'message_stop' };
                    }
                })
            };
        })
    };
});

describe("AgentRegistry", () => {
    it("should register and retrieve agents", () => {
        const registry = new AgentRegistry();
        const explainer = new ExplainerAgent();
        registry.register(explainer);

        expect(registry.get("Explainer")).toBe(explainer);
        expect(registry.getAll()).toHaveLength(1);
    });
});

describe("BaseAgent Tool Loop", () => {
    it("should handle multi-tool execution loop", async () => {
        const agent = new CodeReaderAgent();
        // Mock executeTool
        const executeToolSpy = vi.spyOn(agent, 'executeTool').mockResolvedValue("Mocked tool result");

        const chunks: AgentChunk[] = [];
        for await (const chunk of agent.run({ messages: [{ role: 'user', content: 'read test1.txt and test2.txt' }] })) {
            chunks.push(chunk);
        }

        expect(executeToolSpy).toHaveBeenCalledWith("read_file", { path: "test1.txt" });
        expect(executeToolSpy).toHaveBeenCalledWith("read_file", { path: "test2.txt" });
        expect(chunks).toContainEqual(expect.objectContaining({ type: 'tool_result', id: 'call_1', content: "Mocked tool result" }));
        expect(chunks).toContainEqual(expect.objectContaining({ type: 'tool_result', id: 'call_2', content: "Mocked tool result" }));
        expect(chunks).toContainEqual(expect.objectContaining({ type: 'text', content: "Both tools executed successfully" }));
        expect(chunks).toContainEqual(expect.objectContaining({ type: 'done' }));
    });
});
