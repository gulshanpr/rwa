import Link from "next/link";
import { SITE } from "@/lib/site";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-wash">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-10 md:grid-cols-[minmax(0,1fr)_auto] md:gap-16 md:px-6 lg:px-8">
        <div className="max-w-[68ch] space-y-3 text-small text-fg-muted">
          <p>{SITE.disclaimer}</p>
          <p>
            {SITE.name} is in beta. We are still improving the checks, so ratings can change without the asset changing.
            Every change is in the{" "}
            <Link href="/changelog" className="link">
              changelog
            </Link>
            .
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-8 text-small max-md:[&_a]:inline-flex max-md:[&_a]:min-h-11 max-md:[&_a]:items-center md:grid-cols-1 md:gap-y-2">
            <li>
              <Link href="/methodology" className="link">
                How we rate
              </Link>
            </li>
            <li>
              <Link href="/changelog" className="link">
                Changelog
              </Link>
            </li>
            <li>
              <Link href="/methodology#disclaimer" className="link">
                Disclaimer
              </Link>
            </li>
            <li>
              <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="link">
                Source code on GitHub
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
