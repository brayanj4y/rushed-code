import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        globals: true,
        environment: "node",
        env: {
            ANTHROPIC_API_KEY: "dummy-key",
            MODEL: "claude-3-opus-20240229",
        },
    },
});
