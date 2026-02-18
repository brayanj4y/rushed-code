import { BaseAgent } from "./BaseAgent.js";
import { promises as fs } from "fs";
import path from "path";
import Anthropic from "@anthropic-ai/sdk";

export class CodeWriterAgent extends BaseAgent {
    name = "CodeWriter";
    systemPrompt = "You are a code writer. You can create and edit files.";

    tools: Anthropic.Tool[] = [
        {
            name: "write_file",
            description: "Write content to a file. Overwrites existing content.",
            input_schema: {
                type: "object",
                properties: {
                    path: { type: "string", description: "Path to the file" },
                    content: { type: "string", description: "Content to write" }
                },
                required: ["path", "content"]
            }
        }
    ];

    constructor() {
        super();
    }

    async executeTool(name: string, input: any): Promise<string> {
        if (name === "write_file") {
            return this.writeFile(input.path, input.content);
        }
        throw new Error(`Tool ${name} not found`);
    }

    private async writeFile(filePath: string, content: string): Promise<string> {
        try {
            await fs.mkdir(path.dirname(filePath), { recursive: true });
            await fs.writeFile(filePath, content, "utf-8");
            return `Successfully wrote to ${filePath}`;
        } catch (error: any) {
            return `Error writing file ${filePath}: ${error.message}`;
        }
    }
}
