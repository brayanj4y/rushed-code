import Parser from "tree-sitter";
import TypeScript from "tree-sitter-typescript";

export class ASTParser {
    private parser: Parser;

    constructor() {
        this.parser = new Parser();
        this.parser.setLanguage(TypeScript.typescript);
    }

    parse(code: string): Parser.Tree {
        return this.parser.parse(code);
    }

    findDefinitions(code: string): string[] {
        const tree = this.parse(code);
        const definitions: string[] = [];

        // Simple traversal to find function/class names
        // In a real implementation, we'd use tree-sitter queries
        const traverse = (node: Parser.SyntaxNode) => {
            if (node.type === "function_declaration" || node.type === "class_declaration") {
                const nameNode = node.childForFieldName("name");
                if (nameNode) {
                    definitions.push(`${node.type}: ${nameNode.text}`);
                }
            }
            for (let i = 0; i < node.childCount; i++) {
                const child = node.child(i);
                if (child) traverse(child);
            }
        };

        traverse(tree.rootNode);
        return definitions;
    }
}
