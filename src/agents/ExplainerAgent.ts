import { BaseAgent, AgentInput } from "./BaseAgent.js";
import { AnthropicClient } from "../llm/AnthropicClient.js";

export class ExplainerAgent extends BaseAgent {
    name = "Explainer";
    systemPrompt = "You are a helpful coding assistant. Explain concepts clearly.";
    tools = [];

    constructor() {
        super();
    }
}
