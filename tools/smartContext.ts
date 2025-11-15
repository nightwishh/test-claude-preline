import {
  Project,
  SourceFile,
  SyntaxKind,
  ImportDeclaration,
  Symbol,
  Node,
} from "ts-morph";
import * as path from "path";
import * as fs from "fs";
import { log } from "console";

/**
 * SmartContextDetectionService
 *
 * Analyzes a file to detect relevant dependencies (imports, components, hooks, types)
 * and extracts the minimal necessary code context from those dependencies using ts-morph.
 */
export class SmartContextDetectionService {
  /**
   * Gathers context for a specific file within a project.
   * @param targetFilePath - Relative path to the target file from the project root.
   * @param projectRoot - Absolute path to the project root directory inside the container.
   * @returns A record mapping "filePath::symbolName" to the exported code snippet.
   */
  static async getContextForFile(
    targetFilePath: string,
    projectRoot: string
  ): Promise<Record<string, string>> {
    const contextMap: Record<string, string> = {};
    const processedSymbols = new Set<string>(); // Track "filePath::symbolName" to avoid duplicates

    try {
      const absoluteTargetPath = path.resolve(projectRoot, targetFilePath);
      if (!fs.existsSync(absoluteTargetPath)) {
        console.error(
          `[SmartContext] Target file not found: ${absoluteTargetPath}`
        );
        return {}; // Return empty on file not found
      }

      const project = new Project({
        tsConfigFilePath: path.resolve(projectRoot, "tsconfig.json"),
        // Add source files gradually to improve performance if needed
      });

      // Add the target file FIRST
      const targetSourceFile = project.addSourceFileAtPath(absoluteTargetPath);
      // THEN load its dependencies recursively
      await SmartContextDetectionService.addDependenciesRecursive(
        targetSourceFile,
        project,
        projectRoot
      );

      // --- Analyze Imports ---
      const imports = targetSourceFile.getImportDeclarations();
      for (const importDeclaration of imports) {
        await SmartContextDetectionService.analyzeImportDeclaration(
          importDeclaration,
          projectRoot,
          contextMap,
          processedSymbols
        );
      }

      // --- Analyze JSX Components ---
      targetSourceFile
        .getDescendantsOfKind(SyntaxKind.JsxOpeningElement)
        .forEach((jsxTag: any) => {
          SmartContextDetectionService.analyzeJsxElement(
            jsxTag,
            targetSourceFile, // Pass target file to check if definition is external
            projectRoot,
            contextMap,
            processedSymbols
          );
        });

      // --- (Optional) Analyze Hook Usage ---
      targetSourceFile
        .getDescendantsOfKind(SyntaxKind.CallExpression)
        .forEach((callExpr: any) => {
          SmartContextDetectionService.analyzeHookUsage(
            callExpr,
            targetSourceFile, // Pass target file
            projectRoot,
            contextMap,
            processedSymbols
          );
        });
    } catch (error) {
      console.error(
        `[SmartContext] Error processing file ${targetFilePath}:`,
        error
      );
      return {}; // Return empty context on error
    }

    return contextMap;
  }

  /**
   * Recursively adds dependencies of a source file to the project.
   */
  private static async addDependenciesRecursive(
    sourceFile: SourceFile,
    project: Project,
    projectRoot: string,
    visited = new Set<string>()
  ): Promise<void> {
    const filePath = sourceFile.getFilePath();
    if (visited.has(filePath)) {
      return;
    }
    visited.add(filePath);
    // console.log(`[SmartContext] Visiting: ${path.relative(projectRoot, filePath)}`);

    const imports = sourceFile.getImportDeclarations();
    for (const imp of imports) {
      try {
        const depSourceFile = imp.getModuleSpecifierSourceFile();
        if (depSourceFile) {
          // Only recurse into files within the project root and not node_modules
          const relativePath = path.relative(
            projectRoot,
            depSourceFile.getFilePath()
          );
          if (
            !relativePath.startsWith("..") &&
            !depSourceFile.isFromExternalLibrary() &&
            !depSourceFile.isInNodeModules()
          ) {
            // Check if file exists before adding - handles potential resolution issues
            if (fs.existsSync(depSourceFile.getFilePath())) {
              project.addSourceFileAtPath(depSourceFile.getFilePath()); // Ensure file is in project
              await this.addDependenciesRecursive(
                depSourceFile,
                project,
                projectRoot,
                visited
              );
            } else {
              // console.warn(`[SmartContext] Dependency file not found, skipping recursion: ${depSourceFile.getFilePath()}`);
            }
          }
        }
      } catch (resolveError) {
        log(resolveError);
        // console.warn(`[SmartContext] Could not resolve import '${imp.getModuleSpecifierValue()}' in ${filePath}. Skipping. Error: ${resolveError}`);
      }
    }
  }

