import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";
import { UnlockForm } from "./UnlockForm";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function UnlockPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const next = Array.isArray(sp.next) ? sp.next[0] : sp.next;

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-white p-6 sm:p-8">
        <div className="mb-6 text-center">
          <p className="font-[family-name:var(--font-display)] text-xl font-semibold leading-snug tracking-tight sm:text-2xl">
            {BRAND_NAME}
          </p>
          <p className="mt-2 text-sm text-muted">{BRAND_TAGLINE}</p>
        </div>
        <p className="mb-6 text-center text-sm text-muted">
          Enter the access password to open the records. There is no public
          signup.
        </p>
        <UnlockForm nextPath={next && next.startsWith("/") ? next : "/"} />
      </div>
    </div>
  );
}
