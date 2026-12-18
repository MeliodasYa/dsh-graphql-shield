# dsh-graphql-shield

Zero-token GraphQL DoS & security auditor for Apollo, Yoga, GraphQL-js, Graphene and Strawberry: flags production introspection enabled, missing depth/cost/alias limits, unbounded array batching, N+1 queries inside resolvers without DataLoader, and raw error stack leaks, plus an AST guard generator.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `graphql_shield_scan`: Scan JS/TS and Python GraphQL servers/resolvers for missing depth limits, production introspection, unbounded HTTP batching, raw stack exposure, and N+1 loops without DataLoader.
- `graphql_shield_generate_guard`: Generate zero-dependency GraphQL AST depth/alias/directive validation rules + error masker + batch guard from 'maxDepth=7 maxAliases=15 maxDirectives=20 maxBatch=5'.

## Develop

```bash
npm run check
```

## License

MIT
