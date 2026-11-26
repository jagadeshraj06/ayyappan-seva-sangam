import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard, Card } from "@/components/ui/Card";
import { ContributionsTable } from "@/components/contributions/ContributionsTable";
import { EditContributorForm } from "@/components/contributors/EditContributorForm";
import { getContributorById } from "@/lib/queries";
import { formatCurrency, formatDate, formatPhone } from "@/lib/format";


type Params = Promise<{ id: string }>;

export default async function ContributorDetailPage({
  params,
}: {
  params: Params;
}) {
  await connection();
  const { id } = await params;
  const data = await getContributorById(id);
  if (!data) notFound();

  const { contributor, contributions, totalMoney, goodsLabels } = data;
  const moneyCount = contributions.filter((c) => c.contribution_type === "money")
    .length;
  const goodsCount = contributions.filter((c) => c.contribution_type === "goods")
    .length;
  const dates = contributions.map((c) => c.contribution_date).sort();
  const first = dates[0];
  const latest = dates[dates.length - 1];

  return (
    <div>
      <PageHeader
        title={contributor.name}
        description={`Phone: ${formatPhone(contributor.phone)}`}
        actions={
          <>
            <EditContributorForm
              id={contributor.id}
              name={contributor.name}
              phone={contributor.phone}
            />
            <a
              href={`/api/export?format=xlsx&scope=contributor&contributorId=${contributor.id}`}
              className="inline-flex items-center justify-center rounded-md border border-border-strong bg-white px-4 py-2.5 text-sm font-medium hover:bg-surface"
            >
              Export history
            </a>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Money Contributed"
          value={formatCurrency(totalMoney)}
          hint={`${moneyCount} money contribution${moneyCount === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Goods Contributed"
          value={String(goodsCount)}
          hint={goodsLabels.length ? goodsLabels.join(", ") : "No goods yet"}
        />
        <StatCard
          label="First / Latest"
          value={first ? formatDate(first).split(" ").slice(0, 2).join(" ") : "—"}
          hint={
            first && latest
              ? `${formatDate(first)} · ${formatDate(latest)}`
              : undefined
          }
        />
        <StatCard
          label="Total contributions"
          value={String(contributions.length)}
          hint="All records linked to this person"
        />
      </div>

      <Card className="mt-6 overflow-hidden sm:mt-8">
        <div className="border-b border-border px-4 py-4 sm:px-5">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold">
            All contributions
          </h2>
        </div>
        <ContributionsTable contributions={contributions} />
      </Card>

      <p className="mt-4 text-sm text-muted">
        <Link href="/contributors" className="text-accent hover:underline">
          ← Back to contributors
        </Link>
      </p>
    </div>
  );
}
