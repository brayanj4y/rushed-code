import { BaseAgent } from "./BaseAgent.js";

import { execaCommand } from "execa";
import { Config } from "../config/config.js";
import { logger } from "../config/logger.js";
import Anthropic from "@anthropic-ai/sdk";

export class ShellAgent extends BaseAgent {
    name = "Shell";
    systemPrompt = "You are a safe shell command executor. You can run commands on the user's system.";

    tools: Anthropic.Tool[] = [
        {
            name: "run_shell",
            description: "Run a shell command. Use this for ls, git, npm, etc. ALWAYS requires user confirmation.",
            input_schema: {
                type: "object",
                properties: {
                    command: { type: "string", description: "The command to run" },
                    confirmed: { type: "boolean", description: "Whether the user has explicitly confirmed this command" }
                },
                required: ["command"]
            }
        }
    ];

    constructor() {
        super();
    }

    // Override execution to actually run the tool if it's called?
    // BaseAgent handles streaming from LLM.
    // The LLM will emit a tool_use event.
    // The Orchestrator should handle the tool execution and feed it back?
    // OR the Agent handles it?
    // The Prompt says "Each agent exposes tools the LLM can call".
    // And "OrchestratorAgent fans out tasks".

    // For "blazing fast", maybe the agent handles its own tool execution loop?
    // Or the Orchestrator does it.
    // Let's assume Orchestrator handles tool execution for now, to keep Agents simple.
    // BUT the Orchestrator needs to know HOW to execute the tool? 
    // Defining `tools` property is for the LLM. 
    // We need an implementation registry for tools too.

    // Let's add an `executeTool` method to BaseAgent.


    async executeTool(name: string, input: any): Promise<string> {
        if (name === "run_shell") {
            return this.runShell(input.command, input.confirmed);
        }
        throw new Error(`Tool ${name} not found`);
    }

    private async runShell(command: string, confirmed: boolean = false): Promise<string> {
        if (!confirmed) {
            return `REQUIRES CONFIRMATION: The command '${command}' requires explicit confirmation. Please run the tool again with confirmed=true, or reply with 'yes' if you are the user.`;
        }
        logger.info(`Executing shell command: ${command}`);
        try {
            const { stdout, stderr } = await execaCommand(command, {
                timeout: Config.SHELL_TIMEOUT_MS,
                shell: true,
                cwd: process.cwd(), // TODO: use ContextStore cwd
            });
            return stdout + (stderr ? `\nSTDERR:\n${stderr}` : "");
        } catch (error: any) {
            return `Error: ${error.message}`;
        }
    }
}
