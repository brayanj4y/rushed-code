import PQueue from "p-queue";
import { Config } from "../config/config.js";
import { logger } from "../config/logger.js";

export interface Task {
    id: string;
    priority: number;
    run: () => Promise<void>;
}

export class TaskQueue {
    private queue: PQueue;

    constructor() {
        this.queue = new PQueue({
            concurrency: Config.AGENT_CONCURRENCY,
            autoStart: true,
        });

        this.queue.on("active", () => {
            logger.debug(`TaskQueue: Size ${this.queue.size} Pending ${this.queue.pending}`);
        });
    }

    async add(task: Task): Promise<void> {
        logger.debug(`Adding task ${task.id} with priority ${task.priority}`);
        return this.queue.add(task.run, { priority: task.priority });
    }

    get size(): number {
        return this.queue.size;
    }

    get pending(): number {
        return this.queue.pending;
    }

    async onIdle(): Promise<void> {
        return this.queue.onIdle();
    }

    clear(): void {
        this.queue.clear();
    }
}
