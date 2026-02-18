import { BaseAgent } from "./BaseAgent.js";
import { LRUCache } from "lru-cache";
import Anthropic from "@anthropic-ai/sdk";
import { logger } from "../config/logger.js";
import { ProjectSnapshot } from "../context/ProjectSnapshot.js";

export class ContextAgent extends BaseAgent {
    name = "Context";
    systemPrompt = "You are a context manager. You maintain the conversation history and project context.";

    private cache: LRUCache<string, string>;
    private projectSnapshot: ProjectSnapshot;

    tools: Anthropic.Tool[] = [
        {
            name: "get_context",
            description: "Get recent context or summary.",
            input_schema: {
                type: "object",
                properties: {
                    key: { type: "string", description: "Context key" }
                },
            }
        },
        {
            name: "clear_context",
            description: "Clear the current context.",
            input_schema: {
                type: "object",
                properties: {},
            }
        },
        {
            name: "get_file_stats",
            description: "Get file statistics from the project snapshot.",
            input_schema: {
                type: "object",
                properties: {},
            }
        }
    ];

    constructor() {
        super();
        this.cache = new LRUCache({
            max: 100,
            ttl: 1000 * 60 * 60, // 1 hour
        });
        this.projectSnapshot = new ProjectSnapshot(process.cwd());
        // Initialize snapshot asynchronously
        this.projectSnapshot.initialize().catch(err => logger.error("Failed to init snapshot", err));
    }

    async executeTool(name: string, input: any): Promise<string> {
        if (name === "get_context") {
            return this.getContext(input.key);
        } else if (name === "clear_context") {
            this.cache.clear();
            return "Context cleared.";
        } else if (name === "get_file_stats") {
            return `Tracked files: ${this.projectSnapshot.getFileCount()}`;
        }
        throw new Error(`Tool ${name} not found`);
    }

    private async getContext(key?: string): Promise<string> {
        if (key && this.cache.has(key)) {
            return this.cache.get(key) || "";
        }
        return "Global Context: Project initialized.";
    }
}
