import React, { useState } from "react";
import { Box, Text, useInput } from "ink";

interface InputBarProps {
    onSubmit: (value: string) => void;
    isProcessing: boolean;
}

export const InputBar: React.FC<InputBarProps> = ({ onSubmit, isProcessing }) => {
    const [input, setInput] = useState("");

    useInput((_, key) => {
        if (isProcessing) return;

        if (key.return) {
            if (input.trim()) {
                onSubmit(input);
                setInput("");
            }
        } else if (key.backspace || key.delete) {
            setInput((prev) => prev.slice(0, -1));
        } else {
            setInput((prev) => prev + _);
        }
    });

    return (
        <Box>
            <Box marginRight={1}>
                <Text color="green">❯</Text>
            </Box>
            <Text>{input}</Text>
        </Box>
    );
};
