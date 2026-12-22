"use client";

import Link from "next/link";
import posthog from "posthog-js";
import { useEffect } from "react";
import { PageTitle } from "@/components/ui/section";

export default function PageError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    posthog.captureException(error);
  }, [error]);

  return (
    <>
      <PageTitle title="This page didn't load">
        Something went wrong on our side. The rest of the site should still work.
      </PageTitle>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="button" onClick={() => retry()} className="h-11 rounded-control bg-band px-5 text-white">
          Try again
        </button>
        <Link href="/" className="link">
          Go to all assets
        </Link>
      </div>
      {error.digest && (
        <p className="mt-6 text-small text-fg-muted">
          If you report this, include the code <code className="font-mono">{error.digest}</code>.
        </p>
      )}
    </>
  );
}
