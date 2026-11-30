import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SelectMenu } from "@/components/ui/select-menu";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type PiFiltersProps = {
  instructionalAreas: { code: string; name: string }[];
  current: {
    search?: string;
    ia?: string;
    event?: string;
    tier?: string;
    tests?: string;
    sort?: string;
  };
  /** The member's cluster, when they have one. Enables the "my tests" filter. */
  clusterName?: string;
};

function buildHref(
  current: PiFiltersProps["current"],
  patch: Record<string, string | undefined>,
) {
  const params = new URLSearchParams();
  const merged = { ...current, ...patch };
  if (merged.search) params.set("search", merged.search);
  if (merged.ia) params.set("ia", merged.ia);
  if (merged.event) params.set("event", merged.event);
  if (merged.tier) params.set("tier", merged.tier);
  if (merged.tests) params.set("tests", merged.tests);
  if (merged.sort) params.set("sort", merged.sort);
  const query = params.toString();
  return query ? `/study/pis?${query}` : "/study/pis?all=1";
}

export function PiFilters({
  instructionalAreas,
  current,
  clusterName,
}: PiFiltersProps) {
  const testOptions = clusterName
    ? [
        { label: "All PIs", active: !current.tests, href: buildHref(current, { tests: undefined }) },
        {
          label: `On my ${clusterName} tests`,
          active: current.tests === "mine",
          // Drop the event filter so every PI with a question on those tests shows.
          href: buildHref(current, { tests: "mine", event: undefined }),
        },
      ]
    : [];

  return (
    <Card className="p-5">
      {testOptions.length ? (
        <div className="mb-4 flex flex-wrap gap-2">
          {testOptions.map((option) => (
            <Link
              key={option.label}
              href={option.href}
              aria-current={option.active ? "true" : undefined}
              className={cn(
                "rounded-full px-4 py-2 text-[13px] font-bold transition-[background-color,color] duration-150 active:scale-[0.96]",
                option.active
                  ? "bg-ever-dk text-white"
                  : "bg-white text-ink shadow-card hover:bg-ever-lt",
              )}
            >
              {option.label}
            </Link>
          ))}
        </div>
      ) : null}
      <form action="/study/pis" method="get">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <Label htmlFor="pi-search">Search</Label>
            <Input
              id="pi-search"
              type="search"
              name="search"
              defaultValue={current.search ?? ""}
              placeholder="PI code or keywords…"
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="pi-ia">Instructional area</Label>
            <SelectMenu
              id="pi-ia"
              name="ia"
              defaultValue={current.ia ?? ""}
              className="mt-2"
              options={[
                { value: "", label: "All areas" },
                ...instructionalAreas.map((area) => ({
                  value: area.code,
                  label: `${area.code} — ${area.name}`,
                })),
              ]}
            />
          </div>

          <div>
            <Label htmlFor="pi-tier">Tier</Label>
            <SelectMenu
              id="pi-tier"
              name="tier"
              defaultValue={current.tier ?? ""}
              className="mt-2"
              searchable={false}
              options={[
                { value: "", label: "All tiers" },
                { value: "1", label: "Tier 1" },
                { value: "2", label: "Tier 2" },
                { value: "3", label: "Tier 3" },
              ]}
            />
          </div>

          <div>
            <Label htmlFor="pi-sort">Sort</Label>
            <SelectMenu
              id="pi-sort"
              name="sort"
              defaultValue={current.sort ?? ""}
              className="mt-2"
              searchable={false}
              options={[
                { value: "", label: "PI code (A–Z)" },
                { value: "questions", label: "Most questions" },
              ]}
            />
          </div>
        </div>

        {current.event ? <input type="hidden" name="event" value={current.event} /> : null}
        {current.tests ? <input type="hidden" name="tests" value={current.tests} /> : null}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="submit">Apply filters</Button>
          <Button variant="ghost" asChild>
            <Link href="/study/pis?all=1">Clear</Link>
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function PiFilterPills({
  current,
  clusterName,
}: {
  current: PiFiltersProps["current"];
  clusterName?: string;
}) {
  const pills = [
    current.tests
      ? { label: `On my ${clusterName ?? "cluster"} tests`, key: "tests" }
      : null,
    current.event ? { label: `Event: ${current.event}`, key: "event" } : null,
    current.search ? { label: `Search: ${current.search}`, key: "search" } : null,
    current.ia ? { label: `IA: ${current.ia}`, key: "ia" } : null,
    current.tier ? { label: `Tier ${current.tier}`, key: "tier" } : null,
    current.sort === "questions" ? { label: "Most questions first", key: "sort" } : null,
  ].filter(Boolean) as { label: string; key: keyof PiFiltersProps["current"] }[];

  if (pills.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {pills.map((pill) => (
        <Link key={pill.key} href={buildHref(current, { [pill.key]: undefined })}>
          <Badge className="gap-2 normal-case transition-colors hover:bg-primary/15">
            {pill.label}
            <span aria-hidden>×</span>
          </Badge>
        </Link>
      ))}
    </div>
  );
}
