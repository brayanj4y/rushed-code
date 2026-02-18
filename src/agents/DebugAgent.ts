import { BaseAgent } from "./BaseAgent.js";
import { promises as fs } from "fs";
import { logger } from "../config/logger.js";
import Anthropic from "@anthropic-ai/sdk";

export class DebugAgent extends BaseAgent {
    name = "Debug";
    systemPrompt = "You are a debugging expert. Analyze logs and stack traces to find errors.";

    tools: Anthropic.Tool[] = [
        {
            name: "read_logs",
            description: "Read the application logs.",
            input_schema: {
                type: "object",
                properties: {
                    lines: { type: "number", description: "Number of lines to read (default 50)" }
                },
            }
        }
    ];

    constructor() {
        super();
    }

    async executeTool(name: string, input: any): Promise<string> {
        if (name === "read_logs") {
            return this.readLogs(input.lines);
        }
        throw new Error(`Tool ${name} not found`);
    }

    private async readLogs(lines: number = 50): Promise<string> {
        try {
            const logFile = "combined.log"; // Defined in logger.ts
            const content = await fs.readFile(logFile, "utf-8");
            const logLines = content.split("\n");
            return logLines.slice(-lines).join("\n");
        } catch (error: any) {
            return `Error reading logs: ${error.message}`;
        }
    }
}
