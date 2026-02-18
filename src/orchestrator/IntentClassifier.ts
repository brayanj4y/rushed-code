import { AnthropicClient } from "../llm/AnthropicClient.js";
import { logger } from "../config/logger.js";

export type AgentType =
    | "CodeReader"
    | "CodeWriter"
    | "Explainer"
    | "Debug"
    | "Test"
    | "Shell"
    | "Search"
    | "Context"
    | "Planner";

export interface ClassificationResult {
    agent: AgentType;
    confidence: number;
    reasoning: string;
}

export class IntentClassifier {
    private client: AnthropicClient;

    constructor() {
        this.client = new AnthropicClient();
    }

    async classify(userInput: string, projectContext: string, mode: "auto" | "planning" | "fast" = "auto"): Promise<ClassificationResult[]> {
        const systemPrompt = `
      You are the Intent Classifier for a coding assistant.
      Your job is to route the user's request to the MOST appropriate specialized agent(s).
      
      Current Mode: ${mode.toUpperCase()}

      Agents:
      - CodeReader: Reads, parses, and indexes files. Use when user asks about file contents or structure.
      - CodeWriter: Generates or refactors code. Use when user asks to write/edit code.
      - Explainer: Explains concepts or code. Use for "explain this", "how does X work".
      - Debug: Analyzes errors/logs. Use for "fix this error", "why is this failing".
      - Test: Runs or writes tests. Use for "run tests", "add unit tests".
      - Shell: Runs shell commands. Use for "ls", "git status", "install package".
      - Search: Searches codebase. Use for "find usages", "search for X".
      - Context: Manages context. Use for "summarize context", "what do you know".
      - Planner: Decompose complex tasks (Planning Mode only).

      Instructions:
      1. Analyze the User Request.
      2. If Mode is 'planning' OR (Mode is 'auto' AND request is complex/multi-step), route to 'Planner'.
      3. If Mode is 'fast' OR (Mode is 'auto' AND request is simple), route to specific agent(s).
      4. If multiple INDEPENDENT agents can work simultaneously (e.g. "Run tests and check logs"), return multiple agents.

      Return a JSON object with a "classification" key containing an array:
      {
        "classification": [
            { "agent": "AgentName", "confidence": 0.0-1.0, "reasoning": "string" }
        ]
      }
    `;

        try {
            const messages = [{ role: 'user', content: `Project Context: ${projectContext}\n\nUser Request: ${userInput}` }];
            let fullResponse = "";
            // casting to any because of message type mismatch in my head vs reality, but let's trust the type
            const stream = this.client.stream(messages as any, systemPrompt);

            for await (const event of stream) {
                if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
                    fullResponse += event.delta.text;
                }
            }

            const jsonMatch = fullResponse.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0]);
                if (parsed.classification && Array.isArray(parsed.classification)) {
                    return parsed.classification;
                }
                // Fallback for old format or single object
                if (parsed.agent) return [parsed];
            }

            throw new Error("Could not parse classification result");

        } catch (error) {
            logger.error("Intent Classification failed", error);
            // Fallback
            return [{ agent: "Explainer", confidence: 0, reasoning: "Fallback due to error" }];
        }
    }
}
