import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertSafePublicUrl, evaluateDisputeDossier, scanMerchantUrl } from "../src/disputeEngine.js";
import { generateEvidencePdf } from "../src/pdfEngine.js";
import { routeRequest } from "../src/router.js";
import { buildZipBuffer, issueOrderToken, verifyOnChainStablecoinOrder, verifyOrderToken } from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

const MOCK_HTML = `<!doctype html><html><head>
<title>Acme SaaS</title><link rel="canonical" href="https://acme.example/"/>
</head><body>
<p>Acme SaaS Inc. $29 one-time or monthly subscription, cancel anytime. 14-day refund policy.</p>
<a href="/terms">Terms</a> <a href="/privacy">Privacy</a>
<a href="mailto:support@acme.example">Support</a>
<p>Instant download receipt + Base USDC 0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C</p>
</body></html>`;

async function mockLookup(host) {
  if (host === "acme.example" || host === "sovereign-ai.psyverse.fun") return [{ address: "93.184.216.34", family: 4 }];
  if (host === "rebind.example") return [{ address: "127.0.0.1", family: 4 }];
  return [];
}

async function mockFetch(url, init = {}) {
  const s = String(url);
  if (s.includes("acme.example") || s.includes("sovereign-ai.psyverse.fun")) {
    return new Response(MOCK_HTML, {
      status: 200,
      headers: { "strict-transport-security": "max-age=31536000" },
    });
  }
  if (init.method === "POST" && (s.includes("arbitrum") || s.includes("mainnet.base.org"))) {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        result: {
          status: "0x1",
          from: "0x1111111111111111111111111111111111111111",
          logs: [
            {
              address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
              topics: [
                "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
                "0x0000000000000000000000001111111111111111111111111111111111111111",
                "0x000000000000000000000000240c74a953fc04fe8cd713c68b53e94d9b449f8c",
              ],
              data: "0x0000000000000000000000000000000000000000000000000000000001ba8140", // 29,000,000 = $29
            },
          ],
        },
      }),
      { status: 200 }
    );
  }
  return new Response("{}", { status: 404 });
}

// 1. SSRF checks
await assert.rejects(() => assertSafePublicUrl("http://127.0.0.1/admin", mockLookup), /Blocked private IP/);
await assert.rejects(() => assertSafePublicUrl("https://rebind.example/", mockLookup), /Blocked DNS resolution/);
await assert.rejects(() => assertSafePublicUrl("http://localhost:3000/", mockLookup), /Blocked internal/);
const scanRes = await scanMerchantUrl({ url: "https://acme.example/", fetchFn: mockFetch, lookupFn: mockLookup });
assert.equal(scanRes.score, 100);
assert.equal(scanRes.grade, "A");
console.log("PASS: SSRF guard & 10-point merchant chargeback scanner");

// 2. Visa CE3.0 evaluator & PDF 1.4 generator
const ce30Ok = evaluateDisputeDossier({ reasonCode: "10.4", priorUndisputedTxCount: 2, priorUndisputedDaysAgo: 150 });
assert.equal(ce30Ok.ce30.eligible, true);
assert.equal(ce30Ok.assessment.grade, "A");
const ce30Fail = evaluateDisputeDossier({ reasonCode: "10.4", priorUndisputedTxCount: 1, priorUndisputedDaysAgo: 40 });
assert.equal(ce30Fail.ce30.eligible, false);
const pdf = generateEvidencePdf({ reasonCode: "10.4", amountUsd: 199 });
assert.ok(pdf.buffer.toString("utf8").startsWith("%PDF-1.4"));
assert.ok(pdf.buffer.toString("utf8").includes("%%EOF"));
assert.ok(pdf.byteLength > 1500);
console.log("PASS: Visa CE3.0 evaluator & pure-Node PDF 1.4 generator");

