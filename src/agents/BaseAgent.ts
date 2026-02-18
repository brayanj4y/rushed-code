import { Anthropic } from "@anthropic-ai/sdk";
import pRetry from "p-retry";
import { logger } from "../config/logger.js";
import { AnthropicClient } from "../llm/AnthropicClient.js";

export interface AgentInput {
    messages: Anthropic.MessageParam[];
}

export interface AgentChunk {
    type: "text" | "tool_use" | "tool_result" | "error" | "done";
    content?: string;
    name?: string;
    id?: string;
    input?: any;
}

export abstract class BaseAgent {
    abstract name: string;
    abstract systemPrompt: string;
    abstract tools: Anthropic.Tool[];

    protected client: AnthropicClient;

    constructor() {
        this.client = new AnthropicClient();
    }

    async *run(input: AgentInput): AsyncGenerator<AgentChunk> {
        logger.info(`Agent ${this.name} starting run`);

        try {
            yield* this.executeWithRetry(input);
        } catch (error: any) {
            logger.error(`Agent ${this.name} failed`, error);
            yield { type: "error", content: error.message };
        }
    }

    private async *executeWithRetry(input: AgentInput): AsyncGenerator<AgentChunk> {
        // We can't easily retry a generator, so we retry the logic that sets it up
        // But since we are streaming, retrying usually happens at the Orchestrator level
        // This method proxies the stream from AnthropicClient

        // For now, we simply proxy the stream. 
        // Real retry logic for streaming is complex (need to buffer or restart).
        // Orchestrator will handle task-level retries.

        const stream = this.client.stream(
            input.messages,
            this.systemPrompt,
            this.tools.length > 0 ? this.tools : undefined
        );

        for await (const event of stream) {
            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
                yield { type: 'text', content: event.delta.text };
            } else if (event.type === 'content_block_start' && event.content_block.type === 'tool_use') {
                yield {
                    type: 'tool_use',
                    name: event.content_block.name,
                    id: event.content_block.id,
                    input: {} // Input builds up in deltas
                };
            } else if (event.type === 'content_block_delta' && event.delta.type === 'input_json_delta') {
                // We need to handle JSON delta accumulation in the Orchestrator or here.
                // For simplicity, let's yield raw chunks and let Orchestrator assemble?
                // Or better, let's assemble here if we want a clean interface.
                // To keep it "blazing fast", we yield small chunks.
                yield { type: 'tool_use', content: event.delta.partial_json, id: 'delta' }; // flagging as delta
            } else if (event.type === 'message_stop') {
                yield { type: 'done' };
            }
        }
    }
}
