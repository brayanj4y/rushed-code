import React from "react";
import { Box, Text } from "ink";
import { AgentChunk } from "../agents/BaseAgent.js";

interface OutputRendererProps {
    chunks: AgentChunk[];
}

export const OutputRenderer: React.FC<OutputRendererProps> = ({ chunks }) => {
    return (
        <Box flexDirection="column">
            {chunks.map((chunk, index) => (
                <Box key={index}>
                    {chunk.type === "text" && <Text>{chunk.content}</Text>}
                    {chunk.type === "error" && <Text color="red">{chunk.content}</Text>}
                    {chunk.type === "tool_use" && <Text color="yellow">Executing tool: {chunk.name}...</Text>}
                </Box>
            ))}
        </Box>
    );
};