// 3. 5-chain stablecoin verifier + ZIP + HMAC
const orderRes = await verifyOnChainStablecoinOrder({
  chain: "arbitrum",
  txHash: "0x" + "a".repeat(64),
  fetchFn: mockFetch,
});
assert.equal(orderRes.verified, true);
assert.equal(orderRes.token, "USDT");
assert.equal(orderRes.amountUsd, 29);
assert.equal(verifyOrderToken(orderRes.orderToken).valid, true);
const zipBuf = buildZipBuffer();
assert.equal(zipBuf.slice(0, 2).toString(), "PK");
console.log("PASS: 5-chain stablecoin verifier, HMAC token & PKZIP");

// 4. HTTP server integration (GET + POST 402-first + PDF + MCP + HEAD)
const server = http.createServer((req, res) => routeRequest(req, res, { fetchFn: mockFetch, lookupFn: mockLookup }));
server.listen(0, "127.0.0.1");
await once(server, "listening");
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

try {
  for (const p of [
    "/",
    "/icon.svg",
    "/.well-known/x402.json",
    "/.well-known/mcp.json",
    "/openapi.json",
    "/llms.txt",
    "/sitemap.xml",
    "/robots.txt",
    "/api/health",
    "/api/kit-manifest",
    "/api/scan?url=https://acme.example/",
    "/api/dossier-preview?reasonCode=10.4&amountUsd=149",
    "/api/evidence.pdf?reasonCode=10.4&amountUsd=149",
    "/badge.svg?url=https://acme.example/",
    "/report?url=https://acme.example/",
    "/guides/stripe-visa-ce3-evidence-template",
  ]) {
    const r = await fetch(`${baseUrl}${p}`);
    assert.equal(r.status, 200, `Expected 200 on ${p}`);
  }
  const headHome = await fetch(`${baseUrl}/`, { method: "HEAD" });
  assert.equal(headHome.status, 200);
  const headMap = await fetch(`${baseUrl}/sitemap.xml`, { method: "HEAD" });
  assert.equal(headMap.status, 200);

  for (const method of ["GET", "POST"]) {
    const r402 = await fetch(`${baseUrl}/api/dispute-dossier?reasonCode=10.4&amountUsd=149`, { method });
    assert.equal(r402.status, 402, `Expected 402 on ${method} /api/dispute-dossier`);
    assert.ok(r402.headers.get("payment-required"));
    assert.ok((r402.headers.get("access-control-expose-headers") || "").toLowerCase().includes("payment-response"));
    const body = await r402.json();
    assert.equal(body.accepts[0].amount, "20000");
    assert.ok(body.extensions?.bazaar?.discoverable);
  }

  const tok = issueOrderToken({ payer: "0x1111", chain: "base", txHash: "0x" + "b".repeat(64), amountUsd: 29 });
  const zipRes = await fetch(`${baseUrl}/api/download-kit?token=${encodeURIComponent(tok)}`);
  assert.equal(zipRes.status, 200);

  const mcpList = await fetch(`${baseUrl}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  const mcpJson = await mcpList.json();
  assert.equal(mcpJson.result.tools.length, 4);
  for (const t of mcpJson.result.tools) {
    assert.equal(t.annotations?.readOnlyHint, true);
    assert.equal(t.inputSchema?.additionalProperties, false);
  }
  console.log("PASS: All HTTP routes, HEAD, dual GET/POST 402, PDF, ZIP & MCP annotations");
} finally {
  server.close();
}

// 5. stdio MCP round-trip
const child = spawn(process.execPath, [path.join(PROJECT_ROOT, "bin/cli.mjs"), "--stdio"], {
  stdio: ["pipe", "pipe", "pipe"],
});
child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "evaluate_ce30_dispute_case", arguments: { reasonCode: "10.4", amountUsd: 199 } } }) + "\n");
child.stdin.end();
let stdout = "";
for await (const chunk of child.stdout) stdout += chunk.toString();
const parsed = JSON.parse(stdout.trim());
assert.ok(parsed.result.content[0].text.includes("ELIGIBLE"));
console.log("PASS: stdio MCP round-trip verified");
