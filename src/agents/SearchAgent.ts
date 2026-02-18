import { BaseAgent } from "./BaseAgent.js";
import ripgrep from "ripgrep-js";
import Anthropic from "@anthropic-ai/sdk";
import path from "path";
import { VectorIndex } from "../tools/VectorIndex.js";

export class SearchAgent extends BaseAgent {
    name = "Search";
    systemPrompt = "You are a code search agent. You can search for text patterns in the codebase.";

    private vectorIndex = new VectorIndex();

    tools: Anthropic.Tool[] = [
        {
            name: "search_code",
            description: "Search for a text pattern in the codebase using ripgrep.",
            input_schema: {
                type: "object",
                properties: {
                    query: { type: "string", description: "The text or regex to search for" },
                    path: { type: "string", description: "Path to search in (default: project root)" }
                },
                required: ["query"]
            }
        },
        {
            name: "semantic_search",
            description: "Search for relevant files using keyword similarity (semantic-like).",
            input_schema: {
                type: "object",
                properties: {
                    query: { type: "string", description: "The natural language query" }
                },
                required: ["query"]
            }
        }
    ];

    constructor() {
        super();
    }

    async executeTool(name: string, input: any): Promise<string> {
        if (name === "search_code") {
            return this.searchCode(input.query, input.path);
        } else if (name === "semantic_search") {
            return "Semantic search index is empty (not yet wired to file reader). Please use search_code.";
        }
        throw new Error(`Tool ${name} not found`);
    }

    private async searchCode(query: string, searchPath?: string): Promise<string> {
        try {
            // ripgrep(cwd, options) where options.regex is the query
            const cwd = searchPath ? path.resolve(process.cwd(), searchPath) : process.cwd();

            const results = await ripgrep(cwd, {
                regex: query
            });

            if (results.length === 0) return "No matches found.";
            return results.map((m: any) => `${m.file}:${m.line} ${m.text || m.match}`).join("\n");
        } catch (error: any) {
            return `Error searching code: ${error.message}`;
        }
    }
}
