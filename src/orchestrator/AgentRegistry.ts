import { BaseAgent } from "../agents/BaseAgent.js";
import { logger } from "../config/logger.js";

export class AgentRegistry {
    private agents: Map<string, BaseAgent> = new Map();

    register(agent: BaseAgent) {
        if (this.agents.has(agent.name)) {
            logger.warn(`Agent ${agent.name} is already registered. Overwriting.`);
        }
        this.agents.set(agent.name, agent);
        logger.info(`Registered agent: ${agent.name}`);
    }

    get(name: string): BaseAgent | undefined {
        return this.agents.get(name);
    }

    getAll(): BaseAgent[] {
        return Array.from(this.agents.values());
    }
}