  /**
   * Analyzes a single import declaration and adds context for imported symbols.
   */
  private static async analyzeImportDeclaration(
    importDeclaration: ImportDeclaration,
    projectRoot: string,
    contextMap: Record<string, string>,
    processedSymbols: Set<string>
  ): Promise<void> {
    const sourceFile = importDeclaration.getModuleSpecifierSourceFile();

    if (
      !sourceFile ||
      sourceFile.isFromExternalLibrary() ||
      sourceFile.isInNodeModules()
    ) {
      // console.log(`[SmartContext] Skipping import from external/unresolved module: ${moduleSpecifier}`);
      return; // Skip unresolved or external modules
    }

    // Handle named imports: import { Name1, Name2 } from './module';
    const namedImports = importDeclaration.getNamedImports();
    for (const namedImport of namedImports) {
      const symbol = namedImport.getNameNode().getSymbol(); // Get symbol for the name itself
      if (symbol) {
        // Find the original symbol if this is an alias
        const originalSymbol = symbol.getAliasedSymbol() ?? symbol;
        await SmartContextDetectionService.addSymbolDeclarationContext(
          originalSymbol,
          sourceFile, // The file where the original symbol is defined
          projectRoot,
          contextMap,
          processedSymbols
        );
      }
    }

    // Handle default import: import DefaultName from './module';
    const defaultImport = importDeclaration.getDefaultImport();
    if (defaultImport) {
      const symbol = defaultImport.getSymbol();
      if (symbol) {
        const originalSymbol = symbol.getAliasedSymbol() ?? symbol;
        await SmartContextDetectionService.addSymbolDeclarationContext(
          originalSymbol,
          sourceFile,
          projectRoot,
          contextMap,
          processedSymbols
        );
      }
    }

    // Handle namespace import: import * as Namespace from './module';
    // Namespace imports are complex to analyze for specific usages.
    // We'll skip adding detailed context for them for now to keep it focused.
    // const namespaceImport = importDeclaration.getNamespaceImport();
    // if (namespaceImport) { ... }
  }

  /**
   * Analyzes a JSX opening element to find component definitions.
   */
  private static analyzeJsxElement(
    jsxTag: any,
    requestingSourceFile: SourceFile, // The file where the JSX tag appears
    projectRoot: string,
    contextMap: Record<string, string>,
    processedSymbols: Set<string>
  ): void {
    const tagNameNode = jsxTag.getTagNameNode();
    const tagName = tagNameNode.getText();

    // Basic check: if tag starts with uppercase, assume it's a component
    // Exclude intrinsic elements like <React.Fragment> or <Namespace.Component>
    if (tagName.match(/^[A-Z]/) && !tagName.includes(".")) {
      const symbol = tagNameNode.getSymbol();
      if (symbol) {
        // Find the original symbol if aliased
        const originalSymbol = symbol.getAliasedSymbol() ?? symbol;
        const declarations = originalSymbol.getDeclarations();

        for (const declaration of declarations) {
          const declarationSourceFile = declaration.getSourceFile();
          // Only add context if the component is defined in a *different* file
          if (
            declarationSourceFile.getFilePath() !==
            requestingSourceFile.getFilePath()
          ) {
            SmartContextDetectionService.addSymbolDeclarationContext(
              originalSymbol, // Pass the symbol itself
              declarationSourceFile, // Pass the file where it's declared
              projectRoot,
              contextMap,
              processedSymbols
            );
            // Assuming one declaration is sufficient context for a component symbol
            break;
          }
        }
      } else {
        // console.warn(`[SmartContext] Could not find symbol for JSX tag: ${tagName}`);
      }
    }
  }

