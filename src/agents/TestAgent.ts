import { BaseAgent } from "./BaseAgent.js";
import { execaCommand } from "execa";
import Anthropic from "@anthropic-ai/sdk";

export class TestAgent extends BaseAgent {
    name = "Test";
    systemPrompt = "You are a testing expert. Run tests and interpret results.";

    tools: Anthropic.Tool[] = [
        {
            name: "run_tests",
            description: "Run tests using npm test or vitest.",
            input_schema: {
                type: "object",
                properties: {
                    filter: { type: "string", description: "Filter for test files or names" }
                },
            }
        }
    ];

    constructor() {
        super();
    }

    async executeTool(name: string, input: any): Promise<string> {
        if (name === "run_tests") {
            return this.runTests(input.filter);
        }
        throw new Error(`Tool ${name} not found`);
    }

    private async runTests(filter?: string): Promise<string> {
        try {
            const cmd = filter ? `npm test -- ${filter}` : `npm test`;
            const { stdout, stderr } = await execaCommand(cmd, { shell: true });
            return stdout + (stderr ? `\nSTDERR:\n${stderr}` : "");
        } catch (error: any) {
            return `Tests Failed:\n${error.stdout}\n${error.stderr}`;
        }
    }
}
