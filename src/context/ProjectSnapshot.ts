import chokidar from "chokidar";
import { promises as fs, Stats } from "fs";
import path from "path";
import { logger } from "../config/logger.js";
import { glob } from "glob";

interface FileMetadata {
    path: string;
    size: number;
    mtime: Date;
}

export class ProjectSnapshot {
    private files: Map<string, FileMetadata> = new Map();
    private watcher: chokidar.FSWatcher | null = null;
    private rootDir: string;

    constructor(rootDir: string) {
        this.rootDir = rootDir;
    }

    async initialize() {
        logger.info(`Initializing ProjectSnapshot for ${this.rootDir}`);

        // Initial scan using glob for speed
        const initialFiles = await glob("**/*", {
            cwd: this.rootDir,
            ignore: ["node_modules/**", ".git/**", "dist/**"],
            nodir: true,
            stat: true
        });

        // TODO: glob with stats might return paths, need to map manually if using newer glob
        // Actually, chokidar is fast enough for initial scan usually. 
        // Let's rely on chokidar 'add' events? No, scan is better.
        // For "blazing fast", let's trust glob.
        // But we need stats.

        // Let's just start the watcher and wait for 'ready'
        this.watcher = chokidar.watch(this.rootDir, {
            ignored: [/(^|[\/\\])\../, "**/node_modules/**", "**/dist/**"],
            persistent: true,
            ignoreInitial: false
        });

        this.watcher
            .on("add", (path, stats) => this.updateFile(path, stats))
            .on("change", (path, stats) => this.updateFile(path, stats))
            .on("unlink", (path) => this.removeFile(path))
            .on("ready", () => logger.info("ProjectSnapshot ready"));
    }

    private updateFile(filePath: string, stats?: Stats) {
        if (!stats) return; // Should have stats
        this.files.set(filePath, {
            path: filePath,
            size: stats.size,
            mtime: stats.mtime
        });
    }

    private removeFile(filePath: string) {
        this.files.delete(filePath);
    }

    listFiles(): string[] {
        return Array.from(this.files.keys());
    }

    getFileCount(): number {
        return this.files.size;
    }
}
