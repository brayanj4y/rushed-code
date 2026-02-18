import { BaseAgent } from "./BaseAgent.js";
import Anthropic from "@anthropic-ai/sdk";

export interface PlanStep {
    agent: string;
    instruction: string;
}

export class PlannerAgent extends BaseAgent {
    name = "Planner";
    systemPrompt = `You are a Planner Agent. Your job is to decompose complex user requests into a sequence of actionable steps for other agents.
    
    Available Agents:
    - CodeReader: Read/list files.
    - CodeWriter: Write/edit code.
    - Shell: Run commands (npm, git, etc.).
    - Search: Search code.
    - Test: Run tests.
    - Debug: Analyze logs.
    - Explainer: Explain things.
    
    When you receive a request, analyze it and create a plan using the 'submit_plan' tool.
    Do NOT execute the steps yourself. Just plan them.
    If the request is simple and can be handled by a single agent immediately, just plan that single step.
    `;

    public latestPlan: PlanStep[] | null = null;

    tools: Anthropic.Tool[] = [
        {
            name: "submit_plan",
            description: "Submit a plan containing a list of steps to be executed.",
            input_schema: {
                type: "object",
                properties: {
                    steps: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                agent: { type: "string", description: "The name of the agent to execute this step" },
                                instruction: { type: "string", description: "The instruction for the agent" }
                            },
                            required: ["agent", "instruction"]
                        }
                    }
                },
                required: ["steps"]
            }
        }
    ];

    constructor() {
        super();
    }

    async executeTool(name: string, input: any): Promise<string> {
        if (name === "submit_plan") {
            this.latestPlan = input.steps;
            return "Plan submitted successfully.";
        }
        throw new Error(`Tool ${name} not found`);
    }
}
