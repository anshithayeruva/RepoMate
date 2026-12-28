import path from "path";
import type { SymbolKind } from "@repomate/shared";
import { logger } from "../../utils/logger";

export interface ExtractedSymbol {
  name: string;
  kind: SymbolKind;
  lineStart: number;
  lineEnd: number;
  complexity: number;
  exported: boolean;
  signature: string;
  description: string;
}

export interface ExtractedImport {
  specifier: string;
  kind: "import" | "type-import" | "dynamic" | "runtime";
}

export interface ExtractedChunk {
  symbolName: string;
  symbolKind: SymbolKind;
  lineStart: number;
  lineEnd: number;
  content: string;
  summary: string;
  tokenCount: number;
}

export interface ParsedFileResult {
  symbols: ExtractedSymbol[];
  imports: ExtractedImport[];
  chunks: ExtractedChunk[];
  usedTreeSitter: boolean;
}

type TreeSitterParser = {
  setLanguage(lang: unknown): void;
  parse(input: string): { rootNode: SyntaxNode };
};

type SyntaxNode = {
  type: string;
  text: string;
  startPosition: { row: number; column: number };
  endPosition: { row: number; column: number };
  namedChildren: SyntaxNode[];
  childForFieldName(name: string): SyntaxNode | null;
};

const GRAMMAR_MAP: Record<string, string> = {
  ".ts": "tree-sitter-typescript.wasm",
  ".mts": "tree-sitter-typescript.wasm",
  ".cts": "tree-sitter-typescript.wasm",
  ".tsx": "tree-sitter-tsx.wasm",
  ".js": "tree-sitter-javascript.wasm",
  ".jsx": "tree-sitter-javascript.wasm",
  ".mjs": "tree-sitter-javascript.wasm",
  ".cjs": "tree-sitter-javascript.wasm",
  ".py": "tree-sitter-python.wasm",
  ".go": "tree-sitter-go.wasm",
  ".rs": "tree-sitter-rust.wasm",
  ".java": "tree-sitter-java.wasm",
};

export class ParserService {
  private initialized = false;
  private ParserClass: {
    init(): Promise<void>;
    new (): TreeSitterParser;
    Language: { load(wasmPath: string): Promise<unknown> };
  } | null = null;
  private languageCache = new Map<string, unknown>();

