/**
 * Machine-readable discovery documents & XML sitemap for ChargebackShield x402.
 */

import { GUIDE_SLUGS, PAY_TO_ADDRESS, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";

export function buildX402Discovery(baseUrl) {
  return {
    version: 2,
    service: SERVICE_ID,
    name: SERVICE_NAME,
    network: "eip155:8453",
    payTo: PAY_TO_ADDRESS,
    resources: [`${baseUrl}/api/dispute-dossier`],
    endpoints: [
      {
        path: "/api/dispute-dossier",
        method: "GET",
        methods: ["GET", "POST"],
        priceUsd: PRICING.dossierUsd,
        amountAtomic: PRICING.dossierAtomic,
        description:
          "Visa CE3.0 eligibility audit, tailored bank rebuttal narrative, and deterministic %PDF-1.4 evidence packet ($0.02 Base USDC).",
      },
    ],
    freeEndpoints: ["/api/health", "/api/scan", "/api/evidence.pdf", "/api/kit-manifest", "/mcp"],
  };
}

export function buildOpenApiSpec(baseUrl) {
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-dependency Visa Compelling Evidence 3.0 (CE3.0) & Stripe dispute evidence PDF generator and 10-point merchant chargeback vulnerability scanner over REST, MCP, and Base USDC x402.",
      "x-guidance":
        "Use FREE GET /api/scan?url=https://example.com to audit a storefront's 10 chargeback defenses, and FREE GET/POST /api/evidence.pdf to generate a sample Visa CE3.0 PDF. Use PAID GET/POST /api/dispute-dossier ($0.02 Base USDC via x402) for full CE3.0 scoring, win-probability math, tailored rebuttal narrative, and base64 PDF packet.",
      contact: {
        name: "GeWenbo (gewenbo.eth)",
        email: "gewenbo888@gmail.com",
        url: "https://psyverse.fun/payment",
      },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { operationId: "healthCheck", summary: "Service health", security: [], responses: { 200: { description: "OK" } } },
      },
      "/api/scan": {
        get: {
          operationId: "scanMerchantChargebackPosture",
          summary: "Free SSRF-safe 10-point merchant checkout & policy chargeback audit",
          security: [],
          parameters: [{ name: "url", in: "query", required: false, schema: { type: "string", format: "uri" } }],
          responses: { 200: { description: "Chargeback defense posture JSON" } },
        },
      },
      "/api/evidence.pdf": {
        get: {
          operationId: "downloadEvidencePdf",
          summary: "Generate deterministic pure-Node A4 Visa CE3.0 / Stripe dispute evidence PDF",
          security: [],
          responses: { 200: { description: "application/pdf binary packet" } },
        },
      },
      "/api/dispute-dossier": {
        get: {
          operationId: "getPaidDisputeDossier",
          summary: "Full CE3.0 dispute dossier, bank rebuttal & base64 PDF packet ($0.02 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: String(PRICING.dossierUsd), currency: "USD" },
          },
          parameters: [
            { name: "reasonCode", in: "query", required: false, schema: { type: "string" } },
            { name: "amountUsd", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            200: { description: "Full dispute dossier JSON + PDF base64" },
            402: { description: "x402 Payment Required" },
          },
        },
        post: {
          operationId: "postPaidDisputeDossier",
          summary: "Full CE3.0 dispute dossier & base64 PDF packet via POST ($0.02 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: String(PRICING.dossierUsd), currency: "USD" },
          },
          responses: {
            200: { description: "Full dispute dossier JSON + PDF base64" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/verify-tx": {
        post: {
          operationId: "verifyKitOrder",
          summary: "Verify 5-chain USDC/USDT txHash ($29 Defense Kit) and issue download token",
          security: [],
          responses: { 200: { description: "Order verified and download token issued" } },
        },
      },
    },
  };
}

export function buildMcpDiscovery(baseUrl) {
  return {
    mcpVersion: "2024-11-05",
    name: SERVICE_NAME,
    serverId: SERVICE_ID,
    version: SERVICE_VERSION,
    transport: "streamable-http",
    endpoint: `${baseUrl}/mcp`,
    openapi: `${baseUrl}/openapi.json`,
    x402: `${baseUrl}/.well-known/x402.json`,
    tools: [
      "audit_merchant_dispute_posture",
      "evaluate_ce30_dispute_case",
      "inspect_chargeback_defense_kit",
      "generate_paid_dispute_dossier",
    ],
  };
}

export function buildLlmsTxt(baseUrl) {
  const guideLines = GUIDE_SLUGS.map((g) => `- ${g.title}: ${baseUrl}/guides/${g.slug}`);
  return `# ${SERVICE_NAME}

> Zero-dependency Visa Compelling Evidence 3.0 (CE3.0) & Stripe dispute evidence PDF generator and 10-point merchant chargeback vulnerability scanner over REST, MCP, and Base USDC x402.

## Free Endpoints & Tools
- Free Merchant Chargeback Audit: ${baseUrl}/api/scan?url=https://sovereign-ai.psyverse.fun
- Free Visa CE3.0 Dispute Evidence PDF: ${baseUrl}/api/evidence.pdf?reasonCode=10.4&amountUsd=149
- Remote MCP Endpoint (Streamable HTTP): ${baseUrl}/mcp
- Shareable Posture Report: ${baseUrl}/report?url=https://sovereign-ai.psyverse.fun
- README SVG Badge: ${baseUrl}/badge.svg?url=https://sovereign-ai.psyverse.fun

## Paid Endpoints (x402 Base USDC)
- Full CE3.0 Dispute Dossier + Rebuttal + PDF Packet ($0.02 USDC, GET or POST): ${baseUrl}/api/dispute-dossier?reasonCode=10.4&amountUsd=149
- OpenAPI Spec: ${baseUrl}/openapi.json
- x402 Discovery: ${baseUrl}/.well-known/x402.json

## ChargebackShield Defense Kit ($29 Digital Product)
- Instant 5-chain USDC/USDT Checkout: ${baseUrl}/#checkout
- Sovereign AI Builder Bundle ($59): https://sovereign-ai.psyverse.fun

## Chargeback & CE3.0 Guides
${guideLines.join("\n")}
`;
}

export function buildRobotsTxt(baseUrl) {
  return `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

Sitemap: ${baseUrl}/sitemap.xml
`;
}

export function buildSitemapXml(baseUrl) {
  const urls = ["/", ...GUIDE_SLUGS.map((g) => `/guides/${g.slug}`)];
  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${baseUrl}${u}</loc>
    <changefreq>weekly</changefreq>
    <priority>${u === "/" ? "1.0" : "0.8"}</priority>
  </url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}
