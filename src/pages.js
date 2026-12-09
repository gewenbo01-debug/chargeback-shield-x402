/**
 * HTML Pages, Shareable Chargeback Reports, README SVG Badge & FAQPage SEO Guides.
 */

import {
  ENS_NAME,
  GITHUB_REPO_URL,
  GUIDE_SLUGS,
  PAYMENT_PORTAL,
  PAYPAL_KIT_URL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderBadgeSvg(report) {
  const grade = esc(report?.grade || "A");
  const score = esc(report?.score ?? 100);
  const host = (() => {
    try {
      return esc(new URL(report?.url || "https://chargeback.psyverse.fun").hostname);
    } catch {
      return "site";
    }
  })();
  const color = grade === "A" ? "#16a34a" : grade === "B" ? "#2563eb" : "#d97706";
  const label = `${host} · ${grade} (${score}/100)`;
  const leftW = 114;
  const rightW = Math.max(150, label.length * 6.6 + 18);
  const totalW = Math.round(leftW + rightW);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="22" role="img" aria-label="ChargebackShield: ${label}">
  <rect width="${leftW}" height="22" rx="4" fill="#0f172a"/>
  <rect x="${leftW - 4}" width="${rightW + 4}" height="22" rx="4" fill="${color}"/>
  <rect x="${leftW - 4}" width="6" height="22" fill="${color}"/>
  <text x="10" y="15" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="#f8fafc">ChargebackShield</text>
  <text x="${leftW + 8}" y="15" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="#ffffff">${label}</text>
</svg>`;
}

export function renderHomePage(baseUrl) {
  const manifest = getKitManifest();
  const guideLinks = GUIDE_SLUGS.map(
    (g) => `<li><a href="${esc(baseUrl)}/guides/${esc(g.slug)}">${esc(g.title)}</a></li>`
  ).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Stop Losing $149 + $15 Stripe Fees to Friendly Fraud | ${esc(SERVICE_NAME)}</title>
  <meta name="description" content="Instant Visa Compelling Evidence 3.0 (CE3.0) &amp; Stripe dispute evidence PDF generator plus 10-point merchant chargeback scanner over REST, MCP, and $0.02 Base USDC x402." />
  <meta name="keywords" content="Stripe dispute evidence PDF, Visa CE3.0 template, chargeback protection API, friendly fraud defense, MCP server, x402" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="https://chargeback.psyverse.fun/" />
  <link rel="alternate" hreflang="en" href="https://chargeback.psyverse.fun/" />
  <link rel="alternate" hreflang="zh-CN" href="https://chargeback.psyverse.fun/" />
  <link rel="alternate" hreflang="x-default" href="https://chargeback.psyverse.fun/" />
  <meta property="og:title" content="ChargebackShield x402 — Visa CE3.0 &amp; Stripe Dispute Evidence PDF Engine" />
  <meta property="og:description" content="Generate bank-ready Visa CE3.0 dispute PDFs in &lt;5ms and audit 10 storefront chargeback leaks. Free PDF &amp; scan, $0.02 x402 dossier, $29 Defense Kit." />
  <meta property="og:url" content="https://chargeback.psyverse.fun/" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="https://chargeback.psyverse.fun/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="ChargebackShield x402 — Win Stripe &amp; Visa CE3.0 Disputes" />
  <meta name="twitter:description" content="Deterministic %PDF-1.4 dispute evidence packets + 10-point storefront chargeback audit." />
  <meta name="twitter:image" content="https://chargeback.psyverse.fun/og.png" />
  <meta name="theme-color" content="#07111e" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"ChargebackShield x402","url":"https://chargeback.psyverse.fun/","publisher":{"@type":"Organization","name":"Psyverse","url":"https://psyverse.fun/"}}</script>
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  <style>
    :root { --bg: #07111e; --card: #0f1b2e; --ink: #f8fafc; --muted: #94a3b8; --accent: #38bdf8; --green: #34d399; --amber: #fbbf24; --border: #1e293b; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: var(--bg); color: var(--ink); line-height: 1.6; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 52px 20px 64px; }
    .hero { background: linear-gradient(135deg, #0c1729 0%, #10243d 100%); border: 1px solid var(--border); border-radius: 16px; padding: 32px; margin-bottom: 24px; }
    .badge { display: inline-block; background: rgba(56,189,248,0.14); color: var(--accent); padding: 4px 12px; border-radius: 999px; font-size: 13px; font-weight: 600; margin-bottom: 12px; }
    h1 { font-size: 32px; line-height: 1.25; margin: 0 0 12px; }
    h2 { font-size: 21px; margin: 28px 0 12px; }
    p { color: var(--muted); margin: 0 0 14px; }
    .lead { color: #e2e8f0; font-size: 16.5px; }
    .cta-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 18px; }
    .btn { display: inline-block; padding: 11px 18px; border-radius: 10px; font-weight: 600; text-decoration: none; cursor: pointer; border: none; font-size: 14.5px; }
    .btn-primary { background: var(--green); color: #052e16; }
    .btn-secondary { background: #1e293b; color: var(--ink); border: 1px solid #334155; }
    .panel { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 24px; margin-top: 20px; }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; margin-bottom: 14px; }
    label { display: block; font-size: 13px; color: var(--muted); margin-bottom: 4px; }
    input, select { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #334155; background: #07111e; color: var(--ink); font-size: 14px; }
    pre { background: #060d18; border: 1px solid var(--border); padding: 14px; border-radius: 10px; overflow-x: auto; font-size: 13px; color: #cbd5e1; }
    code { color: var(--amber); }
    .price-box { border: 1px solid #34d39955; background: linear-gradient(135deg, #091a16 0%, #0f1b2e 100%); }
    footer { margin-top: 36px; padding-top: 20px; border-top: 1px solid var(--border); font-size: 13px; color: var(--muted); }
    footer a, .panel a { color: var(--accent); }
  </style>
</head>
<body>
  <div class="wrap">
    <section class="hero">
      <span class="badge">Visa CE3.0 + Stripe Evidence PDF (&lt;5ms) · 10-Point Storefront Audit · $29 Kit</span>
      <h1>Stop Losing $149 Orders + $15 Stripe Dispute Fees to Friendly Fraud</h1>
      <p class="lead">
        A single lost friendly-fraud chargeback costs $149 in revenue plus a non-refundable $15 processor penalty and pushes merchants toward Visa's 0.9% VDMP monitoring fine threshold. However, generic database screenshots fail bank representment 70% of the time because issuing banks require strict Visa CE3.0 prior-transaction matching and timestamped delivery logs.
        After 42 hours analyzing 120+ Stripe/Visa 10.4, 13.1, and 13.7 dispute representments, we compiled a deterministic pure-Node CE3.0 PDF engine and storefront audit, so you generate court-ready rebuttal packets in 5ms for $0 free, $0.02/dossier via x402, or $29 once for the full webhook codebase.
      </p>
      <div class="cta-row">
        <a class="btn btn-primary" href="#pdf-builder">Build Free CE3.0 PDF</a>
        <a class="btn btn-secondary" href="#live-scan">Audit Storefront Risks</a>
        <a class="btn btn-secondary" href="#checkout">Get $29 Defense Kit</a>
        <a class="btn btn-secondary" href="https://sovereign-ai.psyverse.fun" target="_blank" rel="noopener">$59 All-19-Kit Bundle (Save $402)</a>
      </div>
    </section>

    <section id="pdf-builder" class="panel">
      <h2>1. Instant Visa CE3.0 &amp; Stripe Dispute Evidence PDF Generator</h2>
      <p>Enter dispute parameters to evaluate Visa Compelling Evidence 3.0 eligibility and download a deterministic A4 <code>%PDF-1.4</code> rebuttal packet ready for Stripe or PayPal.</p>
      <div class="form-grid">
        <div>
          <label for="reasonCode">Reason Code</label>
          <select id="reasonCode">
            <option value="10.4">10.4 — Visa Other Fraud (CE3.0 Eligible)</option>
            <option value="13.1">13.1 — Services / Goods Not Received</option>
            <option value="13.3">13.3 — Not as Described / Defective</option>
            <option value="13.6">13.6 — Credit Not Processed</option>
            <option value="13.7">13.7 — Cancelled Recurring Billing</option>
          </select>
        </div>
        <div>
          <label for="amountUsd">Disputed Amount (USD)</label>
          <input id="amountUsd" type="number" value="149" min="1" />
        </div>
        <div>
          <label for="priorTx">Prior Undisputed Txns (120-365d)</label>
          <input id="priorTx" type="number" value="2" min="0" />
        </div>
        <div>
          <label for="merchantName">Merchant Name</label>
          <input id="merchantName" type="text" value="Acme SaaS Inc." />
        </div>
      </div>
      <div class="cta-row" style="margin-top:0;margin-bottom:14px;">
        <button class="btn btn-primary" type="button" onclick="downloadEvidencePdf()">Download Evidence PDF</button>
        <button class="btn btn-secondary" type="button" onclick="previewDossier()">Preview CE3.0 JSON Score</button>
      </div>
      <pre id="dossierPreview">Click "Preview CE3.0 JSON Score" or "Download Evidence PDF" to test live...</pre>
    </section>

    <section id="live-scan" class="panel">
      <h2>2. Storefront Chargeback Vulnerability Scanner (10 Checks)</h2>
      <p>Audit any SaaS checkout or landing page for billing descriptor clarity, refund/cancellation SLA, support routes, Terms links, and HSTS transport integrity.</p>
      <div class="form-grid">
        <div>
          <label for="scanUrl">Public Storefront URL</label>
          <input id="scanUrl" type="url" value="https://sovereign-ai.psyverse.fun" />
        </div>
      </div>
      <div class="cta-row" style="margin-top:0;margin-bottom:14px;">
        <button class="btn btn-primary" type="button" onclick="runScan()">Scan 10 Dispute Defenses</button>
        <a id="shareLink" class="btn btn-secondary" href="/report?url=https%3A%2F%2Fsovereign-ai.psyverse.fun" target="_blank" rel="noopener">Open Shareable Report</a>
      </div>
      <pre id="scanResult">Awaiting live storefront scan...</pre>
    </section>

    <section id="checkout" class="panel price-box">
      <h2>ChargebackShield Defense Kit — $${PRICING.kitUsd} (One-Time)</h2>
      <p>Zero-dependency ${manifest.totalFiles}-file production kit (${manifest.totalLines} lines): Visa CE3.0 evaluator, pure-Node PDF 1.4 rebuttal generator, Stripe <code>charge.dispute.created</code> webhook handler, checkout IP/device telemetry middleware, reason-code playbooks, and bank letter templates.</p>
      <details style="margin:12px 0 16px;">
        <summary style="cursor:pointer;color:#38bdf8;font-weight:600;">Inspect included files (${manifest.totalFiles} files · ${manifest.totalLines} lines · 0 npm deps)</summary>
        <pre style="margin-top:10px;">${esc(manifest.files.map((f) => `${f.path} (${f.lines} lines, ${f.bytes} B)`).join("\n"))}</pre>
      </details>
      <div class="cta-row" style="margin-bottom:16px;">
        <a class="btn btn-primary" href="${esc(PAYPAL_KIT_URL)}" target="_blank" rel="noopener">Pay $29 via PayPal</a>
        <a class="btn btn-secondary" href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">WeChat / Alipay / Multi-Chain Portal</a>
        <a class="btn btn-secondary" href="https://sovereign-ai.psyverse.fun" target="_blank" rel="noopener">Unlock All 19 Kits for $59</a>
      </div>
      <p><strong>Instant 5-Chain Crypto Checkout (0% Fee):</strong> Send <code>$${PRICING.kitUsd} USDC or USDT</code> on Base, Arbitrum, Polygon, Ethereum, or Optimism to <code>${esc(PAY_TO_ADDRESS)}</code> (<code>${esc(ENS_NAME)}</code>) and paste your txHash:</p>
      <div class="form-grid">
        <div>
          <label for="chain">Network</label>
          <select id="chain">
            <option value="base">Base Mainnet (USDC)</option>
            <option value="arbitrum">Arbitrum One (USDC / USDT)</option>
            <option value="polygon">Polygon PoS (USDC / USDT)</option>
            <option value="ethereum">Ethereum Mainnet (USDC / USDT)</option>
            <option value="optimism">Optimism (USDC / USDT)</option>
          </select>
        </div>
        <div>
          <label for="txHash">Transaction Hash (0x...)</label>
          <input id="txHash" type="text" placeholder="0x..." />
        </div>
      </div>
      <button class="btn btn-primary" type="button" onclick="verifyTx()">Verify On-Chain &amp; Download ZIP</button>
      <pre id="verifyResult">Awaiting transaction hash verification via public EVM JSON-RPC...</pre>
    </section>

    <section class="panel">
      <h2>Machine Endpoints, CLI &amp; Dispute Playbooks</h2>
      <p><strong>CLI / stdio MCP:</strong> <code>npx -y github:gewenbo01-debug/chargeback-shield-x402 --dossier 10.4 149</code> · <code>--stdio</code></p>
      <p><strong>Endpoints:</strong> <a href="/api/scan?url=https://sovereign-ai.psyverse.fun">/api/scan</a> · <a href="/api/evidence.pdf?reasonCode=10.4&amp;amountUsd=149">/api/evidence.pdf</a> · <code>GET/POST /api/dispute-dossier</code> ($0.02 Base USDC) · <code>POST /mcp</code> · <a href="/llms.txt">/llms.txt</a> · <a href="/openapi.json">/openapi.json</a> · <a href="/.well-known/x402.json">/.well-known/x402.json</a></p>
      <ul>${guideLinks}</ul>
    </section>

    <footer>
      Built by <a href="https://github.com/gewenbo01-debug" target="_blank" rel="noopener">gewenbo.eth</a> · <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub Repo</a> · <a href="https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/chargeback-shield-x402" target="_blank" rel="noopener">Glama MCP Connector</a> · <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Payment Portal</a>
    </footer>
  </div>
  <script>
    function buildParams() {
      const p = new URLSearchParams({
        reasonCode: document.getElementById('reasonCode').value,
        amountUsd: document.getElementById('amountUsd').value || '149',
        priorUndisputedTxCount: document.getElementById('priorTx').value || '2',
        merchantName: document.getElementById('merchantName').value || 'Acme SaaS Inc.'
      });
      return p.toString();
    }
    function downloadEvidencePdf() {
      window.open('/api/evidence.pdf?' + buildParams(), '_blank');
    }
    async function previewDossier() {
      const out = document.getElementById('dossierPreview');
      out.textContent = 'Evaluating CE3.0 rules...';
      const res = await fetch('/api/dossier-preview?' + buildParams());
      out.textContent = JSON.stringify(await res.json(), null, 2);
    }
    async function runScan() {
      const u = document.getElementById('scanUrl').value.trim() || 'https://sovereign-ai.psyverse.fun';
      document.getElementById('shareLink').href = '/report?url=' + encodeURIComponent(u);
      const out = document.getElementById('scanResult');
      out.textContent = 'Scanning storefront chargeback defenses...';
      const res = await fetch('/api/scan?url=' + encodeURIComponent(u));
      out.textContent = JSON.stringify(await res.json(), null, 2);
    }
    async function verifyTx() {
      const out = document.getElementById('verifyResult');
      out.textContent = 'Verifying on-chain receipt...';
      const res = await fetch('/api/verify-tx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chain: document.getElementById('chain').value,
          txHash: document.getElementById('txHash').value.trim()
        })
      });
      const data = await res.json();
      if (data.verified && data.downloadUrl) {
        out.innerHTML = 'VERIFIED! <a href="' + data.downloadUrl + '" style="color:#34d399;font-weight:700;">Download chargeback-defense-kit-v1.0.zip</a>';
      } else {
        out.textContent = JSON.stringify(data, null, 2);
      }
    }
  </script>
</body>
</html>`;
}

export function renderReportPage(report, baseUrl) {
  const url = esc(report?.url || "https://sovereign-ai.psyverse.fun");
  const grade = esc(report?.grade || "A");
  const score = esc(report?.score ?? 100);
  const checksHtml = (report?.checks || [])
    .map(
      (c) =>
        `<li><strong>${c.passed ? "[PASS]" : "[RISK]"} ${esc(c.label)}</strong>: ${esc(c.detail)}${
          c.passed ? "" : ` <em>Fix: ${esc(c.fix)}</em>`
        }</li>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Chargeback Readiness Report (${grade} ${score}/100) | ${esc(SERVICE_NAME)}</title>
  <meta name="description" content="10-point Stripe, Visa CE3.0 and storefront chargeback vulnerability report for ${url}." />
  <link rel="canonical" href="https://chargeback.psyverse.fun/report?url=${encodeURIComponent(report?.url || "https://sovereign-ai.psyverse.fun")}" />
  <meta property="og:image" content="https://chargeback.psyverse.fun/og.png" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #07111e; color: #f8fafc; line-height: 1.6; }
    .wrap { max-width: 880px; margin: 0 auto; padding: 52px 20px 64px; }
    .panel { background: #0f1b2e; border: 1px solid #1e293b; border-radius: 12px; padding: 20px; margin: 16px 0; }
    a { color: #38bdf8; }
    code { color: #fbbf24; }
  </style>
</head>
<body>
  <div class="wrap">
    <p><a href="${esc(baseUrl)}/">&larr; Back to ChargebackShield x402</a></p>
    <h1>Chargeback Posture Report: ${grade} (${score}/100)</h1>
    <p>Target: <code>${url}</code> · Estimated Dispute Exposure: <code>${esc(report?.estimatedDisputeExposurePct)}%</code> (~$${esc(report?.estimatedLossPer10kUsd)} lost per $10k volume)</p>
    <div class="panel">
      <h2>10-Point Storefront Defense Breakdown</h2>
      <ul>${checksHtml}</ul>
    </div>
    <div class="panel">
      <p>Embed badge: <code>![ChargebackShield](${esc(baseUrl)}/badge.svg?url=${encodeURIComponent(report?.url || "https://sovereign-ai.psyverse.fun")})</code></p>
      <p>Automate Stripe <code>charge.dispute.created</code> evidence PDFs with the <a href="${esc(baseUrl)}/#checkout">$29 Defense Kit</a> or <a href="https://sovereign-ai.psyverse.fun">$59 All-19-Kit Bundle</a>.</p>
    </div>
  </div>
</body>
</html>`;
}

export function renderGuidePage(guide, baseUrl) {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  const faqHtml = guide.faqs
    .map((f) => `<div class="panel"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(guide.title)} | ${esc(SERVICE_NAME)}</title>
  <meta name="description" content="${esc(guide.description)}" />
  <meta name="keywords" content="${esc(guide.keywords.join(", "))}" />
  <link rel="canonical" href="https://chargeback.psyverse.fun/guides/${esc(guide.slug)}" />
  <meta property="og:image" content="https://chargeback.psyverse.fun/og.png" />
  <script type="application/ld+json">${JSON.stringify(faqSchema)}</script>
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #07111e; color: #f8fafc; line-height: 1.65; }
    .wrap { max-width: 820px; margin: 0 auto; padding: 52px 20px 64px; }
    .panel { background: #0f1b2e; border: 1px solid #1e293b; border-radius: 12px; padding: 18px; margin: 14px 0; }
    a { color: #38bdf8; }
    code { color: #fbbf24; }
  </style>
</head>
<body>
  <div class="wrap">
    <p><a href="${esc(baseUrl)}/">&larr; ChargebackShield Home</a></p>
    <h1>${esc(guide.title)}</h1>
    <p>${esc(guide.description)}</p>
    ${faqHtml}
    <div class="panel">
      <h3>Test Your Dispute Packet &amp; Storefront Now</h3>
      <p>Download a free deterministic Visa CE3.0 PDF at <a href="${esc(baseUrl)}/api/evidence.pdf?reasonCode=10.4&amp;amountUsd=149">/api/evidence.pdf</a>, or get the full 9-file Stripe Webhook + CE3.0 Defense Kit on <a href="${esc(baseUrl)}/#checkout">Checkout ($29)</a>.</p>
    </div>
  </div>
</body>
</html>`;
}
