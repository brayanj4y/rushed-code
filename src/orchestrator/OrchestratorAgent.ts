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
        const iterators = classifications.map((cls) => {
            const agent = this.registry.get(cls.agent);
            if (!agent) {
                return (async function* () {
                    yield { type: "error", content: `Agent ${cls.agent} not found` } as AgentChunk;
                })();
            }

            return (async function* () {
                const stream = agent.run({
                    messages: [{ role: 'user', content: userInput }]
                });

                for await (const chunk of stream) {
                    yield chunk;

                    // If Planner, check for plan
                    if (chunk.type === "done" && cls.agent === "Planner") {
                        const planner = agent as PlannerAgent;
                        if (planner.latestPlan) {
                            yield { type: "text", content: "\nExecuting Plan...\n" };
                            // Execute steps sequentially
                            for (const step of planner.latestPlan) {
                                yield { type: "text", content: `\n> Step: ${step.agent} - ${step.instruction}\n` };
                                const stepAgent = this.registry.get(step.agent);
                                if (stepAgent) {
                                    const stepStream = stepAgent.run({
                                        messages: [{ role: 'user', content: step.instruction }]
                                    });
                                    for await (const stepChunk of stepStream) {
                                        yield stepChunk;
                                    }
                                } else {
                                    yield { type: "error", content: `Agent ${step.agent} not found for step.` };
                                }
                            }
                            // Clear plan
                            planner.latestPlan = null;
                        }
                    }
                }
            })();
        });

        // Merge streams in parallel
        yield* this.mergeStreams(iterators);
    }

    private async *mergeStreams(iterators: AsyncGenerator<AgentChunk>[]): AsyncGenerator<AgentChunk> {
        const nexts = iterators.map(async (it) => ({ it, next: await it.next() }));
        const pending = new Set(nexts);

        while (pending.size > 0) {
            const finished = await Promise.race(Array.from(pending));
            if (finished.next.done) {
                pending.delete(finished);
            } else {
                yield finished.next.value;
                // Replace the promise with the next one from the same iterator
                pending.delete(finished);
                pending.add(finished.it.next().then(next => ({ it: finished.it, next })));
            }
        }
    }
}
