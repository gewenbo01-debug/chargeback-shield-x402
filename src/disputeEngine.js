/**
 * SSRF-Safe Merchant Dispute Posture Scanner & Visa CE3.0 / Stripe Dispute Evaluator.
 */

import dns from "node:dns/promises";
import net from "node:net";

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /\.localhost$/i,
];

function isPrivateIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }
  const lower = ip.toLowerCase();
  if (lower === "::1" || lower === "::" || lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) {
    return true;
  }
  if (lower.startsWith("::ffff:")) {
    return isPrivateIp(lower.slice(7));
  }
  return false;
}

export async function assertSafePublicUrl(rawUrl, lookupFn = dns.lookup) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || "").trim());
  } catch {
    throw new Error("Invalid URL format. Include https:// prefix.");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || PRIVATE_HOST_PATTERNS.some((rx) => rx.test(host))) {
    throw new Error(`Blocked internal/private hostname: ${host}`);
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error(`Blocked private IP address: ${host}`);
    return parsed.toString();
  }

  const records = await lookupFn(host, { all: true }).catch(() => []);
  if (!records.length) {
    throw new Error(`Could not resolve DNS for host: ${host}`);
  }
  for (const rec of records) {
    if (isPrivateIp(rec.address)) {
      throw new Error(`Blocked DNS resolution to private IP (${rec.address}) for ${host}`);
    }
  }
  return parsed.toString();
}

