import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const ConfigSchema = z.object({
    ANTHROPIC_API_KEY: z.string().min(1, "ANTHROPIC_API_KEY is required"),
    MODEL: z.string().default("claude-3-opus-20240229"),
    MAX_TOKENS: z.coerce.number().default(8192),
    AGENT_CONCURRENCY: z.coerce.number().default(3),
    SHELL_TIMEOUT_MS: z.coerce.number().default(10000),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type ConfigType = z.infer<typeof ConfigSchema>;

let config: ConfigType;

try {
    config = ConfigSchema.parse(process.env);
} catch (error) {
    if (error instanceof z.ZodError) {
        console.error("❌ Invalid configuration:", error.errors);
        process.exit(1);
    }
    throw error;
}

export const Config = config;
