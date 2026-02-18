import { logger } from "../config/logger.js";

interface Document {
    id: string; // file path
    content: string;
    tokens: Set<string>;
}

export class VectorIndex {
    private documents: Map<string, Document> = new Map();
    private invertedIndex: Map<string, Set<string>> = new Map(); // token -> Set<docId>

    constructor() { }

    addDocument(id: string, content: string) {
        const tokens = this.tokenize(content);
        if (this.documents.has(id)) {
            this.removeDocument(id);
        }
        this.documents.set(id, { id, content, tokens });

        for (const token of tokens) {
            if (!this.invertedIndex.has(token)) {
                this.invertedIndex.set(token, new Set());
            }
            this.invertedIndex.get(token)!.add(id);
        }
    }

    removeDocument(id: string) {
        const doc = this.documents.get(id);
        if (!doc) return;

        for (const token of doc.tokens) {
            const docSet = this.invertedIndex.get(token);
            if (docSet) {
                docSet.delete(id);
                if (docSet.size === 0) {
                    this.invertedIndex.delete(token);
                }
            }
        }
        this.documents.delete(id);
    }

    search(query: string): string[] {
        const queryTokens = this.tokenize(query);
        if (queryTokens.size === 0) return [];

        const scores = new Map<string, number>();

        for (const token of queryTokens) {
            const matchingDocs = this.invertedIndex.get(token);
            if (matchingDocs) {
                for (const docId of matchingDocs) {
                    const count = scores.get(docId) || 0;
                    scores.set(docId, count + 1);
                }
            }
        }

        return Array.from(scores.entries())
            .sort((a, b) => b[1] - a[1]) // Sort by score (count)
            .map(([docId]) => docId);
    }

    private tokenize(text: string): Set<string> {
        // Split by non-alphanumeric chars, camelCase, snake_case
        const words = text
            .split(/[^a-zA-Z0-9]/)
            .flatMap(w => w.split(/(?=[A-Z])/)) // Split camelCase
            .map(w => w.toLowerCase())
            .filter(w => w.length > 2); // Ignore short words

        return new Set(words);
    }
}
