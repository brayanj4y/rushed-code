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
    | "Context";

export class IntentClassifier {
    private client: AnthropicClient;

    constructor() {
        this.client = new AnthropicClient();
    }

    async classify(userInput: string, projectContext: string): Promise<{ agent: AgentType; confidence: number; reasoning: string }> {
        const systemPrompt = `
      You are the Intent Classifier for a coding assistant.
      Your job is to route the user's request to the MOST appropriate specialized agent.
      
      Agents:
      - CodeReader: Reads, parses, and indexes files. Use when user asks about file contents or structure.
      - CodeWriter: Generates or refactors code. Use when user asks to write/edit code.
      - Explainer: Explains concepts or code. Use for "explain this", "how does X work".
      - Debug: Analyzes errors/logs. Use for "fix this error", "why is this failing".
      - Test: Runs or writes tests. Use for "run tests", "add unit tests".
      - Shell: Runs shell commands. Use for "ls", "git status", "install package".
      - Search: Searches codebase. Use for "find usages", "search for X".
      - Context: Manages context. Use for "summarize context", "what do you know".

      Return a JSON object: { "agent": "AgentName", "confidence": 0.0-1.0, "reasoning": "string" }
    `;

        try {
            // Non-streaming call for classification (we need the full result to route)
            // Since AnthropicClient was designed for streaming, we'll collect the stream.
            // Ideally we should add a non-streaming method to AnthropicClient or just accumulate here.

            const messages = [{ role: 'user', content: `Project Context: ${projectContext}\n\nUser Request: ${userInput}` }];
            // Type assertion because we are using the streaming client but just collecting it
            // Actually let's just use the stream and concatenate the text.

            let fullResponse = "";
            // casting to any because of message type mismatch in my head vs reality, but let's trust the type
            const stream = this.client.stream(messages as any, systemPrompt); // TODO: fix types

            for await (const event of stream) {
                if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
                    fullResponse += event.delta.text;
                }
            }

            // Quick JSON parse hack
            // In production we should use tool use to force JSON, but for "blazing fast" maybe text is fine?
            // Actually tool use is more reliable. Let's try to parse the text first.
            // If it's not JSON, we might have a problem.

            // Let's optimize: use Tool Use to get structured output.
            // But `classify` needs to be fast.
            // Let's stick to JSON parsing from text for now with a simple regex or try/catch.

            const jsonMatch = fullResponse.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }

            throw new Error("Could not parse classification result");

        } catch (error) {
            logger.error("Intent Classification failed", error);
            // Fallback
            return { agent: "Explainer", confidence: 0, reasoning: "Fallback due to error" };
        }
    }
}
