import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPiQuestion } from "@/app/study/actions";
import { SocialPage, SocialPanel } from "@/components/layout/social-ui";
import { PageHeader } from "@/components/page-header";
import { PiQuestionView } from "@/components/study/PiQuestionView";
import { requireAuth } from "@/lib/auth/roles";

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
  if (!UUID.test(questionId)) notFound();

  const question = await getPiQuestion(questionId);
  if (!question) notFound();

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
        backHref={`/study/pis/${id}${query.tests === "mine" ? "?tests=mine" : ""}`}
        backLabel={question.pi_code ?? "Performance indicator"}
        eyebrow={source || "Test question"}
        title={question.pi_code ? `${question.pi_code} question` : "Test question"}
        description={question.indicator_text ?? undefined}
      />
      <SocialPanel className="p-6 sm:p-8">
        <PiQuestionView question={question} />
      </SocialPanel>
    </SocialPage>
  );
}
