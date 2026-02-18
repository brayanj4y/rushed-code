import Anthropic from "@anthropic-ai/sdk";
import { Config } from "../config/config.js";
import { logger } from "../config/logger.js";

export class AnthropicClient {
    private client: Anthropic;
    private model: string;

    constructor() {
        this.client = new Anthropic({
            apiKey: Config.ANTHROPIC_API_KEY,
        });
        this.model = Config.MODEL;
    }

    async *stream(
        messages: Anthropic.MessageParam[],
        systemPrompt: string,
        tools?: Anthropic.Tool[]
    ): AsyncGenerator<Anthropic.MessageStreamEvent> {
        try {
            const stream = this.client.messages.stream({
                model: this.model,
                max_tokens: Config.MAX_TOKENS,
                system: systemPrompt,
                messages,
                tools,
                tool_choice: tools ? { type: "auto" } : undefined,
            });

            for await (const event of stream) {
                yield event;
            }
        } catch (error) {
            logger.error("Error in AnthropicClient stream:", error);
            throw error;
        }
    }
}
