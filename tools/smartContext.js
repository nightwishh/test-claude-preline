// templates/react-tailwind-template/tools/smartContext.js
// Transpiled from smartContext.ts

import {
  Project,
  SyntaxKind,
  SourceFile, // Added SourceFile for type checking
  ImportDeclaration, // Added ImportDeclaration for type checking
  JsxOpeningElement, // Added JsxOpeningElement for type checking
  CallExpression, // Added CallExpression for type checking
  Symbol as TsMorphSymbol, // Renamed Symbol to avoid conflict
} from "ts-morph"; // Keep ts-morph import
import * as path from "path";
import * as fs from "fs";
import { log } from "console";

// Define common exclusion patterns
const EXCLUDE_DIRS = [
  "node_modules",
  ".git",
  ".cache",
  "dist",
  "build",
  "coverage",
];
const EXCLUDE_DIR_PATTERNS = EXCLUDE_DIRS.map(
  (dir) => `${path.sep}${dir}${path.sep}`
); // e.g., /node_modules/

/**
 * Checks if a file path is within any excluded directory.
 */
function isExcludedPath(filePath, projectRoot) {
  const relativePath = path.relative(projectRoot, filePath);
  if (relativePath.startsWith("..")) return true; // Exclude files outside project root

  const normalizedFilePath = path.normalize(filePath);
  return EXCLUDE_DIR_PATTERNS.some((pattern) =>
    normalizedFilePath.includes(pattern)
  );
}

/**
 * Checks if a source file should be excluded based on its path.
 */
function shouldExcludeSourceFile(sourceFile, projectRoot) {
  if (!sourceFile) return true;
  if (sourceFile.isFromExternalLibrary() || sourceFile.isInNodeModules())
    return true;
  return isExcludedPath(sourceFile.getFilePath(), projectRoot);
}
async function getLucideExports() {
  try {
    const lucide = await import("lucide-react");
    // Merge all keys from both lucide and lucide.default just in case
    const allExports = { ...lucide, ...(lucide.default || {}) };
    // Most lucide icons are PascalCase
    return Object.keys(allExports).filter(
      (key) => /^[A-Z]/.test(key) && !key.endsWith("Icon")
    );
  } catch (err) {
    console.warn("[smartContext] Could not extract lucide-react exports:", err);
    return [];
  }
}

/**
 * SmartContextDetectionService
 * Analyzes a file to detect relevant dependencies and extracts minimal code context.
 */
export class SmartContextDetectionService {
  /**
   * Gathers context for a specific file.
   */
  static async getContextForFile(targetFilePath, projectRoot) {
    const contextMap = {};
    const processedSymbols = new Set(); // Track "filePath::symbolName"

    try {
      const absoluteTargetPath = path.resolve(projectRoot, targetFilePath);
      if (!fs.existsSync(absoluteTargetPath)) {
        console.error(
          `[SmartContext] Target file not found: ${absoluteTargetPath}`
        );
        return {};
      }

      const project = new Project({
        tsConfigFilePath: path.resolve(projectRoot, "tsconfig.json"),
      });

      const targetSourceFile = project.addSourceFileAtPath(absoluteTargetPath);
      await SmartContextDetectionService.addDependenciesRecursive(
        targetSourceFile,
        project,
        projectRoot
      );

      const imports = targetSourceFile.getImportDeclarations();
      for (const importDeclaration of imports) {
        await SmartContextDetectionService.analyzeImportDeclaration(
          importDeclaration,
          projectRoot,
          contextMap,
          processedSymbols
        );
      }

      targetSourceFile
        .getDescendantsOfKind(SyntaxKind.JsxOpeningElement)
        .forEach((jsxTag) => {
          // Removed : any type
          SmartContextDetectionService.analyzeJsxElement(
            jsxTag,
            targetSourceFile,
            projectRoot,
            contextMap,
            processedSymbols
          );
        });

      targetSourceFile
        .getDescendantsOfKind(SyntaxKind.CallExpression)
        .forEach((callExpr) => {
          // Removed : any type
          SmartContextDetectionService.analyzeHookUsage(
            callExpr,
            targetSourceFile,
            projectRoot,
            contextMap,
            processedSymbols
          );
        });

      if (targetSourceFile.getFilePath().includes("lucide-react")) {
        // Optionally, only do this for files that actually import lucide-react
        contextMap.lucideExports = getLucideExports();
      }
    } catch (error) {
      console.error(
        `[SmartContext] Error processing file ${targetFilePath}:`,
        error
      );
      return {};
    }

    return contextMap;
  }

