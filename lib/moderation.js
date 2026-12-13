export async function loadModerationData(supabase) {
  const [reportsResult, historyResult] = await Promise.all([
    supabase
      .from("comment_reports")
      .select(`
        comment_id,
        reason,
        created_at,
        comments (
          id,
          story,
          body,
          created_at,
          parent_id,
          profiles (
            display_name
          )
        )
      `)
      .order("created_at", { ascending: false }),

    supabase
      .from("moderation_log")
      .select(`
        id,
        admin_id,
        comment_id,
        story,
        action,
        report_count,
        created_at
      `)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (reportsResult.error) {
    throw reportsResult.error;
  }

  if (historyResult.error) {
    throw historyResult.error;
  }

  const grouped = new Map();

  for (const report of reportsResult.data ?? []) {
    const comment = report.comments;

    if (!comment) continue;

    if (!grouped.has(report.comment_id)) {
      grouped.set(report.comment_id, {
        id: comment.id,
        story: comment.story,
        body: comment.body,
        author: comment.profiles?.display_name || null,
        createdAt: comment.created_at,
        parentId: comment.parent_id,
        reports: [],
      });
    }

    grouped.get(report.comment_id).reports.push({
      reason: report.reason,
      createdAt: report.created_at,
    });
  }

  const reportedComments = Array.from(grouped.values());

  reportedComments.sort(
    (a, b) => b.reports.length - a.reports.length
  );

  return {
    reportedComments,
    history: historyResult.data ?? [],
  };
}