/**
 * dsh-graphql-shield — Browser UI (Apple HIG GraphQL Shield Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-graphql-shield",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-graphql-shield-panel";
    const SIDE_ID = "dsh-graphql-shield-side";
    const API_BASE = "/dsh-graphql-shield/api";
    const STYLE_ID = "dsh-graphql-shield-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "GraphQL Shield",
        "subtitle": "Introspection · Missing Depth/Cost Rules · Array Batching · Stack Leaks · Resolver N+1",
        "auditTab": "GraphQL Risks",
        "guardTab": "AST Guard Gen",
        "hits": "GraphQL Risks",
        "scanBtn": "Audit GraphQL",
        "genBtn": "Generate AST Guard",
        "noScan": "Click Audit GraphQL to find nested/aliased DoS openings, exposed introspection, and resolver N+1 loops.",
        "cleanMsg": "No GraphQL depth, batching, introspection, error-leak, or N+1 issues detected."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "GraphQL Shield 接口防护盾",
        "subtitle": "生产内省开启 · 缺深度/别名限制 · 无限批量请求 · 堆栈泄露 · Resolver N+1",
        "auditTab": "安全隐患",
        "guardTab": "AST 规则生成",
        "hits": "安全隐患",
        "scanBtn": "审计 GraphQL",
        "genBtn": "生成 AST 校验规则",
        "noScan": "点击「审计 GraphQL」，抓出能用深层嵌套或别名轰炸打挂节点的 GraphQL 配置缺陷。",
        "cleanMsg": "未发现 GraphQL 深度缺失、无限批量或 N+1 隐患，Schema 稳健又安全！"
      }
    };

    const CSS = `
.gq-root { --gq-bg:#f5f5f7; --gq-surface:#ffffff; --gq-glass:rgba(255,255,255,0.78); --gq-fill:rgba(118,118,128,0.12); --gq-border:rgba(60,60,67,0.12); --gq-text:#1d1d1f; --gq-text-2:rgba(29,29,31,0.68); --gq-blue:#0071e3; --gq-green:#248a3d; --gq-red:#d70015; --gq-red-tint:rgba(255,59,48,0.14); --gq-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --gq-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--gq-font); color:var(--gq-text); background:var(--gq-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .gq-root,[data-theme="dark"] .gq-root,[data-color-mode="dark"] .gq-root { --gq-bg:#000000; --gq-surface:#1c1c1e; --gq-glass:rgba(28,28,30,0.78); --gq-fill:rgba(118,118,128,0.24); --gq-border:rgba(255,255,255,0.12); --gq-text:#f5f5f7; --gq-text-2:rgba(245,245,247,0.70); --gq-blue:#0a84ff; --gq-green:#30d158; --gq-red:#ff453a; --gq-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .gq-root { --gq-bg:#000000; --gq-surface:#1c1c1e; --gq-glass:rgba(28,28,30,0.78); --gq-fill:rgba(118,118,128,0.24); --gq-border:rgba(255,255,255,0.12); --gq-text:#f5f5f7; --gq-text-2:rgba(245,245,247,0.70); --gq-blue:#0a84ff; --gq-green:#30d158; --gq-red:#ff453a; --gq-red-tint:rgba(255,69,58,0.18); } }
.gq-num { font-variant-numeric:tabular-nums; }
.gq-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--gq-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--gq-border); flex-wrap:wrap; }
.gq-seg { display:inline-flex; padding:2px; gap:2px; background:var(--gq-fill); border-radius:10px; }
.gq-seg button { border:0; background:transparent; color:var(--gq-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.gq-seg button[aria-selected="true"] { background:var(--gq-surface); color:var(--gq-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.gq-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--gq-fill); color:var(--gq-text); }
.gq-btn-primary { background:var(--gq-blue); color:#fff; }
.gq-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.gq-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.gq-card { background:var(--gq-surface); border:1px solid var(--gq-border); border-radius:14px; padding:13px 15px; }
.gq-kpi-label { font-size:11px; color:var(--gq-text-2); font-weight:500; }
.gq-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.gq-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--gq-border); background:var(--gq-fill); cursor:pointer; }
.gq-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.gq-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--gq-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--gq-text); font-family:var(--gq-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M12 3L20 7.5L20 16.5L12 21L4 16.5L4 7.5L12 3M12 3L20 16.5L4 16.5L12 3" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "gq-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("maxDepth=7 maxAliases=15 maxDirectives=20 maxBatch=5");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "gq-root" },
        h("div", { className: "gq-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--gq-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "gq-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "gq-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "gq-btn gq-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "gq-body" },
          h("div", { className: "gq-bento gq-num" },
            h("div", { className: "gq-card" }, h("div", { className: "gq-kpi-label" }, t.filesScanned), h("div", { className: "gq-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "gq-card" }, h("div", { className: "gq-kpi-label" }, t.hits), h("div", { className: "gq-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--gq-red)" : "var(--gq-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "gq-card" }, h("div", { className: "gq-kpi-label" }, t.critical), h("div", { className: "gq-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--gq-red)" : "var(--gq-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "gq-card" }, h("div", { className: "gq-kpi-label" }, t.liveAlerts), h("div", { className: "gq-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "gq-card", style: { color: "var(--gq-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "gq-card", style: { color: "var(--gq-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "gq-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--gq-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "gq-badge", style: { background: "var(--gq-red-tint)", color: "var(--gq-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--gq-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--gq-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "gq-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "gq-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "gq-btn gq-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--gq-mono)", fontSize: 11.5, background: "var(--gq-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "gq-pill gq-num", onClick, title: "Open GraphQL Shield" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `GQL · ${c} risks` : "GQL · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 83, label: () => "GraphQL Shield" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "GraphQL Shield",
          guide: [{ id: "gqguide", order: 73, title: () => "GraphQL Shield", description: () => "GraphQL DoS & Security Auditor" }],
        }), "dsh-graphql-shield: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-graphql-shield-hdr", order: 55 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
