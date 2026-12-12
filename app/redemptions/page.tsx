import { StatCard } from "@/components/data/stat-card";
import { Breadcrumb } from "@/components/layout/breadcrumb";
import { RedemptionTable } from "@/components/redemptions/redemption-table";
import { Card } from "@/components/ui/card";
import { formatUsd } from "@/lib/format";
import { MAX_SETTLEMENT_DAYS } from "@/lib/framework/exit";
import { redemptionRows, type RedemptionRow } from "@/lib/rows";

export const metadata = { title: "Redemption terms" };
export const revalidate = 3600;

const GLOSSARY: { term: string; text: string }[] = [
  {
    term: "Settlement (T+N)",
    text: `Business days from the dealing date (T), when a redemption is processed at NAV, until cash reaches the holder. Colors follow the Exit rating: green for T+0 or T+1, yellow up to T+${MAX_SETTLEMENT_DAYS}, red beyond.`,
  },
  {
    term: "Dealing",
    text: "How often redemptions are processed. Any time means onchain or on request, every day.",
  },
  { term: "Notice", text: "How many days before the dealing date a request must be in." },
  { term: "Lock-up", text: "How long new money must stay in before it can be redeemed." },
  {
    term: "Gates",
    text: "Whether redemptions can be limited or suspended. Stated limits: only in cases the documents list. Issuer discretion: whenever the issuer or board decides.",
  },
  { term: "Daily cap", text: "The most that can be redeemed in one day, across all holders." },
  {
    term: "Instant exit",
    text: "A facility that pays out at once, ahead of the fund's own redemption. It has its own cap and can run dry.",
  },
];

export default async function RedemptionsPage() {
  const rows = await redemptionRows();
  const redeemable = rows.filter((r) => r.exit.redemption.available.value);
  const fast = redeemable.filter((r) => r.settlementDays !== null && r.settlementDays <= 1);
  const slow = redeemable.filter((r) => r.settlementDays !== null && r.settlementDays > MAX_SETTLEMENT_DAYS);
  const unstated = redeemable.filter((r) => r.settlementDays === null);
  const discretion = redeemable.filter((r) => {
    const g = r.exit.redemption.gatesOrSuspension;
    return g.status === "public" && g.value === "issuer-discretion";
  });

  // A value total is only shown when every asset has one; a partial sum would understate it.
  const hasValues = rows.length > 0 && rows.every((r) => r.aumUsd !== null);
  const note = (group: RedemptionRow[]) => {
    if (group.length === 0) return "None";
    const tickers = group.map((r) => r.ticker).join(", ");
    return hasValues ? `${tickers} · ${formatUsd(group.reduce((s, r) => s + (r.aumUsd ?? 0), 0))}` : tickers;
  };
  const sub = `of ${rows.length}`;

  return (
    <>
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Redemptions" }]} />
      <div className="mb-5">
        <h1 className="text-[26px] leading-9 font-semibold md:text-display">Redemption terms</h1>
        <p className="mt-1 max-w-3xl text-body text-fg-muted">
          How each tracked asset pays holders out, as its issuer publishes it: settlement time (T+N), how often
          redemptions are processed, notice, lock-ups, gates and caps. Every term links to its source.
        </p>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          className="min-w-0"
          label="Settle within a day"
          info="The issuer states T+0 or T+1: cash arrives the same or the next business day after the redemption is processed."
          infoHref="/methodology#exit"
          value={fast.length}
          sub={sub}
          note={note(fast)}
        />
        <StatCard
          className="min-w-0"
          label="Take more than a week"
          info={`The stated settlement is longer than T+${MAX_SETTLEMENT_DAYS}, more than five business days. The Exit rating marks this red.`}
          infoHref="/methodology#exit"
          value={slow.length}
          sub={sub}
          note={note(slow)}
        />
        <StatCard
          className="min-w-0"
          label="Settlement time not public"
          info="The issuer publishes no T+N settlement time, so how long a payout takes can't be checked."
          infoHref="/methodology#exit"
          value={unstated.length}
          sub={sub}
          note={note(unstated)}
        />
        <StatCard
          className="min-w-0"
          label="Can be suspended at will"
          info="The fund documents let the issuer or its board suspend redemptions at its discretion, with no published limit."
          infoHref="/methodology#exit"
          value={discretion.length}
          sub={sub}
          note={note(discretion)}
        />
      </div>

      <RedemptionTable rows={rows} />

      <Card
        title="How to read these terms"
        description="These are the terms issuers publish, not measured payout times."
        className="mt-4"
      >
        <dl className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {GLOSSARY.map((g) => (
            <div key={g.term}>
              <dt className="text-small font-medium text-fg">{g.term}</dt>
              <dd className="mt-0.5 text-small text-fg-muted">{g.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-small text-fg-muted">
          Hover a <span className="font-mono text-[11px] text-fg-subtle">[src]</span> marker for the document and the
          date it was checked. <span className="text-fg">Not public</span> means we searched the issuer&apos;s public
          documents and found no statement; hover it to see when.
        </p>
      </Card>
    </>
  );
}
