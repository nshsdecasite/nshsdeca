-- PI browser: open one test question with its choices, answer, and rationale.

CREATE OR REPLACE FUNCTION public.get_pi_question(p_question_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, practice, testbank
AS $$
DECLARE
    result jsonb;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    SELECT jsonb_build_object(
        'id', q.id,
        'question_text', q.question_text,
        'rationale', q.rationale,
        'pi_id', pi.id,
        'pi_code', pi.pi_code,
        'indicator_text', pi.indicator_text,
        'exam_code', src.exam_code,
        'exam_year', src.exam_year,
        'cluster_name', src.cluster_name,
        'display_order', src.display_order,
        'choices', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                'id', qc.id,
                'label', qc.choice_label,
                'text', qc.choice_text,
                'is_correct', qc.is_correct
            ) ORDER BY qc.display_order)
            FROM testbank.question_choices qc
            WHERE qc.question_id = q.id
        ), '[]'::jsonb)
    )
    INTO result
    FROM testbank.questions q
    LEFT JOIN practice.performance_indicators pi ON pi.id = q.pi_id
    LEFT JOIN LATERAL (
        SELECT e.exam_code, e.year AS exam_year, c.name AS cluster_name, eq.display_order
        FROM testbank.exam_questions eq
        JOIN testbank.exams e ON e.id = eq.exam_id
        LEFT JOIN practice.clusters c ON c.id = e.cluster_id
        WHERE eq.question_id = q.id
        ORDER BY e.year DESC NULLS LAST, eq.display_order
        LIMIT 1
    ) src ON true
    WHERE q.id = p_question_id;

    RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_pi_question(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_pi_question(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
