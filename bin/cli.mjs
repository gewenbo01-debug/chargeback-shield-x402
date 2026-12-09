#!/usr/bin/env node
/**
 * ChargebackShield x402 CLI & local stdio MCP server.
 */

import readline from "node:readline";
import { CANONICAL_URL } from "../src/config.js";
import { evaluateDisputeDossier, scanMerchantUrl } from "../src/disputeEngine.js";
import { handleMcpRequest } from "../src/mcp.js";
import { generateEvidencePdf } from "../src/pdfEngine.js";

const argv = process.argv.slice(2);

if (argv.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      const out = await handleMcpRequest({ body: msg, baseUrl: CANONICAL_URL });
      if (out.status !== 204 && out.body) {
        process.stdout.write(JSON.stringify(out.body) + "\n");
      }
    } catch (err) {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }) + "\n");
    }
  });
} else if (argv.includes("--pdf")) {
  const idx = argv.indexOf("--pdf");
  const reasonCode = argv[idx + 1] || "10.4";
  const amountUsd = Number(argv[idx + 2] || 149);
  const res = generateEvidencePdf({ reasonCode, amountUsd });
  process.stdout.write(res.buffer);
} else if (argv.includes("--scan")) {
  const idx = argv.indexOf("--scan");
  const url = argv[idx + 1] || "https://sovereign-ai.psyverse.fun";
  scanMerchantUrl({ url })
    .then((rep) => console.log(JSON.stringify(rep, null, 2)))
    .catch((err) => {
      console.error(JSON.stringify({ error: err.message }));
      process.exit(1);
    });
} else {
  const idx = argv.indexOf("--dossier");
  const reasonCode = idx >= 0 ? argv[idx + 1] || "10.4" : "10.4";
  const amountUsd = idx >= 0 ? Number(argv[idx + 2] || 149) : 149;
  console.log(JSON.stringify(evaluateDisputeDossier({ reasonCode, amountUsd }), null, 2));
}
