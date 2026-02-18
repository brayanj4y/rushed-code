import { BaseAgent } from "./BaseAgent.js";
import { promises as fs } from "fs";
import path from "path";
import { glob } from "glob";
import { logger } from "../config/logger.js";
import Anthropic from "@anthropic-ai/sdk";

export class CodeReaderAgent extends BaseAgent {
    name = "CodeReader";
    systemPrompt = "You are a code reader. specific files or search for files to read.";

    tools: Anthropic.Tool[] = [
        {
            name: "read_file",
            description: "Read the contents of a file. Use absolute paths or relative to project root.",
            input_schema: {
                type: "object",
                properties: {
                    path: { type: "string", description: "Path to the file" }
                },
                required: ["path"]
            }
        },
        {
            name: "list_files",
            description: "List files in the project matching a pattern.",
            input_schema: {
                type: "object",
                properties: {
                    pattern: { type: "string", description: "Glob pattern (e.g. 'src/**/*.ts')" }
                },
                required: ["pattern"]
            }
        }
    ];

    constructor() {
        super();
    }

    async executeTool(name: string, input: any): Promise<string> {
        if (name === "read_file") {
            return this.readFile(input.path);
        } else if (name === "list_files") {
            return this.listFiles(input.pattern);
        }
        throw new Error(`Tool ${name} not found`);
    }

    private async readFile(filePath: string): Promise<string> {
        try {
            const content = await fs.readFile(filePath, "utf-8");
            return content;
        } catch (error: any) {
            return `Error reading file ${filePath}: ${error.message}`;
        }
    }

    private async listFiles(pattern: string): Promise<string> {
        try {
            const files = await glob(pattern, { ignore: "node_modules/**" });
            return files.join("\n");
        } catch (error: any) {
            return `Error listing files: ${error.message}`;
        }
    }
}
