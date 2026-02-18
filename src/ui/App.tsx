import React, { useState, useEffect } from "react";
import { Box, Text } from "ink";
import { OrchestratorAgent } from "../orchestrator/OrchestratorAgent.js";
import { AgentRegistry } from "../orchestrator/AgentRegistry.js";
import { ExplainerAgent } from "../agents/ExplainerAgent.js";
import { CodeReaderAgent } from "../agents/CodeReaderAgent.js";
import { CodeWriterAgent } from "../agents/CodeWriterAgent.js";
import { ShellAgent } from "../agents/ShellAgent.js";
import { SearchAgent } from "../agents/SearchAgent.js";
import { DebugAgent } from "../agents/DebugAgent.js";
import { TestAgent } from "../agents/TestAgent.js";
import { ContextAgent } from "../agents/ContextAgent.js";
import { InputBar } from "./InputBar.js";
import { OutputRenderer } from "./OutputRenderer.js";
import { AgentChunk } from "../agents/BaseAgent.js";

// Initialize Orchestrator and Registry
const registry = new AgentRegistry();
// Register all agents
registry.register(new ExplainerAgent());
registry.register(new CodeReaderAgent());
registry.register(new CodeWriterAgent());
registry.register(new ShellAgent());
registry.register(new SearchAgent());
registry.register(new DebugAgent());
registry.register(new TestAgent());
registry.register(new ContextAgent());

const orchestrator = new OrchestratorAgent(registry);

export const App = () => {
    const [chunks, setChunks] = useState<AgentChunk[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);

    const handleSubmit = async (input: string) => {
        setIsProcessing(true);
        setChunks([]); // Clear previous output for now

        try {
            const stream = orchestrator.dispatch(input, "Project root");
            for await (const chunk of stream) {
                setChunks((prev) => [...prev, chunk]);
            }
        } catch (error) {
            setChunks((prev) => [...prev, { type: "error", content: String(error) }]);
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <Box flexDirection="column" padding={1}>
            <Box borderStyle="single" borderColor="blue" paddingX={1}>
                <Text bold>Multi-Agent Terminal Assistant</Text>
            </Box>

            <Box flexDirection="column" marginY={1}>
                <OutputRenderer chunks={chunks} />
            </Box>

            <InputBar onSubmit={handleSubmit} isProcessing={isProcessing} />
        </Box>
    );
};
