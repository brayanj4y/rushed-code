import { BaseAgent } from "./BaseAgent.js";

export class ExplainerAgent extends BaseAgent {
    name = "Explainer";
    systemPrompt = "You are a helpful coding assistant. Explain concepts clearly.";
    tools = [];

    constructor() {
        super();
    }

    async executeTool(name: string, input: any): Promise<string> {
        throw new Error(`Tool ${name} not found`);
    }
}
