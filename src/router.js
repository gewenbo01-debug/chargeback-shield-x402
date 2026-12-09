/**
 * Unified HTTP Router for ChargebackShield x402 (Vercel Serverless + Node HTTP).
 * Supports GET, HEAD, POST, OPTIONS cleanly. Paid endpoint accepts both GET and POST.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CANONICAL_URL, GUIDE_SLUGS, PRICING, SERVICE_ID, SERVICE_VERSION } from "./config.js";
import {
  buildLlmsTxt,
  buildMcpDiscovery,
  buildOpenApiSpec,
  buildRobotsTxt,
  buildSitemapXml,
  buildX402Discovery,
} from "./discovery.js";
import { evaluateDisputeDossier, scanMerchantUrl } from "./disputeEngine.js";
import { handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import { generateEvidencePdf } from "./pdfEngine.js";
import { buildZipBuffer, getKitManifest, verifyOnChainStablecoinOrder, verifyOrderToken } from "./txVerifier.js";
import { buildPaymentRequiredBody, encodeBase64Json, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICON_PATH = path.resolve(__dirname, "../public/icon.svg");
const OG_IMAGE_PATH = path.resolve(__dirname, "../public/og.png");

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization, Mcp-Session-Id",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function sendJson(res, status, data, extraHeaders = {}, isHead = false) {
  res.writeHead(status, corsHeaders({ "Content-Type": "application/json; charset=utf-8", ...extraHeaders }));
  res.end(isHead ? undefined : JSON.stringify(data, null, 2));
}

function sendText(res, status, text, contentType = "text/plain; charset=utf-8", isHead = false) {
  res.writeHead(status, corsHeaders({ "Content-Type": contentType }));
  res.end(isHead ? undefined : text);
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function getBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!host) return CANONICAL_URL;
  const proto =
    req.headers["x-forwarded-proto"] ||
    (String(host).startsWith("127.0.0.1") || String(host).startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function routeRequest(req, res, deps = {}) {
  const rawMethod = String(req.method || "GET").toUpperCase();
  if (rawMethod === "OPTIONS") {
    res.writeHead(204, corsHeaders());
    return res.end();
  }
  const isHead = rawMethod === "HEAD";
  const method = isHead ? "GET" : rawMethod;

  const baseUrl = getBaseUrl(req);
  const urlObj = new URL(req.url || "/", baseUrl);
  const pathname = urlObj.pathname;
  const query = Object.fromEntries(urlObj.searchParams.entries());

  if (pathname === "/icon.svg" && method === "GET") {
    return sendText(res, 200, fs.readFileSync(ICON_PATH, "utf8"), "image/svg+xml; charset=utf-8", isHead);
  }

  if (pathname === "/og.png" && method === "GET" && fs.existsSync(OG_IMAGE_PATH)) {
    res.writeHead(200, corsHeaders({ "Content-Type": "image/png" }));
    return res.end(isHead ? undefined : fs.readFileSync(OG_IMAGE_PATH));
  }

  if (pathname === "/api/health" && method === "GET") {
    return sendJson(res, 200, { ok: true, service: SERVICE_ID, version: SERVICE_VERSION }, {}, isHead);
  }

  if ((pathname === "/.well-known/x402.json" || pathname === "/.well-known/x402" || pathname === "/api/x402/catalog") && method === "GET") {
    return sendJson(res, 200, buildX402Discovery(baseUrl), {}, isHead);
  }

  if (pathname === "/.well-known/mcp.json" && method === "GET") {
    return sendJson(res, 200, buildMcpDiscovery(baseUrl), {}, isHead);
  }

  if (pathname === "/openapi.json" && method === "GET") {
    return sendJson(res, 200, buildOpenApiSpec(baseUrl), {}, isHead);
  }

  if (pathname === "/llms.txt" && method === "GET") {
    return sendText(res, 200, buildLlmsTxt(baseUrl), "text/plain; charset=utf-8", isHead);
  }

  if (pathname === "/robots.txt" && method === "GET") {
    return sendText(res, 200, buildRobotsTxt(baseUrl), "text/plain; charset=utf-8", isHead);
  }

  if (pathname === "/sitemap.xml" && method === "GET") {
    return sendText(res, 200, buildSitemapXml(baseUrl), "application/xml; charset=utf-8", isHead);
  }

  if (pathname === "/api/kit-manifest" && method === "GET") {
    return sendJson(res, 200, getKitManifest(), {}, isHead);
  }

  if (pathname === "/api/scan" && method === "GET") {
    const targetUrl = query.url || "https://sovereign-ai.psyverse.fun";
    try {
      const report = await scanMerchantUrl({ url: targetUrl, fetchFn: deps.fetchFn, lookupFn: deps.lookupFn });
      return sendJson(res, 200, report, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message, url: targetUrl }, {}, isHead);
    }
  }

  if (pathname === "/api/dossier-preview" && method === "GET") {
    const dossier = evaluateDisputeDossier({
      reasonCode: query.reasonCode,
      amountUsd: query.amountUsd,
      priorUndisputedTxCount: query.priorUndisputedTxCount,
      priorUndisputedDaysAgo: query.priorUndisputedDaysAgo,
      merchantName: query.merchantName,
      merchantDomain: query.merchantDomain,
      disputeId: query.disputeId,
    });
    return sendJson(res, 200, dossier, {}, isHead);
  }

  if (pathname === "/api/evidence.pdf" && (method === "GET" || rawMethod === "POST")) {
    let bodyParams = {};
    if (rawMethod === "POST") {
      try {
        bodyParams = await readJsonBody(req);
      } catch {
        bodyParams = {};
      }
    }
    const merged = { ...query, ...bodyParams };
    const pdfRes = generateEvidencePdf(merged);
    res.writeHead(
      200,
      corsHeaders({
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${pdfRes.filename}"`,
        "Content-Length": String(pdfRes.byteLength),
        "X-Evidence-Sha256": pdfRes.sha256,
      })
    );
    return res.end(isHead ? undefined : pdfRes.buffer);
  }

  if (pathname === "/api/dispute-dossier" && (method === "GET" || rawMethod === "POST")) {
    let bodyParams = {};
    if (rawMethod === "POST") {
      try {
        bodyParams = await readJsonBody(req);
      } catch {
        bodyParams = {};
      }
    }
    const merged = { ...query, ...bodyParams };
    const resourceUrl = `${baseUrl}/api/dispute-dossier`;
    const description =
      "Visa CE3.0 eligibility audit, tailored bank rebuttal narrative, and deterministic %PDF-1.4 evidence packet ($0.02 Base USDC).";

    const paymentPayload = extractPaymentHeader(req.headers);
    if (!paymentPayload) {
      const body402 = buildPaymentRequiredBody({
        amountAtomic: PRICING.dossierAtomic,
        resourceUrl,
        description,
      });
      return sendJson(res, 402, body402, { "PAYMENT-REQUIRED": encodeBase64Json(body402) }, isHead);
    }

    const verifyFn = deps.verifyAndSettle || verifyAndSettleX402;
    const settled = await verifyFn({
      headers: req.headers,
      amountAtomic: PRICING.dossierAtomic,
      resourceUrl,
      description,
      fetchFn: deps.fetchFn,
    });

    if (!settled.ok) {
      const body402 = {
        ...buildPaymentRequiredBody({ amountAtomic: PRICING.dossierAtomic, resourceUrl, description }),
        verificationFailedReason: settled.reason,
      };
      return sendJson(res, 402, body402, { "PAYMENT-REQUIRED": encodeBase64Json(body402) }, isHead);
    }

    const pdfRes = generateEvidencePdf(merged);
    const receipt = encodeBase64Json(settled.settlement || { success: true, payer: settled.payer });
    return sendJson(
      res,
      200,
      {
        mode: "dispute_dossier_paid",
        paid: true,
        payer: settled.payer,
        x402_settlement: settled.settlement,
        pdfFilename: pdfRes.filename,
        pdfSha256: pdfRes.sha256,
        pdfByteLength: pdfRes.byteLength,
        pdfBase64: pdfRes.pdfBase64,
        dossier: pdfRes.dossier,
      },
      { "PAYMENT-RESPONSE": receipt, "X-PAYMENT-RESPONSE": receipt },
      isHead
    );
  }

  if (pathname === "/api/verify-tx" && rawMethod === "POST") {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { verified: false, error: "Invalid JSON body" });
    }
    const result = await verifyOnChainStablecoinOrder({
      chain: body.chain || "base",
      txHash: body.txHash || "",
      minAmountUsd: PRICING.kitUsd,
      fetchFn: deps.fetchFn,
    });
    return sendJson(res, result.verified ? 200 : 400, result);
  }

  if (pathname === "/api/download-kit" && method === "GET") {
    const verified = verifyOrderToken(query.token || "");
    if (!verified.valid) {
      return sendJson(
        res,
        402,
        {
          ok: false,
          reason: verified.reason,
          message: "Valid $29 CHARGEBACK-ORDER token required. Pay USDC/USDT on 5 EVM chains and submit txHash to POST /api/verify-tx.",
        },
        {},
        isHead
      );
    }
    const zipBuffer = buildZipBuffer();
    res.writeHead(
      200,
      corsHeaders({
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="chargeback-defense-kit-v1.0.zip"',
        "Content-Length": String(zipBuffer.length),
      })
    );
    return res.end(isHead ? undefined : zipBuffer);
  }

  if (pathname === "/mcp") {
    if (method === "GET") {
      return sendJson(res, 200, buildMcpDiscovery(baseUrl), {}, isHead);
    }
    if (rawMethod === "POST") {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
      }
      const mcpRes = await handleMcpRequest({ body, headers: req.headers, baseUrl }, deps);
      return sendJson(res, mcpRes.status, mcpRes.body, mcpRes.headers || {}, isHead);
    }
  }

  if (pathname === "/badge.svg" && method === "GET") {
    const targetUrl = query.url || "https://sovereign-ai.psyverse.fun";
    try {
      const report = await scanMerchantUrl({ url: targetUrl, fetchFn: deps.fetchFn, lookupFn: deps.lookupFn });
      return sendText(res, 200, renderBadgeSvg(report), "image/svg+xml; charset=utf-8", isHead);
    } catch {
      return sendText(res, 200, renderBadgeSvg({ url: targetUrl, grade: "C", score: 65 }), "image/svg+xml; charset=utf-8", isHead);
    }
  }

  if ((pathname === "/report" || pathname.startsWith("/report/")) && method === "GET") {
    const targetUrl = query.url || "https://sovereign-ai.psyverse.fun";
    try {
      const report = await scanMerchantUrl({ url: targetUrl, fetchFn: deps.fetchFn, lookupFn: deps.lookupFn });
      return sendText(res, 200, renderReportPage(report, baseUrl), "text/html; charset=utf-8", isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message, url: targetUrl }, {}, isHead);
    }
  }

  if (pathname.startsWith("/guides/") && method === "GET") {
    const slug = pathname.replace(/^\/guides\//, "").replace(/\/+$/, "");
    const guide = GUIDE_SLUGS.find((g) => g.slug === slug);
    if (!guide) return sendJson(res, 404, { error: "Guide not found" }, {}, isHead);
    return sendText(res, 200, renderGuidePage(guide, baseUrl), "text/html; charset=utf-8", isHead);
  }

  if (pathname === "/" && method === "GET") {
    return sendText(res, 200, renderHomePage(baseUrl), "text/html; charset=utf-8", isHead);
  }

  return sendJson(res, 404, { error: "not_found", path: pathname }, {}, isHead);
}