export function analyzeDisputeHtml({ url, status = 200, headers = {}, html = "" }) {
  const lower = String(html || "").toLowerCase();
  const isHttps = String(url).startsWith("https://");
  const hasHsts = Boolean(headers["strict-transport-security"] || headers["Strict-Transport-Security"]);

  const checks = [
    {
      id: "transport_integrity",
      label: "HTTPS & HSTS Transport Security",
      weight: 10,
      passed: isHttps && (hasHsts || status === 200),
      detail: isHttps
        ? hasHsts
          ? "HTTPS active with HSTS header."
          : "HTTPS active (recommend adding Strict-Transport-Security header)."
        : "Site served over plain HTTP — card networks flag insecure checkout pages.",
      fix: "Serve checkout and policy pages strictly over HTTPS with HSTS enabled.",
    },
    {
      id: "billing_identity",
      label: "Clear Legal Entity / Billing Descriptor Clue",
      weight: 12,
      passed: /(?:llc|inc\.|ltd|gmbh|studio|built by|©|\bcorp\b|company)/i.test(html),
      detail: "Checks whether the brand clearly displays legal or recognizable descriptor identity.",
      fix: "Display your exact card-statement descriptor and legal operator name in checkout and footer.",
    },
    {
      id: "refund_policy",
      label: "Explicit Refund & Cancellation Policy",
      weight: 14,
      passed: /(refund|money[- ]back|cancel(?:lation)?|14[- ]day|30[- ]day|no[- ]refund)/i.test(lower),
      detail: "Visible refund or cancellation SLA prevents Visa 13.6 / 13.7 chargebacks.",
      fix: "Publish exact refund window and cancellation steps near the Buy button and /terms.",
    },
    {
      id: "support_channel",
      label: "Direct Merchant Support Email / Contact Route",
      weight: 12,
      passed: /(mailto:|support@|help@|contact\s+us|billing@|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i.test(html),
      detail: "Cardholders file bank disputes when they cannot find a merchant support email in 10 seconds.",
      fix: "Add a prominent support@ email and order-help link in both header/footer and payment receipts.",
    },
    {
      id: "terms_privacy_links",
      label: "Reachable Terms of Service & Privacy Links",
      weight: 12,
      passed: /href=["'][^"']*(terms|tos|privacy)[^"']*["']/i.test(lower) || (/terms/i.test(lower) && /privacy/i.test(lower)),
      detail: "Card representment requires proving customer acceptance of Terms prior to purchase.",
      fix: "Link /terms and /privacy directly on checkout forms with acceptance timestamp logging.",
    },
    {
      id: "pricing_transparency",
      label: "Clear Pricing & Currency Disclosure",
      weight: 10,
      passed: /(\$\d+|usd|eur|gbp|usdc|per month|\/mo|one-time)/i.test(lower),
      detail: "Transparent pricing & billing cadence protects against Visa 13.3 Not-as-Described disputes.",
      fix: "State exact amount, currency, and one-time vs recurring cadence above the CTA.",
    },
    {
      id: "recurring_disclosure",
      label: "Pre-Checkout Renewal / Billing Cadence Clarity",
      weight: 8,
      passed: /(one-time|lifetime|monthly|annual|cancel anytime|recurring|subscription|per call)/i.test(lower),
      detail: "Clarifies whether charges recur or are single-charge digital deliveries.",
      fix: "Add explicit 'One-time payment' or 'Auto-renews monthly; cancel in 1 click' disclosure.",
    },
    {
      id: "delivery_receipt_proof",
      label: "Delivery / Receipt / License Evidence Signal",
      weight: 10,
      passed: /(receipt|invoice|download|license|instant|verify|txhash|zip|api key|access)/i.test(lower),
      detail: "Helps substantiate digital delivery logs for Reason Code 13.1 defense.",
      fix: "Emit itemized receipts with download/access timestamps and SHA-256 or order token proof.",
    },
    {
      id: "canonical_brand_consistency",
      label: "Canonical & OpenGraph Identity Match",
      weight: 6,
      passed: /rel=["']canonical["']/i.test(lower) || /property=["']og:url["']/i.test(lower),
      detail: "Ensures billing domain matches public storefront URL for bank investigators.",
      fix: "Include rel='canonical' and og:url matching your Stripe/PayPal registered domain.",
    },
    {
      id: "zero_chargeback_rail",
      label: "Non-Reversible Stablecoin / Direct Payment Option",
      weight: 6,
      passed: /(usdc|usdt|ethereum|base|crypto|0x[a-f0-9]{40}|paypal)/i.test(lower),
      detail: "Offering USDC/USDT settles with 0% chargeback risk alongside card/PayPal rails.",
      fix: "Add Base USDC checkout alongside Stripe/PayPal to eliminate friendly fraud on high-risk orders.",
    },
  ];

  let score = 0;
  for (const c of checks) {
    if (c.passed) score += c.weight;
  }

  const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 55 ? "C" : "D";
  const failed = checks.filter((c) => !c.passed);
  const estimatedDisputeExposurePct = Number((0.25 + (100 - score) * 0.014).toFixed(2));
  const estimatedLossPer10kUsd = Math.round((estimatedDisputeExposurePct / 100) * 10000 + (estimatedDisputeExposurePct / 100) * 100 * 15);

  return {
    url,
    httpStatus: status,
    score,
    grade,
    vdmpThresholdAlert: estimatedDisputeExposurePct >= 0.9,
    estimatedDisputeExposurePct,
    estimatedLossPer10kUsd,
    passedCount: checks.length - failed.length,
    totalChecks: checks.length,
    checks,
    topFixes: failed.map((f) => ({ id: f.id, fix: f.fix })),
    scannedAt: new Date().toISOString(),
  };
}

export async function scanMerchantUrl({ url, fetchFn = fetch, lookupFn = dns.lookup }) {
  const safeUrl = await assertSafePublicUrl(url, lookupFn);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetchFn(safeUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "ChargebackShield-Bot/1.0 (+https://chargeback.psyverse.fun)",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
      },
    });
    const html = (await res.text()).slice(0, 150000);
    const hdrObj = {};
    res.headers?.forEach?.((v, k) => {
      hdrObj[k] = v;
    });
    return analyzeDisputeHtml({ url: safeUrl, status: res.status, headers: hdrObj, html });
  } finally {
    clearTimeout(timer);
  }
}

