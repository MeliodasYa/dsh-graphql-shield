/**
 * GraphQL security & DoS scanner across Apollo, Yoga, GraphQL-js, Graphene & Strawberry (zero dependencies).
 */
import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js")) return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  if (ext !== ".py") src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => (ext === ".py" ? line.replace(/(^|\s)#.*$/, "$1") : line.replace(/(^|[^:"'`\\])\/\/.*$/, "$1")));
}

export function scanText(rawText, fileLabel = "src/graphql.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const fullCode = lines.join("\n");
  const hasDataLoader = /\bDataLoader\b|\bdataloader\b/.test(fullCode);
  const isResolverCtx = /resolver|Query|Mutation|graphql|strawberry|graphene/i.test(fullCode);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };
  const win = (a, b) => lines.slice(Math.max(0, a), Math.min(lines.length, b)).join("\n");

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;

    // 1. GQL_INTROSPECTION_ENABLED_IN_PROD
    const introM = /\bintrospection\s*:\s*true\b/.exec(code);
    if (introM && !/\bNODE_ENV\b/.test(win(i - 1, i + 2))) {
      push("GQL_INTROSPECTION_ENABLED_IN_PROD", "HIGH", i, introM.index,
        "`introspection: true` exposes the entire GraphQL type graph and private fields in production.",
        'Gate introspection strictly: `introspection: process.env.NODE_ENV !== "production"`.');
    }

    // 2. GQL_MISSING_DEPTH_OR_COST_LIMIT
    const srvM = /\b(?:new\s+ApolloServer|createYoga|graphqlHTTP|strawberry\.Schema|graphene\.Schema)\s*\(/.exec(code);
    if (srvM && !/\b(?:validationRules|depthLimit|maxDepth|QueryDepthLimiter|costLimit|DepthLimitExtension|createGraphqlArmorRule)\b/.test(win(i - 5, i + 16))) {
      push("GQL_MISSING_DEPTH_OR_COST_LIMIT", "HIGH", i, srvM.index,
        "GraphQL server initialized with no query depth, alias, or cost validation limit: deeply nested/aliased queries trigger CPU/memory DoS.",
        "Attach `validationRules: [createGraphqlArmorRule()]` (or `QueryDepthLimiter`) to bound selection depth and aliases.");
    }

    // 3. GQL_BATCHING_UNBOUNDED
    const batchM = /\ballowBatchedHttpRequests\s*:\s*true\b|\bArray\.isArray\s*\(\s*req\.body\s*\)/.exec(code);
    if (batchM && !/\.length\s*[><=!]|\bMAX_BATCH\b/.test(win(i, i + 5))) {
      push("GQL_BATCHING_UNBOUNDED", "HIGH", i, batchM.index,
        "Unbounded GraphQL HTTP query batching lets one HTTP request submit thousands of operations, bypassing per-request rate limits.",
        "Disable `allowBatchedHttpRequests` or cap `batch.length <= MAX_BATCH` before execution.");
    }

    // 4. GQL_RAW_STACK_EXPOSED
    const errM = /\bincludeStacktraceInErrorResponses\s*:\s*true\b|\bformatError\s*:\s*\(?\s*([A-Za-z_$][\w$]*)\s*\)?\s*=>\s*\1\s*[,};\r\n]/.exec(code);
    if (errM) {
      push("GQL_RAW_STACK_EXPOSED", "MEDIUM", i, errM.index,
        "Raw GraphQL error formatting leaks stack traces, SQL errors, or internal paths to API clients.",
        "Sanitize unexpected errors in `formatError` (`maskGraphqlError`) and set `includeStacktraceInErrorResponses: false`.");
    }

    // 5. GQL_RESOLVER_N_PLUS_ONE_LOOP
    if (isResolverCtx && !hasDataLoader) {
      const loopM = /\bfor\s*\([^)]*\bof\b[^)]*\)|\.(?:map|forEach)\s*\(\s*async\b|\bfor\s+\w+\s+in\s+\w+/.exec(code);
      if (loopM && /\b(?:prisma|db)\.\w+\.(?:find|get|select|update)|\b\.objects\.(?:get|filter)\s*\(/.test(win(i, i + 6))) {
        push("GQL_RESOLVER_N_PLUS_ONE_LOOP", "HIGH", i, loopM.index,
          "Per-item database query inside a GraphQL resolver loop creates an O(N) N+1 amplification bottleneck.",
          "Batch entity loads through a per-request `DataLoader` (or batch `WHERE id IN (...)` query).");
      }
    }
  }

  return findings;
}