  /**
   * Recursively adds dependencies.
   */
  static async addDependenciesRecursive( // Made static
    sourceFile,
    project,
    projectRoot,
    visited = new Set()
  ) {
    const filePath = sourceFile.getFilePath();
    if (
      visited.has(filePath) ||
      shouldExcludeSourceFile(sourceFile, projectRoot)
    ) {
      // Added exclusion check
      return;
    }
    visited.add(filePath);

    const imports = sourceFile.getImportDeclarations();
    for (const imp of imports) {
      try {
        const depSourceFile = imp.getModuleSpecifierSourceFile();
        // Check if depSourceFile should be excluded BEFORE processing
        if (
          depSourceFile &&
          !shouldExcludeSourceFile(depSourceFile, projectRoot)
        ) {
          if (fs.existsSync(depSourceFile.getFilePath())) {
            project.addSourceFileAtPath(depSourceFile.getFilePath());
            await SmartContextDetectionService.addDependenciesRecursive(
              depSourceFile,
              project,
              projectRoot,
              visited
            );
          }
        }
      } catch (resolveError) {
        log(resolveError);
      }
    }
  }

  /**
   * Analyzes a single import declaration.
   */
  static async analyzeImportDeclaration( // Made static
    importDeclaration,
    projectRoot,
    contextMap,
    processedSymbols
  ) {
    const sourceFile = importDeclaration.getModuleSpecifierSourceFile();

    // Enhanced exclusion check
    if (shouldExcludeSourceFile(sourceFile, projectRoot)) {
      return;
    }

    const namedImports = importDeclaration.getNamedImports();
    for (const namedImport of namedImports) {
      const symbol = namedImport.getNameNode().getSymbol();
      if (symbol) {
        const originalSymbol = symbol.getAliasedSymbol() ?? symbol;
        // Pass the correct sourceFile (where the symbol is declared)
        await SmartContextDetectionService.addSymbolDeclarationContext(
          originalSymbol,
          projectRoot,
          contextMap,
          processedSymbols
        );
      }
    }

    const defaultImport = importDeclaration.getDefaultImport();
    if (defaultImport) {
      const symbol = defaultImport.getSymbol();
      if (symbol) {
        const originalSymbol = symbol.getAliasedSymbol() ?? symbol;
        // Pass the correct sourceFile (where the symbol is declared)
        await SmartContextDetectionService.addSymbolDeclarationContext(
          originalSymbol,
          projectRoot,
          contextMap,
          processedSymbols
        );
      }
    }
  }

  /**
   * Analyzes a JSX opening element.
   */
  static analyzeJsxElement( // Made static
    jsxTag,
    requestingSourceFile, // Keep this to avoid adding context from the same file
    projectRoot,
    contextMap,
    processedSymbols
  ) {
    const tagNameNode = jsxTag.getTagNameNode();
    const tagName = tagNameNode.getText();

    if (tagName.match(/^[A-Z]/) && !tagName.includes(".")) {
      const symbol = tagNameNode.getSymbol();
      if (symbol) {
        const originalSymbol = symbol.getAliasedSymbol() ?? symbol;
        // Use static call - addSymbolDeclarationContext now handles finding the right file
        SmartContextDetectionService.addSymbolDeclarationContext(
          originalSymbol,
          projectRoot,
          contextMap,
          processedSymbols,
          requestingSourceFile // Pass requesting file to avoid self-references if needed
        );
      }
    }
  }

