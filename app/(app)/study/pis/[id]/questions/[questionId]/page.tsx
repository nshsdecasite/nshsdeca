import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPerformanceIndicator, getPiQuestion } from "@/app/study/actions";
import { DecaButton } from "@/components/deca/button";
import { SocialPage, SocialPanel } from "@/components/layout/social-ui";
import { PageHeader } from "@/components/page-header";
import { PiQuestionView } from "@/components/study/PiQuestionView";
import { requireAuth } from "@/lib/auth/roles";
import { loadMyProfile } from "@/lib/data/request-cache";

export const metadata: Metadata = {
  title: "Test question",
};

type PiQuestionPageProps = {
  params: Promise<{ id: string; questionId: string }>;
  searchParams: Promise<{ tests?: string }>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PiQuestionPage({ params, searchParams }: PiQuestionPageProps) {
  const [{ id, questionId }, query] = await Promise.all([params, searchParams]);
  await requireAuth(`/study/pis/${id}/questions/${questionId}`);
  if (!UUID.test(id) || !UUID.test(questionId)) notFound();

  const profile = await loadMyProfile();
  const clusterSlug = profile?.cluster_slug?.trim() || undefined;
  const onlyMine = query.tests === "mine" && Boolean(clusterSlug);
  const testsQuery = onlyMine ? "?tests=mine" : "";

  // The same list the PI page shows, so Back and Next walk it in the same order.
  const [question, pi] = await Promise.all([
    getPiQuestion(questionId),
    getPerformanceIndicator(id, onlyMine ? clusterSlug : undefined),
  ]);
  if (!question) notFound();

  const list = pi?.questions ?? [];
  const index = list.findIndex((item) => item.id === questionId);
  const previous = index > 0 ? list[index - 1] : null;
  const next = index >= 0 && index < list.length - 1 ? list[index + 1] : null;
  const questionHref = (targetId: string) =>
    `/study/pis/${id}/questions/${targetId}${testsQuery}`;

  const source = [
    question.exam_code,
    question.exam_year ? String(question.exam_year) : null,
    question.cluster_name,
    question.display_order ? `Q${question.display_order}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <SocialPage>
      <PageHeader
        backHref={`/study/pis/${id}${testsQuery}`}
        backLabel={question.pi_code ?? "Performance indicator"}
        eyebrow={source || "Test question"}
        title={question.pi_code ? `${question.pi_code} question` : "Test question"}
        description={question.indicator_text ?? undefined}
      />
      <SocialPanel className="p-6 sm:p-8">
        <PiQuestionView key={question.id} question={question} />
      </SocialPanel>

      {index >= 0 ? (
        <nav
          aria-label="Questions for this PI"
          className="mt-6 flex items-center justify-between gap-3"
        >
          {previous ? (
            <DecaButton href={questionHref(previous.id)} variant="outline" size="sm">
              ← Back
            </DecaButton>
          ) : (
            <span />
          )}
          <p className="text-sm font-semibold tabular-nums text-muted-foreground">
            Question {index + 1} of {list.length}
          </p>
          {next ? (
            <DecaButton href={questionHref(next.id)} size="sm">
              Next →
            </DecaButton>
          ) : (
            <DecaButton href={`/study/pis/${id}${testsQuery}`} variant="outline" size="sm">
              All questions
            </DecaButton>
          )}
        </nav>
      ) : null}
    </SocialPage>
  );
}
