import { AgentRegistry } from "./AgentRegistry.js";
import { IntentClassifier } from "./IntentClassifier.js";
import { TaskQueue } from "./TaskQueue.js";
import { logger } from "../config/logger.js";
import { AgentChunk } from "../agents/BaseAgent.js";
import { PlannerAgent } from "../agents/PlannerAgent.js";

export class OrchestratorAgent {
    private registry: AgentRegistry;
    private classifier: IntentClassifier;
    private taskQueue: TaskQueue;
    private mode: "auto" | "planning" | "fast" = "auto";

    constructor(registry: AgentRegistry) {
        this.registry = registry;
        this.classifier = new IntentClassifier();
        this.taskQueue = new TaskQueue();
    }

    setMode(mode: "auto" | "planning" | "fast") {
        this.mode = mode;
        logger.info(`Orchestrator mode set to: ${mode}`);
    }

    async *dispatch(userInput: string, projectContext: string): AsyncGenerator<AgentChunk> {
        logger.info(`Orchestrator received: ${userInput} (Mode: ${this.mode})`);

        // 1. Classify Intent
        let classifications;
        try {
            classifications = await this.classifier.classify(userInput, projectContext, this.mode);
        } catch (error: any) {
            logger.error("Classification failed", error);
            yield { type: "error", content: "Classification failed." };
            return;
        }

        if (!classifications || classifications.length === 0) {
            yield { type: "error", content: "No agents classified." };
            return;
        }

        // 2. Execute Agents (Parallel if multiple)
        const promises = classifications.map(async (cls) => {
            const agent = this.registry.get(cls.agent);
            if (!agent) {
                return [{ type: "error", content: `Agent ${cls.agent} not found` } as AgentChunk];
            }

            const chunks: AgentChunk[] = [];
            try {
                // If it's the Planner, we need to handle it specifically
                // But for now, let's just run it. The output will be the plan.
                // If we want to AUTO-EXECUTE the plan, we need to intercept.

                const stream = agent.run({
                    messages: [{ role: 'user', content: userInput }]
                });

                for await (const chunk of stream) {
                    chunks.push(chunk);
                }

                // If Planner, check for plan
                if (cls.agent === "Planner") {
                    const planner = agent as PlannerAgent;
                    if (planner.latestPlan) {
                        chunks.push({ type: "text", content: "\nExecuting Plan...\n" });
                        // Execute steps sequentially
                        for (const step of planner.latestPlan) {
                            chunks.push({ type: "text", content: `\n> Step: ${step.agent} - ${step.instruction}\n` });
                            // Recursive dispatch? Or just get agent and run?
                            // Recursive dispatch is safer as it goes through classification? 
                            // No, we know the agent.
                            const stepAgent = this.registry.get(step.agent);
                            if (stepAgent) {
                                const stepStream = stepAgent.run({
                                    messages: [{ role: 'user', content: step.instruction }]
                                });
                                for await (const stepChunk of stepStream) {
                                    chunks.push(stepChunk);
                                }
                            } else {
                                chunks.push({ type: "error", content: `Agent ${step.agent} not found for step.` });
                            }
                        }
                        // Clear plan
                        planner.latestPlan = null;
                    }
                }

                return chunks;

            } catch (error: any) {
                logger.error(`Execution failed for ${cls.agent}`, error);
                return [{ type: "error", content: error.message } as AgentChunk];
            }
        });

        // Resolve all promises (Parallel Execution)
        // Note: yielding from parallel promises is tricky for order, 
        // but for "simultaneous", we want to yield as they come in?
        // Generator can't await multiple things in parallel and yield mixed stream easily without helper.
        // For simplicity, we'll await all and then yield (which isn't streaming).
        // OR we use a helper to race/merge streams. 
        // Given current architecture, let's await all for "fast" mode batching, 
        // or just execute sequentially if we want true streaming?
        // The user asked for "simultaneously".

        // Simple parallel implementation: Wait for all, then stream results combined.
        // True streaming parallel is harder in a single generator.

        const results = await Promise.all(promises);
        for (const resultChunks of results) {
            for (const chunk of resultChunks) {
                yield chunk;
            }
        }
    }
}
