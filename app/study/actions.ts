"use server";

import { unstable_cache } from "next/cache";
import { requireAuth } from "@/lib/auth/roles";
import type {
  PiDetail,
  PiFilterOptions,
  PiQuestionDetail,
  PiSummary,
} from "@/lib/study/pi-types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

async function getSupabase() {
  return createClient();
}

function optionalText(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function mapPiPage(rows: Record<string, unknown>[] | null): { items: PiSummary[]; total: number } {
  const list = rows ?? [];
  const total = Number(list[0]?.total_count ?? 0);
  const items = list
    .filter((row) => row.id)
    .map((row) => ({
      ...row,
      question_count: Number(row.question_count ?? 0),
      roleplay_count: Number(row.roleplay_count ?? 0),
    })) as PiSummary[];
  return { items, total };
}

function piListArgs(input: {
  search: string;
  iaCode: string;
  clusterSlug: string;
  eventCode: string;
  tier: number;
  testClusterSlug: string;
  sort: string;
  limit: number;
  offset: number;
}) {
  return {
    p_search: input.search || null,
    p_ia_code: input.iaCode || null,
    p_cluster_slug: input.clusterSlug || null,
    p_event_code: input.eventCode || null,
    p_tier: input.tier > 0 ? input.tier : null,
    // Only sent when used, so the browser still works before the migration that adds it.
    ...(input.testClusterSlug ? { p_test_cluster_slug: input.testClusterSlug } : {}),
    ...(input.sort ? { p_sort: input.sort } : {}),
    p_limit: input.limit,
    p_offset: input.offset,
  };
}

const loadPerformanceIndicators = unstable_cache(
  async (
    search: string,
    iaCode: string,
    clusterSlug: string,
    eventCode: string,
    tier: number,
    testClusterSlug: string,
    sort: string,
    limit: number,
    offset: number,
  ) => {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc(
      "list_performance_indicators",
      piListArgs({
        search,
        iaCode,
        clusterSlug,
        eventCode,
        tier,
        testClusterSlug,
        sort,
        limit,
        offset,
      }),
    );
    if (error) throw new Error(error.message);
    return mapPiPage(data as Record<string, unknown>[] | null);
  },
  ["pi-browser-v3"],
  { revalidate: 60 },
);

export async function listPerformanceIndicators(input?: {
  search?: string;
  iaCode?: string;
  clusterSlug?: string;
  eventCode?: string;
  tier?: number;
  testClusterSlug?: string;
  sort?: "questions";
  limit?: number;
  offset?: number;
}): Promise<{ items: PiSummary[]; total: number }> {
  await requireAuth();
  const search = optionalText(input?.search) ?? "";
  const iaCode = optionalText(input?.iaCode) ?? "";
  const clusterSlug = optionalText(input?.clusterSlug) ?? "";
  const eventCode = optionalText(input?.eventCode) ?? "";
  const tier = input?.tier && [1, 2, 3].includes(input.tier) ? input.tier : 0;
  const testClusterSlug = optionalText(input?.testClusterSlug) ?? "";
  const sort = input?.sort === "questions" ? "questions" : "";
  const limit = input?.limit ?? 48;
  const offset = input?.offset ?? 0;

  try {
    return await loadPerformanceIndicators(
      search,
      iaCode,
      clusterSlug,
      eventCode,
      tier,
      testClusterSlug,
      sort,
      limit,
      offset,
    );
  } catch {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc(
      "list_performance_indicators",
      piListArgs({
        search,
        iaCode,
        clusterSlug,
        eventCode,
        tier,
        testClusterSlug,
        sort,
        limit,
        offset,
      }),
    );
    if (error) throw new Error(error.message);
    return mapPiPage(data as Record<string, unknown>[] | null);
  }
}

export async function getPerformanceIndicator(
  id: string,
  clusterSlug?: string,
): Promise<PiDetail | null> {
  await requireAuth();
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc("get_performance_indicator", {
    p_id: id,
    ...(clusterSlug ? { p_cluster_slug: clusterSlug } : {}),
  });
  if (error) throw new Error(error.message);
  if (!data) return null;

  const detail = data as Record<string, unknown>;
  return {
    ...(detail as PiDetail),
    question_count: Number(detail.question_count ?? 0),
    cluster_question_count:
      detail.cluster_question_count == null ? null : Number(detail.cluster_question_count),
    roleplay_count: Number(detail.roleplay_count ?? 0),
    questions: (detail.questions as PiDetail["questions"]) ?? [],
    roleplay_contexts: (detail.roleplay_contexts as PiDetail["roleplay_contexts"]) ?? [],
  };
}

export async function getPiQuestion(id: string): Promise<PiQuestionDetail | null> {
  await requireAuth();
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc("get_pi_question", {
    p_question_id: id,
  });
  if (error) throw new Error(error.message);
  if (!data) return null;
  const detail = data as PiQuestionDetail;
  return { ...detail, choices: detail.choices ?? [] };
}

const getCachedPiFilterOptions = unstable_cache(
  async () => {
    const supabase = createAdminClient();
    const { data, error } = await supabase.rpc("list_pi_filter_options");
    if (error) throw new Error(error.message);
    return data as PiFilterOptions;
  },
  ["pi-filter-options"],
  { revalidate: 3600 },
);

export async function getPiFilterOptions(): Promise<PiFilterOptions> {
  await requireAuth();
  return getCachedPiFilterOptions();
}

export async function searchPisForTest(search?: string) {
  await requireAuth();
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc("search_pis_for_test", {
    p_search: optionalText(search) ?? null,
    p_limit: 40,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as { id: string; pi_code: string; indicator_text: string; question_count: number }[];
}
