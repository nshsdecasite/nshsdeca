-- Custom tests failed on every start: Postgres rejects SELECT DISTINCT with
-- ORDER BY random() ("ORDER BY expressions must appear in select list").
-- Dedupe the question ids first, then shuffle and pick from that set.

CREATE OR REPLACE FUNCTION public.create_custom_test_session(
    p_question_count integer DEFAULT 20,
    p_cluster_slug text DEFAULT NULL::text,
    p_ia_code text DEFAULT NULL::text,
    p_pi_id uuid DEFAULT NULL::uuid
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'testbank', 'practice'
AS $function$
DECLARE
    v_user_id uuid := auth.uid();
    v_session_id uuid;
    v_question_ids uuid[];
    v_count int := greatest(least(coalesce(p_question_count, 20), 100), 5);
    v_label text;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    SELECT coalesce(array_agg(id), ARRAY[]::uuid[])
    INTO v_question_ids
    FROM (
        SELECT matched.id
        FROM (
            SELECT DISTINCT q.id
            FROM testbank.questions q
            LEFT JOIN practice.instructional_areas ia ON ia.id = q.instructional_area_id
            WHERE q.pi_id IS NOT NULL
              AND (p_ia_code IS NULL OR btrim(p_ia_code) = '' OR ia.code = upper(p_ia_code))
              AND (p_pi_id IS NULL OR q.pi_id = p_pi_id)
              AND (
                  p_cluster_slug IS NULL OR btrim(p_cluster_slug) = '' OR
                  EXISTS (
                      SELECT 1
                      FROM testbank.exam_questions eq
                      JOIN testbank.exams e ON e.id = eq.exam_id
                      JOIN practice.clusters c ON c.id = e.cluster_id
                      WHERE eq.question_id = q.id AND c.slug = p_cluster_slug
                  )
              )
        ) matched
        ORDER BY random()
        LIMIT v_count
    ) picked;

    IF coalesce(array_length(v_question_ids, 1), 0) = 0 THEN
        RAISE EXCEPTION 'No questions match those filters';
    END IF;

    v_label := trim(both ' ·' FROM concat_ws(
        ' · ',
        CASE WHEN p_cluster_slug IS NOT NULL AND btrim(p_cluster_slug) <> '' THEN initcap(replace(p_cluster_slug, '-', ' ')) END,
        CASE WHEN p_ia_code IS NOT NULL AND btrim(p_ia_code) <> '' THEN upper(p_ia_code) END,
        CASE WHEN p_pi_id IS NOT NULL THEN 'PI focus' END,
        array_length(v_question_ids, 1)::text || ' questions'
    ));

    INSERT INTO testbank.test_sessions (user_id, session_type, total_questions, config)
    VALUES (
        v_user_id,
        'custom',
        array_length(v_question_ids, 1),
        jsonb_build_object('question_ids', to_jsonb(v_question_ids), 'label', v_label)
    )
    RETURNING id INTO v_session_id;

    RETURN jsonb_build_object('id', v_session_id, 'total_questions', array_length(v_question_ids, 1));
END;
$function$;

GRANT EXECUTE ON FUNCTION public.create_custom_test_session(int, text, text, uuid) TO authenticated;
