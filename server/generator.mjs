/**
 * Zero-dependency GraphQL AST depth/alias/directive validation rule, batch guard & error masker generator.
 */
export function generate({ input = "maxDepth=7 maxAliases=15 maxDirectives=20 maxBatch=5" } = {}) {
  const cfg = { maxDepth: 7, maxAliases: 15, maxDirectives: 20, maxBatch: 5 };
  for (const tok of String(input || "").trim().split(/\s+/).filter(Boolean)) {
    const eq = tok.indexOf("=");
    if (eq <= 0) {
      return { ok: false, error: "Provide key=value integer limits, e.g. 'maxDepth=7 maxAliases=15 maxDirectives=20 maxBatch=5'." };
    }
    const k = tok.slice(0, eq).trim().toLowerCase();
    const v = Number(tok.slice(eq + 1).trim());
    if (!Number.isInteger(v) || v < 1 || v > 500) {
      return { ok: false, error: `Limit '${k}' must be an integer between 1 and 500.` };
    }
    if (k === "maxdepth") cfg.maxDepth = v;
    else if (k === "maxaliases") cfg.maxAliases = v;
    else if (k === "maxdirectives") cfg.maxDirectives = v;
    else if (k === "maxbatch") cfg.maxBatch = v;
    else return { ok: false, error: `Unknown option '${k}'. Supported: maxDepth, maxAliases, maxDirectives, maxBatch.` };
  }

  const code = `// Zero-dependency GraphQL validation rule (compatible with graphql-js / Apollo / Yoga).
export const LIMITS = Object.freeze({
  maxDepth: ${cfg.maxDepth},
  maxAliases: ${cfg.maxAliases},
  maxDirectives: ${cfg.maxDirectives},
  maxBatch: ${cfg.maxBatch},
});

export function createGraphqlArmorRule(limits = LIMITS) {
  return function GraphqlArmorValidationRule(validationContext) {
    let aliases = 0;
    let directives = 0;
    const walkSelections = (selectionSet, depth, seenFragments) => {
      if (!selectionSet || !Array.isArray(selectionSet.selections)) return;
      if (depth > limits.maxDepth) {
        validationContext.reportError(new Error(\`Query depth \${depth} exceeds maxDepth \${limits.maxDepth}\`));
        return;
      }
      for (const sel of selectionSet.selections) {
        if (sel.directives?.length) {
          directives += sel.directives.length;
          if (directives > limits.maxDirectives) {
            validationContext.reportError(new Error(\`Directives count exceeds maxDirectives \${limits.maxDirectives}\`));
            return;
          }
        }
        if (sel.kind === "Field") {
          if (sel.alias) aliases += 1;
          if (aliases > limits.maxAliases) {
            validationContext.reportError(new Error(\`Alias count exceeds maxAliases \${limits.maxAliases}\`));
            return;
          }
          walkSelections(sel.selectionSet, depth + 1, seenFragments);
        } else if (sel.kind === "InlineFragment") {
          walkSelections(sel.selectionSet, depth, seenFragments);
        } else if (sel.kind === "FragmentSpread") {
          const fname = sel.name?.value;
          if (fname && !seenFragments.has(fname)) {
            seenFragments.add(fname);
            const frag = validationContext.getFragment?.(fname);
            if (frag) walkSelections(frag.selectionSet, depth, seenFragments);
          }
        }
      }
    };
    return {
      OperationDefinition(node) {
        walkSelections(node.selectionSet, 1, new Set());
      },
    };
  };
}

export function assertBatchLimit(payload, maxBatch = LIMITS.maxBatch) {
  if (Array.isArray(payload) && payload.length > maxBatch) {
    throw new Error(\`GraphQL batch size \${payload.length} exceeds limit \${maxBatch}\`);
  }
}

export function maskGraphqlError(formattedError) {
  if (formattedError?.extensions?.code === "BAD_USER_INPUT") return formattedError;
  return {
    message: "Internal GraphQL execution error",
    extensions: { code: formattedError?.extensions?.code || "INTERNAL_SERVER_ERROR" },
  };
}

// Usage: new ApolloServer({ typeDefs, resolvers, introspection: process.env.NODE_ENV !== "production", includeStacktraceInErrorResponses: false, validationRules: [createGraphqlArmorRule()], formatError: maskGraphqlError });
`;

  return { ok: true, limits: cfg, code };
}
