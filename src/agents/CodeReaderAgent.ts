import { BaseAgent } from "./BaseAgent.js";
import { ASTParser } from "../tools/ASTParser.js";
import { promises as fs } from "fs";
import path from "path";
import { glob } from "glob";
import Anthropic from "@anthropic-ai/sdk";

export class CodeReaderAgent extends BaseAgent {
    name = "CodeReader";
    systemPrompt = "You are a code reader. Use tools to read specific files or search for files to read.";
    private astParser = new ASTParser();

    tools: Anthropic.Tool[] = [
        {
            name: "read_file",
            description: "Read the contents of a file. Use absolute paths or relative to project root.",
            input_schema: {
                type: "object",
                properties: {
                    path: { type: "string", description: "Path to the file" },
                    start_line: { type: "number", description: "Start line (1-indexed)" },
                    end_line: { type: "number", description: "End line (1-indexed)" }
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
        },
        {
            name: "find_definitions",
            description: "Find definitions of functions and classes in a file using AST parsing.",
            input_schema: {
                type: "object",
                properties: {
                    file: { type: "string", description: "Path to the file" }
                },
                required: ["file"]
            }
        }
    ];

    constructor() {
        super();
    }

    async executeTool(name: string, input: any): Promise<string> {
        if (name === "read_file") {
            return this.readFile(input.path, input.start_line, input.end_line);
        } else if (name === "list_files") {
            return this.listFiles(input.pattern);
        } else if (name === "find_definitions") {
            return this.findDefinitions(input.file);
        }
        throw new Error(`Tool ${name} not found`);
    }

    private async readFile(filePath: string, startLine?: number, endLine?: number): Promise<string> {
        try {
            const content = await fs.readFile(filePath, "utf-8");
            if (startLine && endLine) {
                const lines = content.split("\n");
                return lines.slice(startLine - 1, endLine).join("\n");
            }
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

    private async findDefinitions(filePath: string): Promise<string> {
        try {
            const content = await fs.readFile(filePath, "utf-8");
            const defs = this.astParser.findDefinitions(content);
            if (defs.length === 0) return "No definitions found.";
            return defs.join("\n");
        } catch (error: any) {
            return `Error parsing file: ${error.message}`;
        }
    }
}
