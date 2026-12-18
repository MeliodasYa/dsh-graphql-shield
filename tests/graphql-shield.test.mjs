import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("Catches GraphQL introspection, missing depth limits, batching, stack leak & N+1 loops", () => {
  const dirty = `
const server = new ApolloServer({
  typeDefs,
  resolvers,
  introspection: true,
  allowBatchedHttpRequests: true,
  includeStacktraceInErrorResponses: true,
});
export const resolvers = {
  Query: {
    orders: async (_, __, ctx) => items.map(async (item) => ctx.prisma.user.findUnique({ where: { id: item.userId } })),
  },
};
`;
  const rules = new Set(scanText(dirty, "src/server.ts").map((f) => f.ruleId));
  for (const r of [
    "GQL_MISSING_DEPTH_OR_COST_LIMIT",
    "GQL_INTROSPECTION_ENABLED_IN_PROD",
    "GQL_BATCHING_UNBOUNDED",
    "GQL_RAW_STACK_EXPOSED",
    "GQL_RESOLVER_N_PLUS_ONE_LOOP",
  ]) {
    assert.ok(rules.has(r), r);
  }
});

test("AST guard generator validates depth/aliases at runtime and passes self-audit", async () => {
  assert.equal(generate({ input: "maxDepth=0" }).ok, false);
  const res = generate({ input: "maxDepth=2 maxAliases=1 maxDirectives=3 maxBatch=2" });
  assert.equal(res.ok, true);
  assert.equal(scanText(res.code, "src/gql-guard.ts").length, 0);

  const mod = await import("data:text/javascript," + encodeURIComponent(res.code));
  const errors = [];
  const visitor = mod.createGraphqlArmorRule()({ reportError: (e) => errors.push(e.message) });
  visitor.OperationDefinition({
    selectionSet: {
      selections: [{
        kind: "Field",
        alias: { value: "a1" },
        selectionSet: {
          selections: [{
            kind: "Field",
            alias: { value: "a2" },
            selectionSet: { selections: [{ kind: "Field", selectionSet: null }] },
          }],
        },
      }],
    },
  });
  assert.ok(errors.some((m) => m.includes("Alias count") || m.includes("Query depth")));
  assert.throws(() => mod.assertBatchLimit([1, 2, 3]));
  assert.equal(mod.maskGraphqlError({ message: "SQLite internal leak", extensions: {} }).message, "Internal GraphQL execution error");
});

test("Cordis plugin registration enforces ownerAdmission 403/200", async () => {
  const routes = []; const tools = [];
  applyPlugin({
    inject(deps, fn) {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.push(t) } });
      if (deps.includes("webServer")) fn({ connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  assert.equal(tools.length, 2);
  let status = 0;
  const res = { headersSent: false, writeHead(s) { status = s; }, end() {} };
  await routes[0].handler({ url: "/dsh-graphql-shield/api/state", method: "GET" }, res, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ url: "/dsh-graphql-shield/api/state", method: "GET" }, res, { principal: { kind: "owner" } });
  assert.equal(status, 200);
});