  private async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require("web-tree-sitter");
      const ParserCtor = mod.default ?? mod;
      await ParserCtor.init();
      this.ParserClass = ParserCtor;
    } catch (err) {
      logger.warn("web-tree-sitter initialization failed; falling back to static parser", {
        error: err instanceof Error ? err.message : String(err),
      });
      this.ParserClass = null;
    }
  }

  private async loadLanguage(filePath: string): Promise<unknown | null> {
    const ext = path.extname(filePath).toLowerCase();
    const wasmFile = GRAMMAR_MAP[ext];
    if (!wasmFile) return null;

    if (this.languageCache.has(wasmFile)) {
      return this.languageCache.get(wasmFile) ?? null;
    }

    await this.ensureInitialized();
    if (!this.ParserClass) return null;

    try {
      const wasmDir = path.dirname(require.resolve("tree-sitter-wasms/package.json"));
      const wasmPath = path.join(wasmDir, "out", wasmFile);
      const language = await this.ParserClass.Language.load(wasmPath);
      this.languageCache.set(wasmFile, language);
      return language;
    } catch (err) {
      logger.warn("Failed to load tree-sitter grammar; using fallback parser", {
        wasmFile,
        error: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }

  private static readonly AST_LANGUAGES = new Set([
    "TypeScript",
    "JavaScript",
    "Python",
    "Go",
    "Rust",
    "Java",
  ]);

  public async parseSource(filePath: string, content: string, languageName: string): Promise<ParsedFileResult> {
    const lines = content.split(/\r?\n/);

    if (!ParserService.AST_LANGUAGES.has(languageName)) {
      const chunks = this.buildChunks(filePath, lines, []);
      return { symbols: [], imports: [], chunks, usedTreeSitter: false };
    }

    const tsLang = await this.loadLanguage(filePath);

    if (tsLang && this.ParserClass) {
      try {
        const parser = new this.ParserClass();
        parser.setLanguage(tsLang);
        const tree = parser.parse(content);
        const { symbols, imports } = this.walkTreeSitterAst(tree.rootNode, lines, languageName);
        const chunks = this.buildChunks(filePath, lines, symbols);
        return { symbols, imports, chunks, usedTreeSitter: true };
      } catch (err) {
        logger.warn("Tree-sitter parse error; using fallback parser", {
          filePath,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const { symbols, imports } = this.fallbackParse(lines, languageName);
    const chunks = this.buildChunks(filePath, lines, symbols);
    return { symbols, imports, chunks, usedTreeSitter: false };
  }

  private classifyJsTsSymbol(name: string, rawKind: SymbolKind, text: string): SymbolKind {
    if (rawKind === "function") {
      if (/^use[A-Z]/.test(name)) return "hook";
      if (/^[A-Z]/.test(name) && /return\s*\(?\s*</.test(text)) return "component";
      if (/Service$/i.test(name)) return "service";
    }
    if (rawKind === "class" && /Service$/i.test(name)) {
      return "service";
    }
    return rawKind;
  }

  private computeComplexity(node: SyntaxNode): number {
    let complexity = 1;
    const branchTypes = new Set([
      "if_statement",
      "elif_clause",
      "else_clause",
      "for_statement",
      "for_in_statement",
      "while_statement",
      "do_statement",
      "switch_case",
      "catch_clause",
      "conditional_expression",
      "ternary_expression",
      "binary_expression",
    ]);

    const visit = (current: SyntaxNode): void => {
      if (branchTypes.has(current.type)) {
        if (current.type === "binary_expression") {
          if (current.text.includes("&&") || current.text.includes("||") || current.text.includes("??")) {
            complexity += 1;
          }
        } else {
          complexity += 1;
        }
      }
      for (const child of current.namedChildren) {
        visit(child);
      }
    };

    visit(node);
    return Math.min(complexity, 50);
  }

  private walkTreeSitterAst(
    root: SyntaxNode,
    lines: string[],
    languageName: string
  ): { symbols: ExtractedSymbol[]; imports: ExtractedImport[] } {
    const symbols: ExtractedSymbol[] = [];
    const imports: ExtractedImport[] = [];
    const seenSymbols = new Set<string>();

    const addSymbol = (
      name: string,
      kind: SymbolKind,
      node: SyntaxNode,
      exported: boolean
    ): void => {
      if (!name || seenSymbols.has(`${name}:${node.startPosition.row}`)) return;
      seenSymbols.add(`${name}:${node.startPosition.row}`);

      const lineStart = node.startPosition.row + 1;
      const lineEnd = node.endPosition.row + 1;
      const firstLine = (lines[lineStart - 1] ?? "").trim();
      const refinedKind = this.classifyJsTsSymbol(name, kind, node.text);

      symbols.push({
        name,
        kind: refinedKind,
        lineStart,
        lineEnd,
        complexity: this.computeComplexity(node),
        exported,
        signature: firstLine.slice(0, 160),
        description: `${refinedKind} ${name} (${languageName})`,
      });
    };

    const visit = (node: SyntaxNode, isExported = false): void => {
      const exported = isExported || node.type === "export_statement";

      switch (node.type) {
        case "import_statement": {
          const sourceNode = node.childForFieldName("source");
          const spec = sourceNode?.text?.replace(/^['"]|['"]$/g, "");
          if (spec) {
            const isTypeImport = /^import\s+type\b/.test(node.text);
            imports.push({ specifier: spec, kind: isTypeImport ? "type-import" : "import" });
          }
          break;
        }
        case "import_from_statement": {
          const moduleNode = node.childForFieldName("module_name");
          const spec = moduleNode?.text?.replace(/^['"]|['"]$/g, "");
          if (spec) {
            imports.push({ specifier: spec, kind: "import" });
          }
          break;
        }
        case "call_expression": {
          const fnNode = node.childForFieldName("function");
          const argsNode = node.childForFieldName("arguments");
          if (fnNode && argsNode && (fnNode.text === "require" || fnNode.text === "import")) {
            const firstArg = argsNode.namedChildren[0]?.text?.replace(/^['"]|['"]$/g, "");
            if (firstArg) {
              imports.push({
                specifier: firstArg,
                kind: fnNode.text === "import" ? "dynamic" : "runtime",
              });
            }
          }
          break;
        }
        case "class_declaration":
        case "class_definition": {
          const nameNode = node.childForFieldName("name");
          if (nameNode) addSymbol(nameNode.text, "class", node, exported);
          break;
        }
        case "function_declaration":
        case "function_definition":
        case "method_definition": {
          const nameNode = node.childForFieldName("name");
          if (nameNode && nameNode.text !== "constructor") {
            addSymbol(nameNode.text, "function", node, exported);
          }
          break;
        }
        case "interface_declaration": {
          const nameNode = node.childForFieldName("name");
          if (nameNode) addSymbol(nameNode.text, "interface", node, exported);
          break;
        }
        case "type_alias_declaration": {
          const nameNode = node.childForFieldName("name");
          if (nameNode) addSymbol(nameNode.text, "type", node, exported);
          break;
        }
        case "lexical_declaration":
        case "variable_declaration": {
          for (const child of node.namedChildren) {
            if (child.type === "variable_declarator") {
              const nameNode = child.childForFieldName("name");
              const valueNode = child.childForFieldName("value");
              if (nameNode && valueNode) {
                const isFn =
                  valueNode.type === "arrow_function" || valueNode.type === "function_expression";
                addSymbol(nameNode.text, isFn ? "function" : "constant", node, exported);
              }
            }
          }
          break;
        }
        default:
          break;
      }

      for (const child of node.namedChildren) {
        visit(child, exported && node.type === "export_statement");
      }
    };

    visit(root);
    return { symbols, imports };
  }

  private fallbackParse(
    lines: string[],
    languageName: string
  ): { symbols: ExtractedSymbol[]; imports: ExtractedImport[] } {
    const symbols: ExtractedSymbol[] = [];
    const imports: ExtractedImport[] = [];

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      const lineNum = idx + 1;

      const importMatch = trimmed.match(/^import\s+(type\s+)?.*?\s+from\s+['"]([^'"]+)['"]/);
      if (importMatch) {
        imports.push({
          specifier: importMatch[2],
          kind: importMatch[1] ? "type-import" : "import",
        });
      }

      const pyImportMatch = trimmed.match(/^(?:from\s+([a-zA-Z0-9_.]+)\s+import|import\s+([a-zA-Z0-9_.]+))/);
      if (pyImportMatch && languageName === "Python") {
        imports.push({
          specifier: pyImportMatch[1] ?? pyImportMatch[2],
          kind: "import",
        });
      }

      const declMatch = trimmed.match(
        /^(export\s+)?(?:async\s+)?(class|function|interface|type|const|def)\s+([a-zA-Z_][a-zA-Z0-9_]*)/
      );
      if (declMatch) {
        const rawType = declMatch[2];
        const name = declMatch[3];
        let kind: SymbolKind = "function";
        if (rawType === "class") kind = "class";
        else if (rawType === "interface") kind = "interface";
        else if (rawType === "type") kind = "type";
        else if (rawType === "const") kind = "constant";

        symbols.push({
          name,
          kind: this.classifyJsTsSymbol(name, kind, trimmed),
          lineStart: lineNum,
          lineEnd: Math.min(lines.length, lineNum + 15),
          complexity: 1,
          exported: Boolean(declMatch[1]),
          signature: trimmed.slice(0, 160),
          description: `${kind} ${name} (${languageName})`,
        });
      }
    });

    return { symbols, imports };
  }

  private buildChunks(
    filePath: string,
    lines: string[],
    symbols: ExtractedSymbol[]
  ): ExtractedChunk[] {
    if (lines.length === 0) return [];

    const chunks: ExtractedChunk[] = [];

    if (symbols.length > 0) {
      for (const sym of symbols.slice(0, 30)) {
        const start = Math.max(1, sym.lineStart);
        const end = Math.min(lines.length, Math.max(start, sym.lineEnd));
        const slice = lines.slice(start - 1, Math.min(end, start + 79)).join("\n");
        if (!slice.trim()) continue;
        chunks.push({
          symbolName: sym.name,
          symbolKind: sym.kind,
          lineStart: start,
          lineEnd: Math.min(end, start + 79),
          content: slice,
          summary: `${sym.kind} ${sym.name} in ${filePath}`,
          tokenCount: Math.ceil(slice.length / 4),
        });
      }
    }

    if (chunks.length === 0) {
      const windowSize = 60;
      for (let i = 0; i < lines.length; i += windowSize) {
        const slice = lines.slice(i, i + windowSize).join("\n");
        if (!slice.trim()) continue;
        chunks.push({
          symbolName: path.basename(filePath),
          symbolKind: "constant",
          lineStart: i + 1,
          lineEnd: Math.min(lines.length, i + windowSize),
          content: slice,
          summary: `Code block in ${filePath} (lines ${i + 1}-${Math.min(lines.length, i + windowSize)})`,
          tokenCount: Math.ceil(slice.length / 4),
        });
      }
    }

    return chunks;
  }
}

export const parserService = new ParserService();
