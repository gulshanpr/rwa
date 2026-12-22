import { LiveSchema, type Live } from "@/lib/schema/live";
import acred from "@/lib/framework/fixtures/live/acred.json";
import buidl from "@/lib/framework/fixtures/live/buidl.json";
import falconx from "@/lib/framework/fixtures/live/falconx.json";
import jaaa from "@/lib/framework/fixtures/live/jaaa.json";
import jtrsy from "@/lib/framework/fixtures/live/jtrsy.json";
import mfOne from "@/lib/framework/fixtures/live/mf-one.json";
import ousg from "@/lib/framework/fixtures/live/ousg.json";
import syrupusdc from "@/lib/framework/fixtures/live/syrupusdc.json";
import ustb from "@/lib/framework/fixtures/live/ustb.json";
import usyc from "@/lib/framework/fixtures/live/usyc.json";

/** Real readings from October 2026, the same ones the framework tests use. Sample data ends at these values. */
export const READINGS: Record<string, Live> = Object.fromEntries(
  [acred, buidl, falconx, jaaa, jtrsy, mfOne, ousg, syrupusdc, ustb, usyc].map((r) => {
    const live = LiveSchema.parse(r);
    return [live.asset, live];
  }),
);
