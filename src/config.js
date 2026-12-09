export const PORT = Number(process.env.PORT || 3419);
export const SERVICE_ID = "io.github.gewenbo01-debug/chargeback-shield-x402";
export const SERVICE_NAME = "ChargebackShield x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://chargeback.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const ENS_NAME = "gewenbo.eth";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";

export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_KIT_URL = "https://paypal.me/gewenbo888/29";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/chargeback-shield-x402";

export const LICENSE_SIGNING_SECRET =
  process.env.LICENSE_SIGNING_SECRET || "chargeback-shield-x402-v1-hmac-signing-key-gewenbo";

export const PRICING = {
  dossierUsd: 0.02,
  dossierAtomic: "20000", // $0.02 Base USDC (6 decimals)
  kitUsd: 29,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    chainId: 8453,
    name: "Base Mainnet",
    rpc: process.env.BASE_RPC_URL || "https://mainnet.base.org",
    tokens: {
      USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    },
    decimals: 6,
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    id: "arbitrum",
    chainId: 42161,
    name: "Arbitrum One",
    rpc: process.env.ARBITRUM_RPC_URL || "https://arb1.arbitrum.io/rpc",
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
    decimals: 6,
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    id: "polygon",
    chainId: 137,
    name: "Polygon PoS",
    rpc: process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
    decimals: 6,
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    id: "ethereum",
    chainId: 1,
    name: "Ethereum Mainnet",
    rpc: process.env.ETH_RPC_URL || "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
    decimals: 6,
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    id: "optimism",
    chainId: 10,
    name: "Optimism",
    rpc: process.env.OPTIMISM_RPC_URL || "https://mainnet.optimism.io",
    tokens: {
      USDC: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
      USDT: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
    },
    decimals: 6,
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const GUIDE_SLUGS = [
  {
    slug: "stripe-visa-ce3-evidence-template",
    title: "Visa Compelling Evidence 3.0 (CE3.0) Template for Stripe 10.4 Fraud Disputes",
    description:
      "How to prove two prior undisputed transactions (120-365 days old) with matching IP, device ID, or account ID to shift liability on Visa Reason Code 10.4 chargebacks.",
    keywords: ["Visa CE3.0 template", "Stripe 10.4 dispute evidence", "compelling evidence 3.0"],
    faqs: [
      {
        q: "What are the exact requirements for Visa Compelling Evidence 3.0 (CE3.0)?",
        a: "Visa CE3.0 applies to Reason Code 10.4 card-absent fraud disputes when the merchant provides at least two prior undisputed transactions with the same customer between 120 and 365 days before the dispute, sharing at least two core data elements (such as IP address, device ID, account ID, or delivery address) where one must be IP or device ID.",
      },
      {
        q: "Does winning a Stripe dispute refund the $15 dispute fee?",
        a: "On standard Stripe accounts, the $15 dispute fee is typically non-refundable even if you win (unless covered by Stripe Chargeback Protection or specific regional plans), which is why preventing unrecognized descriptor and cancellation disputes upfront is just as important as CE3.0 PDFs.",
      },
    ],
  },
  {
    slug: "fight-saas-friendly-fraud-chargebacks",
    title: "How SaaS Founders Win Friendly-Fraud Chargebacks (Logs That Actually Persuade Banks)",
    description:
      "Why generic 'user logged in' screenshots lose disputes, and which timestamped API telemetry, Terms acceptance, and IP matching logs win bank representment.",
    keywords: ["SaaS friendly fraud", "win Stripe chargeback", "Stripe dispute webhook automation"],
    faqs: [
      {
        q: "Why do most SaaS merchants lose Stripe 13.1 or 10.4 disputes?",
        a: "Issuing banks reject raw database dumps or vague claims. They require a concise cover summary linking the cardholder's email, IP address, device fingerprint, Terms of Service timestamp, and specific post-purchase consumption events.",
      },
      {
        q: "How fast must a Stripe chargeback response be submitted?",
        a: "Stripe typically gives 7 to 21 calendar days depending on the card network; automating evidence assembly via charge.dispute.created webhooks eliminates missed deadlines.",
      },
    ],
  },
  {
    slug: "digital-goods-no-refund-dispute-proof",
    title: "Digital Downloads & AI Credits Dispute Defense: Proving Delivery Before Filing",
    description:
      "How to structure instant-download ZIP/API key logs, SHA-256 license receipts, and pre-checkout non-tangible disclosures to defeat 13.1 Merchandise Not Received disputes.",
    keywords: ["digital goods chargeback protection", "13.1 merchandise not received", "ZIP download proof"],
    faqs: [
      {
        q: "How do you prove delivery for digital goods or API credits?",
        a: "Log the exact UTC timestamp, IP address, user-agent, license token or file SHA-256, and first API call or ZIP download bytes transferred after checkout.",
      },
      {
        q: "Can a 'no refunds' clause alone win a chargeback?",
        a: "No. Card networks require proof that the refund/cancellation policy was clearly disclosed before checkout AND that the customer downloaded or consumed the digital asset.",
      },
    ],
  },
  {
    slug: "stripe-vs-paddle-chargeback-fees",
    title: "Stripe vs Paddle vs Base USDC: True Chargeback Cost Math at $29-$199 Price Points",
    description:
      "Compare $15-$25 dispute penalties, Visa Dispute Monitoring Program thresholds, Merchant of Record protection, and zero-chargeback Base USDC settlement.",
    keywords: ["Stripe vs Paddle chargeback", "Base USDC zero chargeback", "VDMP threshold 0.9%"],
    faqs: [
      {
        q: "What dispute rate triggers Visa's Dispute Monitoring Program (VDMP)?",
        a: "Exceeding 0.9% dispute-to-transaction ratio and 100 monthly disputes risks standard VDMP monitoring and escalating fines from acquiring banks.",
      },
      {
        q: "How do stablecoin rails like Base USDC eliminate friendly fraud?",
        a: "On-chain EIP-3009 and ERC-20 transfers are cryptographically signed and final upon settlement, resulting in $0 chargeback losses and 0% platform cut.",
      },
    ],
  },
  {
    slug: "visa-reason-code-10-4-13-1-playbook",
    title: "Visa Reason Codes 10.4, 13.1, 13.3 & 13.7 Evidence Checklist for Developers",
    description:
      "Field-by-field mapping of bank representment requirements across Fraud, Services Not Received, Defective Product, and Cancelled Recurring Billing.",
    keywords: ["Visa reason code 10.4", "reason code 13.7 cancelled recurring", "chargeback evidence checklist"],
    faqs: [
      {
        q: "What defeats Visa Reason Code 13.7 (Cancelled Merchandise/Services)?",
        a: "Provide proof that the cardholder did not cancel before the billing cycle cutoff, show the pre-checkout cancellation instructions, and include post-renewal usage logs.",
      },
      {
        q: "Can an AI billing agent automatically generate a dispute evidence PDF?",
        a: "Yes. Call POST /api/evidence.pdf or paid POST /api/dispute-dossier ($0.02 Base USDC via x402) to score CE3.0 eligibility and compile a ready-to-upload PDF packet.",
      },
    ],
  },
];
