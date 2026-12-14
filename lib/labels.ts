import type { Asset, AssetClass } from "./schema/asset";

export const INVESTOR_LABELS: Record<Asset["access"]["investorType"]["value"], string> = {
  "qualified-purchaser": "Qualified purchasers",
  "accredited-investor": "Accredited investors",
  "non-us-professional": "Non-US professional investors",
  "non-us-persons": "Non-US persons",
  retail: "Retail",
};

export const TOKEN_STANDARD_LABELS: Record<Asset["tokenStandard"], string> = {
  "ds-protocol": "Securitize DS Protocol",
  erc3643: "ERC-3643 (T-REX)",
  erc4626: "ERC-4626 vault",
  "oz-erc20": "OpenZeppelin ERC-20",
  custom: "Custom",
};

export const PRICE_MODEL_LABELS: Record<Asset["priceModel"], string> = {
  "stable-nav": "Stable $1 NAV (yield paid as new tokens)",
  "accumulating-nav": "Accumulating NAV",
  market: "Market price",
};

export const WHO_CAN_REDEEM_LABELS: Record<Asset["exit"]["redemption"]["whoCanRedeem"]["value"], string> = {
  "all-holders": "Any holder",
  "whitelisted-holders": "Whitelisted holders",
  "issuer-approved": "Case-by-case, issuer approval",
};

/** Stage 0, 1 and 2. */
export const STAGE_NAMES = ["Disclosed", "Protected", "Trust-minimized"] as const;

export const PROTOCOL_LABELS = { morpho: "Morpho", aave: "Aave", euler: "Euler" } as const;

const LEGAL_SUFFIX = /,?\s+(Inc\.?|LLC|L\.?P\.?|Ltd\.?|Limited|SPC|GmbH)$/i;
const ROLE_SUFFIX = /\s+((Financial|Asset|Capital|Investment)\s+)?(Management|Advisers|Advisors)$/i;

/** "BlackRock Financial Management, Inc." → "BlackRock", for tables where the legal name doesn't fit. */
export function shortEntityName(name: string): string {
  return name.replace(LEGAL_SUFFIX, "").replace(ROLE_SUFFIX, "") || name;
}

export const FRESHNESS_LABELS: Record<Asset["freshnessClass"]["value"], string> = {
  "tbill-mmf": "T-bill or money market fund",
  "short-duration-credit": "Short-duration credit",
  "private-credit": "Private credit",
  "real-estate": "Real estate",
};

export const ASSET_CLASSES: Record<AssetClass, { label: string; short: string; path: string }> = {
  "us-treasuries": { label: "U.S. Treasuries", short: "Treasuries", path: "treasuries" },
  "private-credit": { label: "Private credit", short: "Private credit", path: "private-credit" },
};

export function assetClassFromPath(p: string): AssetClass | undefined {
  return (Object.keys(ASSET_CLASSES) as AssetClass[]).find((k) => ASSET_CLASSES[k].path === p);
}

// Labels the asset tabs and their Markdown copies share, so both say the same thing.

export const CREDIT_QUALITY_LABELS = {
  "investment-grade": "Investment grade",
  "high-yield": "High yield",
  unrated: "Unrated",
} as const;

export const AUDITOR_TIER_LABELS = {
  "big-four": "Big Four",
  "pcaob-registered": "PCAOB-registered",
  "global-network": "Major international network",
  other: "Small firm",
} as const;

export const BRIDGE_MECHANISM_LABELS = {
  native: "Issued natively",
  "native+bridge": "Native, and a bridge can mint",
  bridged: "Bridged copy",
} as const;

export const DATA_SOURCE_LABELS = {
  issuer: "Issuer",
  "fund-administrator": "Fund administrator",
  custodian: "Custodian",
  independent: "Independent firm",
} as const;

export const GRANULARITY_LABELS = {
  nav: "Single NAV",
  "asset-class": "By asset class",
  position: "Every position",
} as const;

export const VERIFIABILITY_LABELS = {
  "self-reported": "Self-reported",
  attestation: "Attestation",
  audit: "Audit",
  cryptographic: "Cryptographic",
} as const;

export const PRICE_WRITER_LABELS = {
  eoa: "A single key (EOA)",
  "issuer-multisig": "Issuer-controlled multisig",
  "single-provider": "Single data provider",
  "oracle-network": "Independent oracle network",
} as const;

export const VAULT_WRITER_LABELS = {
  eoa: "A single key (EOA) can write it down or back up",
  "issuer-multisig": "An issuer-controlled multisig can write it down or back up",
  governance: "Only timelocked governance can write it down",
  none: "Nobody; it follows the contract's accounting",
} as const;

export const LOSS_RECOGNITION_LABELS = {
  immediate: "At once",
  "next-nav": "At the next NAV strike",
  delayed: "Later than they happen",
} as const;

export const DATA_ORIGIN_LABELS = {
  issuer: "Issuer (self-reported)",
  "fund-administrator": "Fund administrator",
  custodian: "Custodian",
} as const;

export const GATE_LABELS = {
  none: "No gates or suspension rights",
  "stated-limits": "Can be suspended, within stated limits",
  "issuer-discretion": "Can be suspended at issuer discretion",
} as const;

export const DEALING_LABELS = {
  continuous: "Any time",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
} as const;

export const LIQUIDATOR_LABELS = { anyone: "Anyone", allowlisted: "Allowlisted wallets only", none: "No" } as const;

/** What the Legal Claim category will rate once a legal reviewer joins (framework.md §2). */
export const LEGAL_QUESTIONS = [
  "Structure: regulated fund, bankruptcy-remote SPV, or direct issuer liability",
  "What the token legally is: a fund share, a debt note, or a contractual claim",
  "Whether the token is the official record of ownership",
  "Jurisdiction, and whether a court there would recognize a token holder",
  "An independent trustee or board that can act for holders",
  "Regulatory status of the product and the issuer",
];
