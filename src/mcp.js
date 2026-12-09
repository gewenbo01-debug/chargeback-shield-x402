/**
 * Streamable HTTP & stdio MCP Server for ChargebackShield x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import { evaluateDisputeDossier, scanMerchantUrl } from "./disputeEngine.js";
import { generateEvidencePdf } from "./pdfEngine.js";
import { getKitManifest } from "./txVerifier.js";
import { buildPaymentRequiredBody, encodeBase64Json, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "audit_merchant_dispute_posture",
    description:
      "Free SSRF-safe live scan of a merchant storefront or SaaS site across 10 chargeback-prevention defenses (refund policy, support route, Terms link, billing identity, HSTS, receipt signals).",
    annotations: {
      title: "Audit Merchant Chargeback Posture (Free)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        url: { type: "string", format: "uri", description: "Public http/https URL of the merchant site" },
      },
      required: ["url"],
    },
  },
  {
    name: "evaluate_ce30_dispute_case",
    description:
      "Free deterministic Visa Compelling Evidence 3.0 (CE3.0) eligibility check, win-probability score, required evidence checklist, and rebuttal narrative.",
    annotations: {
      title: "Evaluate Visa CE3.0 Dispute Case (Free)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        reasonCode: { type: "string", description: "Reason code: 10.4, 13.1, 13.3, 13.6, or 13.7" },
        amountUsd: { type: "number", description: "Disputed amount in USD" },
        priorUndisputedTxCount: { type: "number", description: "Count of prior undisputed transactions from same customer" },
        priorUndisputedDaysAgo: { type: "number", description: "Age in days of prior undisputed transactions (120-365 for CE3.0)" },
      },
    },
  },
  {
    name: "inspect_chargeback_defense_kit",
    description:
      "Inspect the 9-file manifest, line counts, and 5-chain USDC/USDT checkout details for the $29 ChargebackShield Defense Kit ZIP.",
    annotations: {
      title: "Inspect $29 Chargeback Defense Kit",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: "generate_paid_dispute_dossier",
    description:
      "Compile full Visa CE3.0 dispute dossier, custom bank rebuttal narrative, and deterministic base64 %PDF-1.4 evidence packet ($0.02 Base USDC via x402).",
    annotations: {
      title: "Generate Paid Dispute Evidence PDF Dossier (x402 Paid)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        reasonCode: { type: "string", description: "Reason code (10.4, 13.1, 13.3, 13.6, 13.7)" },
        amountUsd: { type: "number", description: "Disputed charge amount in USD" },
        disputeId: { type: "string", description: "Processor dispute ID (e.g. dp_1QX...)" },
        merchantName: { type: "string", description: "Merchant business name" },
      },
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message, data = undefined) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: "2.0", id: id ?? null, error };
}

export async function handleMcpRequest({ body, headers = {}, baseUrl }, deps = {}) {
  if (!body || typeof body !== "object") {
    return { status: 400, body: jsonRpcError(null, -32600, "Invalid JSON-RPC request") };
  }

  const { id, method, params = {} } = body;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return { status: 204, body: null };
  }

  if (method === "initialize") {
    return {
      status: 200,
      body: jsonRpcResult(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_NAME, version: SERVICE_VERSION },
      }),
    };
  }

  if (method === "ping") {
    return { status: 200, body: jsonRpcResult(id, {}) };
  }

  if (method === "tools/list") {
    return { status: 200, body: jsonRpcResult(id, { tools: TOOL_LIST }) };
  }

  if (method !== "tools/call") {
    return { status: 404, body: jsonRpcError(id, -32601, `Unknown MCP method: ${method}`) };
  }

  const toolName = params?.name;
  const args = params?.arguments || {};

  try {
    if (toolName === "audit_merchant_dispute_posture") {
      const target = args.url || "https://sovereign-ai.psyverse.fun";
      const report = await scanMerchantUrl({ url: target, fetchFn: deps.fetchFn, lookupFn: deps.lookupFn });
      return {
        status: 200,
        body: jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(report, null, 2) }] }),
      };
    }

    if (toolName === "evaluate_ce30_dispute_case") {
      const dossier = evaluateDisputeDossier(args);
      return {
        status: 200,
        body: jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(dossier, null, 2) }] }),
      };
    }

    if (toolName === "inspect_chargeback_defense_kit") {
      return {
        status: 200,
        body: jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(getKitManifest(), null, 2) }] }),
      };
    }

    if (toolName === "generate_paid_dispute_dossier") {
      const resourceUrl = `${baseUrl}/api/dispute-dossier`;
      const description = "Visa CE3.0 dispute dossier, rebuttal narrative & %PDF-1.4 evidence packet ($0.02 Base USDC)";
      const hasSig = Boolean(extractPaymentHeader(headers));

      if (!hasSig) {
        const payBody = buildPaymentRequiredBody({
          amountAtomic: PRICING.dossierAtomic,
          resourceUrl,
          description,
        });
        return {
          status: 402,
          headers: { "PAYMENT-REQUIRED": encodeBase64Json(payBody) },
          body: jsonRpcError(id, 402, "x402 payment required ($0.02 Base USDC)", payBody),
        };
      }

      const settled = await verifyAndSettleX402({
        headers,
        amountAtomic: PRICING.dossierAtomic,
        resourceUrl,
        description,
        fetchFn: deps.fetchFn,
      });

      if (!settled.ok) {
        const payBody = buildPaymentRequiredBody({
          amountAtomic: PRICING.dossierAtomic,
          resourceUrl,
          description,
        });
        return {
          status: 402,
          headers: { "PAYMENT-REQUIRED": encodeBase64Json(payBody) },
          body: jsonRpcError(id, 402, settled.reason, payBody),
        };
      }

      const pdfRes = generateEvidencePdf(args);
      const settleB64 = encodeBase64Json(settled.settlement);
      return {
        status: 200,
        headers: { "PAYMENT-RESPONSE": settleB64, "X-PAYMENT-RESPONSE": settleB64 },
        body: jsonRpcResult(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  service: SERVICE_ID,
                  settlement: settled.settlement,
                  pdfFilename: pdfRes.filename,
                  pdfSha256: pdfRes.sha256,
                  pdfByteLength: pdfRes.byteLength,
                  pdfBase64: pdfRes.pdfBase64,
                  dossier: pdfRes.dossier,
                },
                null,
                2
              ),
            },
          ],
        }),
      };
    }

    return { status: 404, body: jsonRpcError(id, -32601, `Unknown tool: ${toolName}`) };
  } catch (err) {
    return { status: 400, body: jsonRpcError(id, -32602, err.message) };
  }
}
