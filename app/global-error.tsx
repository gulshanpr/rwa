"use client";

import posthog from "posthog-js";
import { useEffect } from "react";
import "./globals.css";

// Replaces the root layout, so it has no top bar and none of the site's fonts.
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    posthog.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
        <title>RWABeat didn&apos;t load</title>
        <main className="mx-auto max-w-[40rem] px-4 py-16 md:py-24">
          <h1 className="text-h1">RWABeat didn&apos;t load</h1>
          <p className="mt-2 text-[18px] leading-[28px] text-fg-muted">
            Something went wrong on our side. Trying again often helps.
          </p>
          <button type="button" onClick={() => retry()} className="mt-6 h-11 rounded-control bg-band px-5 text-white">
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
