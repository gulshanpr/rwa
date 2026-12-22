"use client";

import { ChevronDown } from "lucide-react";
import { Fragment, useState } from "react";
import { Address, type AddressKind } from "@/components/data/address";
import { Mark } from "@/components/risk/mark";
import { POWER_LABELS, POWER_ORDER } from "@/lib/framework/permissions";
import type { Tone } from "@/lib/framework/types";
import type { Chain } from "@/lib/schema/asset";
import type { Power } from "@/lib/schema/discovered";
import { cn, plural, RISK_WASH, RISK_WORD } from "@/lib/ui";

export interface MatrixAccount {
  address: string;
  kind: AddressKind;
  /** "Single key", or its name when we know it. */
  name: string;
  /** What it is, when `name` doesn't say so. */
  what?: string;
  /** Who acts through it, for contracts: "a single key". */
  through?: string;
  /** Who has to agree before it can act, and how long that takes: "One key, no delay". */
  agree: string;
  powers: {
    power: Power;
    color: Tone;
    /** Where it has the power: the contract, and the functions or roles that grant it. */
    contracts: { address: string; name: string; via: string[] }[];
  }[];
}

/** Longer lists open with this many, weakest account first. */
const SHOWN = 8;

/**
 * Who can do what. One row per account, one column per power, and a mark where the two meet. Where the columns
 * don't fit, each account lists its powers by name instead.
 */
export function PowerMatrix({ accounts, chain, label }: { accounts: MatrixAccount[]; chain: Chain; label: string }) {
  const [all, setAll] = useState(accounts.length <= SHOWN + 2);
  const [open, setOpen] = useState<string | null>(null);
  const held = new Set(accounts.flatMap((a) => a.powers.map((p) => p.power)));
  const columns = POWER_ORDER.filter((p) => held.has(p));
  const shown = all ? accounts : accounts.slice(0, SHOWN);

  return (
    <div className="@container">
      <table aria-label={label} className="w-full table-fixed border-collapse @max-[52rem]:block">
        <thead className="@max-[52rem]:hidden">
          <tr>
            <th scope="col" className="pr-4 pb-2.5 text-left align-bottom text-small font-normal text-fg-muted">
              Account, and who must agree
            </th>
            {columns.map((p) => (
              <th
                key={p}
                scope="col"
                className="w-[3.75rem] px-0.5 pb-2.5 text-center align-bottom text-caption leading-[16px] font-normal"
              >
                {POWER_LABELS[p]}
              </th>
            ))}
            <th scope="col" className="w-10 pb-2.5">
              <span className="sr-only">Details</span>
            </th>
          </tr>
        </thead>
        <tbody className="@max-[52rem]:block">
          {shown.map((a) => {
            const isOpen = open === a.address;
            const count = a.powers.reduce((n, p) => n + p.contracts.length, 0);
            return (
              <Fragment key={a.address}>
                <tr className="border-t border-line @max-[52rem]:block @max-[52rem]:py-3">
                  <th
                    scope="row"
                    className="py-2.5 pr-4 text-left align-top font-normal wrap-break-word @max-[52rem]:block @max-[52rem]:py-0"
                  >
                    <Address
                      address={a.address}
                      chain={chain}
                      kind={a.kind}
                      name={<strong>{a.name}</strong>}
                      className="text-table"
                    />
                    <span className="block text-small text-fg-muted">
                      {[a.what, a.through && `Controlled by ${a.through}`, a.agree]
                        .filter(Boolean)
                        .map((x) => `${x}.`)
                        .join(" ")}
                    </span>
                  </th>
                  {columns.map((p) => {
                    const has = a.powers.find((x) => x.power === p);
                    return (
                      <td
                        key={p}
                        className={cn(
                          "p-px",
                          has
                            ? "@max-[52rem]:inline-flex @max-[52rem]:w-1/2 @max-[52rem]:pt-2 @max-[52rem]:pr-2 @min-[36rem]:@max-[52rem]:w-1/4"
                            : "@max-[52rem]:hidden",
                        )}
                      >
                        {has && (
                          <span
                            className={cn(
                              "flex items-center @max-[52rem]:gap-2 @max-[52rem]:bg-transparent @max-[52rem]:text-table @min-[52rem]:h-12 @min-[52rem]:justify-center",
                              RISK_WASH[has.color],
                            )}
                          >
                            <Mark rating={has.color} size={16} />
                            <span className="@min-[52rem]:sr-only">{POWER_LABELS[p]}</span>
                            <span className="sr-only">: {RISK_WORD[has.color]}</span>
                          </span>
                        )}
                      </td>
                    );
                  })}
                  <td className="text-right align-top @max-[52rem]:block @max-[52rem]:pt-1.5 @max-[52rem]:text-left">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-label={`${isOpen ? "Hide" : "Show"} the contracts and functions of ${a.name} ${a.address.slice(0, 6)}`}
                      onClick={() => setOpen(isOpen ? null : a.address)}
                      className="inline-flex size-10 items-center justify-center gap-1.5 rounded-control text-fg-muted hover:bg-wash hover:text-fg @max-[52rem]:size-auto @max-[52rem]:h-10"
                    >
                      <span className="text-small underline underline-offset-3 @min-[52rem]:hidden">
                        {isOpen ? "Hide details" : `Details on ${plural(count, "permission")}`}
                      </span>
                      <ChevronDown
                        className={cn("size-4 transition-transform @max-[52rem]:hidden", isOpen && "rotate-180")}
                        aria-hidden
                      />
                    </button>
                  </td>
                </tr>
                {isOpen && (
                  <tr className="@max-[52rem]:block">
                    <td colSpan={columns.length + 2} className="pb-4 @max-[52rem]:block">
                      <Permissions account={a} chain={chain} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      <div className="border-t border-line">
        {!all && (
          <button type="button" onClick={() => setAll(true)} className="link min-h-11 text-table">
            Show {accounts.length - SHOWN} more accounts
          </button>
        )}
      </div>
    </div>
  );
}

/** The exact contracts and functions behind an account's powers. */
function Permissions({ account, chain }: { account: MatrixAccount; chain: Chain }) {
  return (
    <dl className="bg-wash px-4 py-1 text-table">
      {account.powers.map((p) => (
        <div
          key={p.power}
          className="grid gap-x-6 gap-y-1 border-b border-line py-2.5 last:border-b-0 md:grid-cols-[11rem_minmax(0,1fr)]"
        >
          <dt className="flex items-start gap-2">
            <Mark rating={p.color} size={15} className="mt-1" />
            {POWER_LABELS[p.power]}
          </dt>
          <dd className="min-w-0">
            <ul className="space-y-1">
              {p.contracts.map((c) => (
                <li key={c.address}>
                  <Address address={c.address} chain={chain} name={c.name} />{" "}
                  <code className="font-mono text-small wrap-anywhere text-fg-muted">{c.via.join(", ")}</code>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  );
}