  /**
   * Analyzes a function call expression to potentially identify hook usage.
   */
  private static analyzeHookUsage(
    callExpr: any,
    requestingSourceFile: SourceFile,
    projectRoot: string,
    contextMap: Record<string, string>,
    processedSymbols: Set<string>
  ): void {
    const expression = callExpr.getExpression();
    const symbol = expression.getSymbol();

    // Basic check for hooks (starts with 'use', not part of standard library/React)
    if (
      symbol &&
      symbol.getName().startsWith("use") &&
      symbol.getName().length > 3
    ) {
      const originalSymbol = symbol.getAliasedSymbol() ?? symbol;
      const declarations = originalSymbol.getDeclarations();

      for (const declaration of declarations) {
        const declarationSourceFile = declaration.getSourceFile();
        // Check if defined in a different file and not a standard lib/node_module
        if (
          declarationSourceFile.getFilePath() !==
            requestingSourceFile.getFilePath() &&
          !declarationSourceFile.isFromExternalLibrary() &&
          !declarationSourceFile.isInNodeModules()
        ) {
          SmartContextDetectionService.addSymbolDeclarationContext(
            originalSymbol,
            declarationSourceFile,
            projectRoot,
            contextMap,
            processedSymbols
          );
          break; // Assume first declaration is sufficient
        }
      }
    }
  }

  /**
   * Finds the declaration for a symbol and adds its text to the context map.
   * Uses the symbol directly instead of just the name.
   */
  private static async addSymbolDeclarationContext(
    symbol: Symbol,
    declarationSourceFile: SourceFile, // The source file where the symbol is declared
    projectRoot: string,
    contextMap: Record<string, string>,
    processedSymbols: Set<string>
  ): Promise<void> {
    try {
      const declarations = symbol.getDeclarations();
      if (!declarations || declarations.length === 0) {
        // console.warn(`[SmartContext] No declarations found for symbol "${symbol.getName()}" in ${declarationSourceFile.getBaseName()}`);
        return;
      }

      // Use the first declaration (common case)
      const declaration = declarations[0];
      const symbolName = symbol.getName(); // Get the actual name from the symbol
      const sourceFilePath = path.relative(
        projectRoot,
        declarationSourceFile.getFilePath()
      );
      const contextKey = `${sourceFilePath}::${symbolName}`;

      if (!processedSymbols.has(contextKey)) {
        // Get the text of the relevant ancestor node (e.g., function, class, interface, variable statement)
        let contextNode: Node | undefined = declaration;
        if (Node.isVariableDeclaration(declaration)) {
          contextNode = declaration.getFirstAncestorByKind(
            SyntaxKind.VariableStatement
          );
        } else if (Node.isBindingElement(declaration)) {
          // Handle destructured variables - might need parent VariableDeclarationList/VariableStatement
          contextNode = declaration.getFirstAncestorByKind(
            SyntaxKind.VariableStatement
          );
        } else if (Node.isExportSpecifier(declaration)) {
          // If the declaration is just an export specifier, we need the original declaration
          const localSymbol = declaration.getLocalTargetSymbol();
          if (localSymbol && localSymbol.getDeclarations().length > 0) {
            contextNode = localSymbol.getDeclarations()[0]; // Use the local declaration
            // Recurse slightly to get the statement if needed
            if (Node.isVariableDeclaration(contextNode)) {
              contextNode = contextNode.getFirstAncestorByKind(
                SyntaxKind.VariableStatement
              );
            }
          } else {
            contextNode = undefined; // Cannot find local definition
          }
        }
        // Add other cases if needed (e.g., EnumMember -> EnumDeclaration)

        const declarationText =
          contextNode?.getFullText().trim() ?? declaration.getFullText().trim();

        if (declarationText) {
          contextMap[contextKey] = declarationText;
          processedSymbols.add(contextKey);
          // console.log(`[SmartContext] Added context for: ${contextKey}`);
        } else {
          // console.warn(`[SmartContext] Could not extract text for declaration of "${symbolName}" in ${sourceFilePath}`);
        }
      }
    } catch (error) {
      console.error(
        `[SmartContext] Error getting context for symbol "${symbol.getName()}" in ${declarationSourceFile.getBaseName()}:`,
        error
      );
    }
  }
}

// --- Command Line Execution ---
async function run() {
  const args = process.argv.slice(2);
  if (args.length !== 1) {
    console.error("Usage: node smartContext.js <relative_file_path>");
    process.exit(1);
  }

  const relativeFilePath = args[0];
  // Assume the script is run from the project root within the container
  const projectRoot = process.cwd(); // e.g., /app/my-react-app

  try {
    const context = await SmartContextDetectionService.getContextForFile(
      relativeFilePath,
      projectRoot
    );
    // Output the context map as JSON to stdout
    console.log(JSON.stringify(context, null, 2));
  } catch (error) {
    console.error("Error generating smart context:", error);
    // Output empty JSON on error to avoid breaking the C# parsing
    console.log("{}");
    process.exit(1);
  }
}

// Execute the run function if the script is called directly
if (require.main === module) {
  run();
}