export const REASON_CODE_PLAYBOOKS = {
  "10.4": {
    network: "Visa",
    name: "Other Fraud - Card-Absent Environment",
    ce30Supported: true,
    requiredProof: [
      "At least 2 prior undisputed transactions from the same account/cardholder dated 120-365 days prior",
      "At least 2 matching historical data elements (IP address, Device ID, Account ID, or Billing/Shipping address) — at least one must be IP or Device ID",
      "Timestamped post-purchase usage, download, or API call logs matching the disputed session",
    ],
  },
  "13.1": {
    network: "Visa / Mastercard 4855",
    name: "Merchandise / Services Not Received",
    ce30Supported: false,
    requiredProof: [
      "Digital delivery receipt showing download/access timestamp, UTC date, and file/license SHA-256",
      "IP geolocation & user-agent logs proving account activation after payment settlement",
      "Proof of support communication showing no delivery failure ticket was opened",
    ],
  },
  "13.3": {
    network: "Visa / Mastercard 4853",
    name: "Not as Described or Defective Merchandise / Services",
    ce30Supported: false,
    requiredProof: [
      "Archived checkout & product specification page matching what was delivered",
      "Explicit pre-purchase Terms of Service & Refund SLA acceptance timestamp",
      "Usage telemetry proving the software/service functioned as advertised without bug reports",
    ],
  },
  "13.6": {
    network: "Visa / Mastercard 4860",
    name: "Credit Not Processed",
    ce30Supported: false,
    requiredProof: [
      "Credit/refund receipt ARN if already refunded, OR proof that the order violated a clearly disclosed refund window",
      "Pre-checkout refund policy disclosure screenshot and acceptance log",
    ],
  },
  "13.7": {
    network: "Visa / Mastercard 4841",
    name: "Cancelled Merchandise / Services (Recurring Billing)",
    ce30Supported: false,
    requiredProof: [
      "Proof that no cancellation request occurred prior to the renewal cutoff timestamp",
      "Pre-checkout recurring disclosure + renewal reminder email delivery log",
      "Post-renewal login or API usage telemetry showing continued account consumption",
    ],
  },
};

