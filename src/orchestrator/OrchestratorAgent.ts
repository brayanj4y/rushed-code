import { AgentRegistry } from "./AgentRegistry.js";
import { IntentClassifier } from "./IntentClassifier.js";
import { TaskQueue } from "./TaskQueue.js";
import { logger } from "../config/logger.js";
import { AgentChunk } from "../agents/BaseAgent.js";

export class OrchestratorAgent {
    private registry: AgentRegistry;
    private classifier: IntentClassifier;
    private taskQueue: TaskQueue;

    constructor(registry: AgentRegistry) {
        this.registry = registry;
        this.classifier = new IntentClassifier();
        this.taskQueue = new TaskQueue();
    }

    async *dispatch(userInput: string, projectContext: string): AsyncGenerator<AgentChunk> {
        logger.info(`Orchestrator received: ${userInput}`);

        // 1. Classify Intent
        // For 100ms dispatch, we might need to be optimistic or cache intents.
        // Here we await the classifier.
        let targetAgentName: string;
        let confidence: number;
        let reasoning: string;

        try {
            const classification = await this.classifier.classify(userInput, projectContext);
            targetAgentName = classification.agent;
            confidence = classification.confidence;
            reasoning = classification.reasoning;
            logger.info(`Classified as ${targetAgentName} (${confidence})`);
        } catch (error) {
            logger.error("Classification failed, defaulting to Explainer", error);
            targetAgentName = "Explainer";
        }

        const agent = this.registry.get(targetAgentName);
        if (!agent) {
            yield { type: "error", content: `Agent ${targetAgentName} not found` };
            return;
        }

        // 2. Execute Agent
        // We stream the results back immediately
        try {
            const stream = agent.run({
                messages: [{ role: 'user', content: userInput }] // Simplification: just user input
            });

            for await (const chunk of stream) {
                yield chunk;
            }
        } catch (error: any) {
            logger.error(`Execution failed for ${targetAgentName}`, error);
            yield { type: "error", content: error.message };
        }
    }
}