  /**
   * Analyzes a function call expression for hooks.
   */
  static analyzeHookUsage( // Made static
    callExpr,
    requestingSourceFile, // Keep this to avoid adding context from the same file
    projectRoot,
    contextMap,
    processedSymbols
  ) {
    const expression = callExpr.getExpression();
    const symbol = expression.getSymbol();

    if (
      symbol &&
      symbol.getName().startsWith("use") &&
      symbol.getName().length > 3
    ) {
      const originalSymbol = symbol.getAliasedSymbol() ?? symbol;
      // Use static call - addSymbolDeclarationContext now handles finding the right file
      SmartContextDetectionService.addSymbolDeclarationContext(
        originalSymbol,
        projectRoot,
        contextMap,
        processedSymbols,
        requestingSourceFile // Pass requesting file to avoid self-references if needed
      );
    }
  }

  /**
   * Finds the declaration for a symbol and adds its text, ensuring it's not excluded.
   */
  static async addSymbolDeclarationContext( // Made static
    symbol,
    projectRoot,
    contextMap,
    processedSymbols,
    requestingSourceFile = null // Optional: file requesting the context
  ) {
    try {
      const declarations = symbol.getDeclarations();
      if (!declarations || declarations.length === 0) {
        return;
      }

      // Find the first declaration that is NOT excluded
      let declaration = null;
      let declarationSourceFile = null;
      for (const decl of declarations) {
        const sourceFile = decl.getSourceFile();
        // Check if the declaration's source file should be excluded
        // Also check if it's the same as the requesting file (optional check)
        if (
          !shouldExcludeSourceFile(sourceFile, projectRoot) &&
          (!requestingSourceFile ||
            sourceFile.getFilePath() !== requestingSourceFile.getFilePath())
        ) {
          declaration = decl;
          declarationSourceFile = sourceFile;
          break; // Found a suitable declaration
        }
      }

      // If no suitable declaration found, exit
      if (!declaration || !declarationSourceFile) {
        return;
      }

      const symbolName = symbol.getName();
      const sourceFilePath = path.relative(
        projectRoot,
        declarationSourceFile.getFilePath()
      );
      const contextKey = `${sourceFilePath}::${symbolName}`;

      if (!processedSymbols.has(contextKey)) {
        const declarationText = declaration.getFullText().trim();

        if (declarationText) {
          contextMap[contextKey] = declarationText;
          processedSymbols.add(contextKey);
        }
      }
    } catch (error) {
      console.error(
        `[SmartContext] Error getting context for symbol "${symbol.getName()}":`,
        error
      );
    }
  }
}

// --- Command Line Execution ---
async function run() {
  const args = process.argv.slice(2);
  if (args.length !== 1) {
    console.error(
      "Usage: node smartContext.js <relative_file_path | npm_package>"
    );
    process.exit(1);
  }

  const input = args[0];
  const projectRoot = process.cwd();

  // Check if input is a file path (contains a dot extension)
  if (/\.[a-zA-Z0-9]+$/.test(input)) {
    // Standard file context detection
    try {
      const context = await SmartContextDetectionService.getContextForFile(
        input,
        projectRoot
      );
      console.log(JSON.stringify(context, null, 2));
    } catch (error) {
      console.error("Error generating smart context:", error);
      console.log("{}"); // Output empty JSON on error
      process.exit(1);
    }
  } else {
    // If not a file, treat as package (e.g., lucide-react)
    if (input === "lucide-react") {
      // You can generalize this for other packages if desired!
      const exports = await getLucideExports();
      const { writeFileSync } = await import("fs");
      var fileName = "lucide-exports.json";
      writeFileSync(
        "./" + fileName,
        JSON.stringify({ lucideExports: exports }, null, 2)
      );
      process.stdout.write(fileName); // Only prints "lucide-exports.json" to stdout, no JSON!

      process.exit(0);
    }
    // Optionally, add other package handlers here
    else {
      console.error(`Unknown package mode for "${input}".`);
      process.exit(1);
    }
  }
}

// Execute the run function directly for ESM
run();
