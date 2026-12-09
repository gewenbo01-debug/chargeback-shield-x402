/**
 * Zero-Dependency Pure-Node PDF 1.4 Visa CE3.0 & Stripe Dispute Evidence Packet Engine.
 * Produces deterministic A4 binary PDF buffers (<5ms, zero Chromium).
 */

import crypto from "node:crypto";
import { evaluateDisputeDossier } from "./disputeEngine.js";

function sanitizePdfAscii(str) {
  return String(str ?? "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .trim();
}

function wrapText(text, maxChars = 86) {
  const words = sanitizePdfAscii(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ` ${w}`;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function generateEvidencePdf(rawInput = {}) {
  const d = evaluateDisputeDossier(rawInput);
  const cmds = [];

  const textLine = (font, size, x, y, str, rgb = "0.08 0.11 0.16") => {
    cmds.push(`BT /${font} ${size} Tf ${rgb} rg 1 0 0 1 ${x} ${y} Tm (${sanitizePdfAscii(str)}) Tj ET`);
  };
  const rectFill = (x, y, w, h, rgb) => {
    cmds.push(`${rgb} rg ${x} ${y} ${w} ${h} re f`);
  };
  const lineDraw = (x1, y1, x2, y2, rgb = "0.84 0.87 0.91", width = 0.75) => {
    cmds.push(`${width} w ${rgb} RG ${x1} ${y1} m ${x2} ${y2} l S`);
  };

  // Top Header (A4: 595 x 842)
  rectFill(0, 756, 595, 86, "0.04 0.08 0.14");
  rectFill(0, 752, 595, 4, "0.22 0.74 0.97");
  textLine("F2", 19, 44, 798, "DISPUTE EVIDENCE PACKET (CE3.0)", "1 1 1");
  textLine("F1", 9.5, 44, 776, "Compiled deterministically by ChargebackShield x402 (chargeback.psyverse.fun)", "0.65 0.75 0.88");
  textLine("F2", 11, 395, 800, `Dispute: ${d.disputeId}`, "0.20 0.83 0.60");
  textLine("F1", 9.5, 395, 783, `Processor: ${d.processor.toUpperCase()} | Code: ${d.reasonCode}`, "0.85 0.90 0.96");
  textLine("F1", 9.5, 395, 769, `At Risk: $${d.totalAtRiskUsd.toFixed(2)} USD`, "0.98 0.75 0.15");

  // Merchant & Assessment Panels
  rectFill(44, 646, 246, 90, "0.96 0.98 0.99");
  rectFill(305, 646, 246, 90, "0.95 0.99 0.97");
  textLine("F2", 9, 56, 720, "MERCHANT & TRANSACTION", "0.06 0.45 0.65");
  textLine("F2", 10.5, 56, 703, d.merchant.name);
  textLine("F1", 9, 56, 688, `Domain: ${d.merchant.domain}`, "0.28 0.34 0.42");
  textLine("F1", 9, 56, 673, `Product: ${d.merchant.productType}`, "0.28 0.34 0.42");
  textLine("F1", 9, 56, 658, `Reason: ${d.reasonCode} - ${d.reasonName.slice(0, 34)}`, "0.28 0.34 0.42");

  textLine("F2", 9, 317, 720, "EVIDENCE STRENGTH & CE3.0", "0.06 0.55 0.39");
  textLine("F2", 12, 317, 701, `Win Score: ${d.assessment.winProbabilityPct}% (Grade ${d.assessment.grade})`, "0.05 0.45 0.32");
  textLine("F1", 9, 317, 684, `Visa CE3.0 Eligible: ${d.ce30.eligible ? "YES (Liability Shift)" : "NO / Standard Rebuttal"}`, "0.20 0.25 0.32");
  textLine("F1", 9, 317, 670, `Prior Undisputed Txns: ${d.ce30.priorUndisputedTxCount} (${d.ce30.priorUndisputedDaysAgo}d ago)`, "0.20 0.25 0.32");
  textLine("F1", 9, 317, 656, `Matched IDs: ${d.ce30.matchingSignals.join(", ").slice(0, 34)}`, "0.20 0.25 0.32");

  // Telemetry Evidence Table
  rectFill(44, 608, 507, 22, "0.09 0.13 0.20");
  textLine("F2", 9, 54, 615, "TELEMETRY & IDENTITY CORRELATION LOG", "1 1 1");

  const rows = [
    ["Cardholder / Account Email", d.customerTelemetry.email],
    ["Disputed Session IP Address", d.customerTelemetry.ip],
    ["Device Fingerprint / Client ID", d.customerTelemetry.deviceId],
    ["Terms & Refund SLA Accepted", d.customerTelemetry.tosAcceptedAt],
    ["Post-Purchase Usage Telemetry", `${d.customerTelemetry.loginCountAfterPurchase} logins / ${d.customerTelemetry.apiCallsOrDownloads} fulfilled deliveries`],
    ["Pre-Dispute Refund Ticket", d.customerTelemetry.refundRequestedBeforeDispute ? "Ticket Logged (See Annex)" : "None Filed Prior to Chargeback"],
  ];

  let y = 588;
  for (const [k, v] of rows) {
    textLine("F2", 9, 52, y, k, "0.22 0.28 0.36");
    textLine("F1", 9, 250, y, v, "0.08 0.11 0.16");
    lineDraw(44, y - 7, 551, y - 7);
    y -= 22;
  }

  // Formal Rebuttal Section
  y -= 10;
  textLine("F2", 10, 44, y, "FORMAL CARD-NETWORK REBUTTAL NARRATIVE", "0.06 0.45 0.65");
  y -= 16;
  for (const line of wrapText(d.rebuttalNarrative, 88)) {
    textLine("F1", 9, 44, y, line, "0.15 0.20 0.28");
    y -= 14;
  }

  // Required Evidence Checklist
  y -= 12;
  textLine("F2", 10, 44, y, "BANK REPRESENTMENT EXHIBIT CHECKLIST", "0.06 0.55 0.39");
  y -= 16;
  for (const item of d.requiredEvidenceChecklist) {
    for (const line of wrapText(`[x] ${item}`, 86)) {
      textLine("F1", 8.8, 44, y, line, "0.22 0.28 0.36");
      y -= 13;
    }
  }

  // Footer
  rectFill(44, 64, 507, 46, "0.96 0.97 0.99");
  textLine("F2", 8.5, 54, 92, "VERIFICATION & AUTOMATION NOTICE", "0.08 0.11 0.16");
  textLine("F1", 8.2, 54, 78, `Generated ${d.generatedAt} | Kit & Webhook Automation: https://chargeback.psyverse.fun`, "0.30 0.36 0.45");

  const streamContent = cmds.join("\n") + "\n";
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}endstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const buffer = Buffer.from(pdf, "utf8");
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

  return {
    disputeId: d.disputeId,
    filename: `evidence-${d.disputeId.toLowerCase().replace(/[^a-z0-9-_]/g, "-")}.pdf`,
    byteLength: buffer.length,
    sha256,
    pdfBase64: buffer.toString("base64"),
    buffer,
    dossier: d,
  };
}
