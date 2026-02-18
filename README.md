# Multi-Agent Terminal Code Assistant

A production-ready, blazing-fast multi-agent terminal code assistant in TypeScript.

## Features

- **Multi-Agent Architecture**: Specialized agents for reading, writing, explaining, debugging, testing, and more.
- **Sub-100ms Dispatch**: Fast intent classification and routing.
- **Streaming First**: Real-time streaming of responses using Ink.
- **Real Tools**: File system access, shell execution, ripgrep search.
- **Robustness**: Retry logic, valid JSON generation, and error handling.

## Installation

1.  Clone the repository.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Configure environment variables:
    - Copy `.env.example` to `.env`
    - Add your `ANTHROPIC_API_KEY`
    ```bash
    cp .env.example .env
    ```

## Usage

Start the terminal assistant:

```bash
npm run dev
```

### Commands

- **Explain Code**: "Explain src/main.ts"
- **Edit Code**: "Add a comment to src/config/config.ts"
- **Run Shell**: "Run ls -la"
- **Search**: "Search for 'TODO' in src"
- **Debug**: "Analyze the logs"

## Architecture

- **Orchestrator**: Routes user intent to agents.
- **Agents**:
    - `CodeReader`: Reads and lists files.
    - `CodeWriter`: Writes files.
    - `Explainer`: Explains code/concepts.
    - `Shell`: Runs shell commands.
    - `Search`: Searches code (ripgrep).
    - `Debug`: Analyzes logs.
    - `Test`: Runs tests.
    - `Context`: Manages context.
- **UI**: Built with Ink (React for CLI).

## Tech Stack

- TypeScript
- Node.js
- Ink
- Anthropic SDK
- RxJS / p-queue
- Zod
- Winston

## License

ISC
