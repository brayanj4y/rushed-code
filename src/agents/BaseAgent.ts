import { Anthropic } from "@anthropic-ai/sdk";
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

    abstract executeTool(name: string, input: any): Promise<string>;

    async *run(input: AgentInput): AsyncGenerator<AgentChunk> {
        logger.info(`Agent ${this.name} starting run`);

        try {
            const messages = [...input.messages];
            let isRunning = true;

            while (isRunning) {
                const stream = this.client.stream(
                    messages,
                    this.systemPrompt,
                    this.tools.length > 0 ? this.tools : undefined
                );

                const toolCalls: Map<string, { id: string; name: string; input: string }> = new Map();
                let fullResponse = "";

                for await (const event of stream) {
                    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
                        fullResponse += event.delta.text;
                        yield { type: 'text', content: event.delta.text };
                    } else if (event.type === 'content_block_start' && event.content_block.type === 'tool_use') {
                        const call = {
                            id: event.content_block.id,
                            name: event.content_block.name,
                            input: ""
                        };
                        toolCalls.set(event.index.toString(), call);
                        yield {
                            type: 'tool_use',
                            name: call.name,
                            id: call.id,
                            input: {}
                        };
                    } else if (event.type === 'content_block_delta' && event.delta.type === 'input_json_delta') {
                        const call = toolCalls.get(event.index.toString());
                        if (call) {
                            call.input += event.delta.partial_json;
                            yield { type: 'tool_use', content: event.delta.partial_json, id: 'delta' };
                        }
                    } else if (event.type === 'message_stop') {
                        // Handled outside the loop
                    }
                }

                // Construct the assistant's message for context
                const assistantMessage: Anthropic.MessageParam = {
                    role: 'assistant',
                    content: []
                };

                if (fullResponse) {
                    (assistantMessage.content as any).push({ type: 'text', text: fullResponse });
                }

                if (toolCalls.size > 0) {
                    const toolResults: Anthropic.ToolResultBlockParam[] = [];
                    for (const call of toolCalls.values()) {
                        const toolInput = JSON.parse(call.input || "{}");
                        (assistantMessage.content as any).push({
                            type: 'tool_use',
                            id: call.id,
                            name: call.name,
                            input: toolInput
                        });

                        // Execute tool
                        logger.info(`Agent ${this.name} executing tool ${call.name}`);
                        try {
                            const result = await this.executeTool(call.name, toolInput);
                            yield { type: 'tool_result', name: call.name, content: result, id: call.id };

                            toolResults.push({
                                type: 'tool_result',
                                tool_use_id: call.id,
                                content: result
                            });
                        } catch (error: any) {
                            const errorMsg = `Error executing tool: ${error.message}`;
                            yield { type: 'error', content: errorMsg };
                            toolResults.push({
                                type: 'tool_result',
                                tool_use_id: call.id,
                                content: errorMsg,
                                is_error: true
                            });
                        }
                    }

                    messages.push(assistantMessage);
                    messages.push({
                        role: 'user',
                        content: toolResults
                    });
                    // Continue loop to get LLM's reaction to tool result(s)
                } else {
                    // No tool calls, we are done
                    isRunning = false;
                    yield { type: 'done' };
                }
            }
        } catch (error: any) {
            logger.error(`Agent ${this.name} failed`, error);
            yield { type: "error", content: error.message };
        }
    }
}
