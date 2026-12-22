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
  "stable-nav": "Stays at $1, and pays yield as new tokens",
  "accumulating-nav": "Its price rises as it earns",
  market: "Whatever buyers pay for it",
};

export const WHO_CAN_REDEEM_LABELS: Record<Asset["exit"]["redemption"]["whoCanRedeem"]["value"], string> = {
  "all-holders": "Any holder",
  "whitelisted-holders": "Approved holders only",
  "issuer-approved": "Case by case, if the issuer approves",
};

/** What a contract is, for the class names a block explorer gives it. Names we aren't sure about show as they are. */
export const CONTRACT_NAMES: Record<string, string> = {
  SafeProxy: "Multisig wallet",
  GnosisSafeProxy: "Multisig wallet",
  WalletSimple: "Multisig wallet",
  TransparentUpgradeableProxy: "Upgradeable contract",
  InitializableImmutableAdminUpgradeabilityProxy: "Upgradeable contract",
  LockReleaseTokenPool: "Bridge pool",
  CErc20DelegatorKYC: "Lending market",
};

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

export const ASSET_CLASSES: Record<AssetClass, { label: string; short: string; path: string; plain: string }> = {
  "us-treasuries": {
    label: "U.S. Treasuries",
    short: "Treasuries",
    path: "treasuries",
    plain: "Funds that hold short-term US government debt and cash",
  },
  "private-credit": {
    label: "Private credit",
    short: "Private credit",
    path: "private-credit",
    plain: "Loans to companies, held directly or through funds",
  },
};

export function assetClassFromPath(p: string): AssetClass | undefined {
  return (Object.keys(ASSET_CLASSES) as AssetClass[]).find((k) => ASSET_CLASSES[k].path === p);
}