export function evaluateDisputeDossier(input = {}) {
  const reasonCode = String(input.reasonCode || "10.4").trim();
  const playbook = REASON_CODE_PLAYBOOKS[reasonCode] || REASON_CODE_PLAYBOOKS["10.4"];
  const amountUsd = Math.max(1, Number(input.amountUsd ?? 149));
  const disputeFeeUsd = Number(input.disputeFeeUsd ?? 15);
  const processor = String(input.processor || "stripe").toLowerCase();
  const merchantName = String(input.merchantName || "Acme SaaS Inc.").slice(0, 64);
  const merchantDomain = String(input.merchantDomain || "app.acme-saas.example").slice(0, 64);
  const disputeId = String(input.disputeId || "dp_1QX9k2LkdIwHu7ix").slice(0, 48);
  const productType = String(input.productType || "SaaS Subscription & Digital Software Kit").slice(0, 64);

  const customerEmail = String(input.customerEmail || "buyer@enterprise-client.example").slice(0, 64);
  const customerIp = String(input.customerIp || "198.51.100.42").slice(0, 48);
  const deviceId = String(input.deviceId || "dev_fp_8a91c04e").slice(0, 48);

  const priorCount = Math.max(0, Number(input.priorUndisputedTxCount ?? 2));
  const priorDaysAgo = Math.max(0, Number(input.priorUndisputedDaysAgo ?? 145));
  const matchingSignals = Array.isArray(input.matchingSignals)
    ? input.matchingSignals.filter(Boolean)
    : ["ip_address", "device_id", "account_id"];

  const hasIpOrDeviceMatch = matchingSignals.some((s) => /ip|device/i.test(String(s)));
  const ce30WindowOk = priorDaysAgo >= 120 && priorDaysAgo <= 365;
  const ce30Eligible =
    reasonCode === "10.4" && priorCount >= 2 && ce30WindowOk && matchingSignals.length >= 2 && hasIpOrDeviceMatch;

  const loginCount = Math.max(0, Number(input.loginCountAfterPurchase ?? 14));
  const apiCallsOrDownloads = Math.max(0, Number(input.apiCallsOrDownloads ?? 3));
  const tosAcceptedAt = String(input.tosAcceptedAt || "2026-12-01T14:22:09Z").slice(0, 32);
  const refundRequestedBeforeDispute = Boolean(input.refundRequestedBeforeDispute ?? false);

  let winProbabilityPct = 34;
  if (ce30Eligible) winProbabilityPct += 42;
  else if (reasonCode === "10.4" && priorCount >= 1 && hasIpOrDeviceMatch) winProbabilityPct += 18;
  if (loginCount > 0) winProbabilityPct += 10;
  if (apiCallsOrDownloads > 0) winProbabilityPct += 10;
  if (tosAcceptedAt) winProbabilityPct += 5;
  if (!refundRequestedBeforeDispute) winProbabilityPct += 4;
  winProbabilityPct = Math.min(94, Math.max(15, winProbabilityPct));

  const expectedRecoveryUsd = Number(((amountUsd * winProbabilityPct) / 100).toFixed(2));

  const ce30Breakdown = {
    applicableToReasonCode: reasonCode === "10.4",
    priorUndisputedTxCount: priorCount,
    priorUndisputedDaysAgo: priorDaysAgo,
    within120To365DayWindow: ce30WindowOk,
    matchingSignals,
    hasIpOrDeviceMatch,
    eligible: ce30Eligible,
    verdict: ce30Eligible
      ? "ELIGIBLE: Liability shift satisfied under Visa Compelling Evidence 3.0 (2+ prior undisputed txns in 120-365d window + IP/device match)."
      : reasonCode === "10.4"
      ? "PARTIAL / NOT CE3.0-ELIGIBLE: Missing 2 prior undisputed transactions in the 120-365 day window or lacking IP/Device ID link; submit standard telemetry rebuttal."
      : `CE3.0 applies specifically to Visa 10.4; for ${reasonCode}, submit delivery/SLA representment package.`,
  };

  const rebuttalNarrative = [
    `Merchant ${merchantName} (${merchantDomain}) submits compelling evidence contesting ${processor.toUpperCase()} Dispute ${disputeId} (${playbook.network} Reason Code ${reasonCode}: ${playbook.name}) for $${amountUsd.toFixed(2)}.`,
    ce30Eligible
      ? `Under Visa Compelling Evidence 3.0 rules, the cardholder account (${customerEmail}) completed ${priorCount} prior undisputed transactions ${priorDaysAgo} days before this dispute (within the 120-365 day window), sharing ${matchingSignals.join(", ")} (including IP ${customerIp} and Device ${deviceId}).`
      : `Customer account (${customerEmail}) authenticated from IP ${customerIp} (Device ${deviceId}) and explicitly accepted Terms of Service at ${tosAcceptedAt} prior to checkout.`,
    `Post-purchase server logs confirm ${loginCount} authenticated sessions and ${apiCallsOrDownloads} fulfilled digital delivery/API consumption events for ${productType}. ${
      refundRequestedBeforeDispute
        ? "Customer contacted support prior to dispute; see attached ticket resolution log."
        : "No refund or cancellation inquiry was ever sent to merchant support prior to filing this bank dispute."
    }`,
  ].join(" ");

  return {
    disputeId,
    processor,
    reasonCode,
    reasonName: playbook.name,
    amountUsd,
    disputeFeeUsd,
    totalAtRiskUsd: Number((amountUsd + disputeFeeUsd).toFixed(2)),
    merchant: { name: merchantName, domain: merchantDomain, productType },
    customerTelemetry: {
      email: customerEmail,
      ip: customerIp,
      deviceId,
      tosAcceptedAt,
      loginCountAfterPurchase: loginCount,
      apiCallsOrDownloads,
      refundRequestedBeforeDispute,
    },
    ce30: ce30Breakdown,
    assessment: {
      winProbabilityPct,
      expectedRecoveryUsd,
      grade: winProbabilityPct >= 75 ? "A" : winProbabilityPct >= 55 ? "B" : "C",
    },
    requiredEvidenceChecklist: playbook.requiredProof,
    rebuttalNarrative,
    generatedAt: new Date().toISOString(),
  };
}
