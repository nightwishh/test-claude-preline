// @ts-nocheck
// babel-plugin-inject-jsx-meta.ts
import type { PluginObj, PluginPass } from "@babel/core";

function isIntrinsicElement(openingEl: any): boolean {
  const name = openingEl.name;
  return name.type === "JSXIdentifier" && /^[a-z]/.test(name.name);
}

function isCustomComponent(openingEl: any): boolean {
  const name = openingEl.name;
  return name.type === "JSXIdentifier" && /^[A-Z]/.test(name.name);
}

function shouldProcessElement(openingEl: any): boolean {
  return isIntrinsicElement(openingEl) || isCustomComponent(openingEl);
}

function hasAttr(openingEl: any, attrName: string): boolean {
  return openingEl.attributes.some(
    (a: any) => a.type === "JSXAttribute" && a.name?.name === attrName
  );
}

function getSingleTextChild(parent: any): string | undefined {
  // Filter out empty expression containers; keep everything else
  const filtered = parent.children.filter((c: any) => {
    if (c.type === "JSXExpressionContainer") {
      return c.expression.type !== "JSXEmptyExpression";
    }
    return true;
  });

  if (filtered.length !== 1) return undefined;
  const only = filtered[0];

  if (only.type === "JSXText") {
    const txt = only.value.trim();
    return txt || undefined;
  }

  if (only.type === "JSXExpressionContainer") {
    const expr = only.expression;
    if (expr.type === "StringLiteral") return expr.value;
    if (expr.type === "TemplateLiteral" && expr.expressions.length === 0) {
      return expr.quasis.map((q: any) => q.value.cooked ?? "").join("");
    }
  }

  return undefined;
}

/** Build a safe, minimal content snapshot from simple props + sole text child */
function buildContent(openingEl: any, parent: any): Record<string, unknown> {
  const allowedStringProps = new Set([
    "className",
    "id",
    "name",
    "type",
    "href",
    "src",
    "alt",
    "title",
    "value",
    "placeholder",
    "role",
  ]);

  const content: Record<string, unknown> = {};

  for (const a of openingEl.attributes) {
    if (a.type !== "JSXAttribute" || !a.name) continue;
    const key = a.name.name as string;
    const isAriaOrData = /^aria-|^data-/.test(key);
    const allow = allowedStringProps.has(key) || isAriaOrData;

    if (!a.value) {
      content[key] = true; // bare boolean attribute
      continue;
    }

    if (a.value.type === "StringLiteral") {
      if (allow) content[key] = a.value.value;
      continue;
    }

    if (a.value.type === "JSXExpressionContainer") {
      const expr = a.value.expression;

      if (expr.type === "StringLiteral") {
        if (allow) content[key] = expr.value;
        continue;
      }
      if (expr.type === "TemplateLiteral" && expr.expressions.length === 0) {
        if (allow) content[key] = expr.quasis.map((q: any) => q.value.cooked ?? "").join("");
        continue;
      }
      if (expr.type === "BooleanLiteral") {
        content[key] = expr.value;
        continue;
      }
      if (expr.type === "NumericLiteral") {
        content[key] = expr.value;
        continue;
      }
      // Skip complex expressions
    }
  }

  if (parent) {
    const txt = getSingleTextChild(parent);
    if (txt) content.text = txt;
  }

  return content;
}

export default function injectJsxMeta({ types: t }: { types: any }): PluginObj<PluginPass> {
  return {
    name: "inject-jsx-meta",
    visitor: {
      JSXOpeningElement(path: any, state: any) {
        const openingEl = path.node;
        if (!shouldProcessElement(openingEl)) return;

        // Always use the current file being processed (where the JSX instance is located)
        // not the component definition file
        const fileAbs = state.file?.opts?.filename || state.filename || "";
        if (!fileAbs) return; // Skip if we can't determine the file

        const cwd = process.cwd().replace(/\\/g, "/");
        const normalizedPath = fileAbs.replace(/\\/g, "/");
        const rawRel = normalizedPath.startsWith(cwd + "/")
          ? normalizedPath.slice(cwd.length + 1)
          : normalizedPath;

        let fileRel = rawRel;
        const srcIndex = normalizedPath.indexOf("/src/");

        if (srcIndex !== -1) {
          fileRel = normalizedPath.slice(srcIndex);
        } else if (normalizedPath.startsWith("src/")) {
          fileRel = normalizedPath;
        }

        if (!fileRel.startsWith("/")) {
          fileRel = "/" + fileRel;
        }

        const fileName = fileRel.split("/").pop() || fileRel;

        // Ensure we're not processing library components themselves
        // Only process when we're in actual usage files (not definition files)
        if (fileRel.includes("library/components/")) {
          return; // Skip processing when we're inside the library component definition
        }

        const loc = openingEl.loc?.start;
        if (!loc) return;

        const line = String(loc.line);
        const column = String(loc.column);
        const tag = openingEl.name.type === "JSXIdentifier" ? openingEl.name.name : "element";
        const compName = tag;

        const parentEl =
          path.parentPath?.node?.type === "JSXElement" ? path.parentPath.node : null;

        const contentObj = buildContent(openingEl, parentEl);
        const contentEncoded = encodeURIComponent(JSON.stringify(contentObj));

        const elementId = `${fileRel}:${line}:${column}`;

        const attrs: Array<[string, string]> = [
          ["data-element-id", elementId],
          ["data-element-name", tag],
          ["data-component-path", fileRel],
          ["data-component-line", line],
          ["data-component-file", fileName],
          ["data-component-name", compName],
          ["data-component-content", contentEncoded],
          ["data-component-id", elementId],
        ];

        for (const [name, value] of attrs) {
          if (!hasAttr(openingEl, name)) {
            openingEl.attributes.push(
              t.jsxAttribute(t.jsxIdentifier(name), t.stringLiteral(value))
            );
          }
        }
      },
    },
  };
}
