/* eslint-disable prettier/prettier */
/**
 * Builds the Tour Feedback Report as a standalone document and prints it from a
 * hidden iframe, so none of the dashboard UI or theme can end up on paper.
 *
 * Place in: src/utils/printFeedbackReport.ts
 */
import { TourFeedbackRow } from "../types";
import { getTourFeedbackSentiment } from "./sentiment";
import {
  average,
  barChart,
  buildReportDocument,
  emptyNote as empty,
  esc,
  formatDate,
  formatTime,
  num,
  percent,
  printHtmlDocument,
  table,
  titleCase,
} from "./reportDocument";

export type FeedbackReportOptions = {
  rows: TourFeedbackRow[];
  periodLabel: string;
  dateFrom: string;
  dateTo: string;
  filters: { label: string; value: string }[];
  sortLabel: string;
  preparedBy?: string;
};

const VISIT_TYPE_LABELS: Record<string, string> = {
  solo: "Solo",
  couple: "Couple",
  family: "Family",
  group: "Group",
  school: "School",
};

const RATING_LABELS: Record<number, string> = {
  5: "Excellent",
  4: "Very Good",
  3: "Good",
  2: "Fair",
  1: "Poor",
};

const SENTIMENT_LABELS = {
  positive: "Positive",
  neutral: "Neutral",
  negative: "Negative",
} as const;

const visitTypeLabel = (value: string | null | undefined) =>
  value ? (VISIT_TYPE_LABELS[value] ?? titleCase(value)) : "Not specified";

const sentimentOf = (row: TourFeedbackRow) =>
  row.highlights?.trim() || row.suggestions?.trim()
    ? getTourFeedbackSentiment(row.highlights, row.suggestions, row.sentiment)
    : null;

export function buildFeedbackReportHtml(options: FeedbackReportOptions): string {
  const { rows, periodLabel, dateFrom, dateTo, filters, sortLabel, preparedBy } =
    options;

  const total = rows.length;
  const avgRating = average(rows.map((r) => r.overall_rating));
  const recommendYes = rows.filter((r) => r.would_recommend === true).length;
  const recommendNo = total - recommendYes;
  const totalArtifacts = rows.reduce((s, r) => s + (r.total_artifacts ?? 0), 0);
  const commented = rows.filter(
    (r) => r.highlights?.trim() || r.suggestions?.trim(),
  );

  // Rating distribution
  const ratingRows = [5, 4, 3, 2, 1].map((rating) => {
    const count = rows.filter((r) => r.overall_rating === rating).length;
    return [
      `${rating} of 5`,
      RATING_LABELS[rating],
      count.toLocaleString(),
      percent(count, total),
    ];
  });

  // Visit type breakdown
  const byVisitType = new Map<string, TourFeedbackRow[]>();
  rows.forEach((r) => {
    const key = visitTypeLabel(r.visit_type);
    byVisitType.set(key, [...(byVisitType.get(key) ?? []), r]);
  });
  const visitRows = [...byVisitType.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .map(([label, list]) => [
      esc(label),
      list.length.toLocaleString(),
      percent(list.length, total),
      average(list.map((r) => r.overall_rating)).toFixed(2),
      percent(list.filter((r) => r.would_recommend).length, list.length),
      average(list.map((r) => r.total_artifacts ?? 0)).toFixed(1),
    ]);

  // Sentiment breakdown (only feedback with written comments)
  const sentimentRows = (["positive", "neutral", "negative"] as const).map(
    (key) => {
      const count = commented.filter(
        (r) => (sentimentOf(r) ?? "neutral") === key,
      ).length;
      return [
        SENTIMENT_LABELS[key],
        count.toLocaleString(),
        percent(count, commented.length),
      ];
    },
  );

  // Referral sources
  const sources = new Map<string, number>();
  rows.forEach((r) =>
    r.heard_from?.forEach((h) => sources.set(h, (sources.get(h) ?? 0) + 1)),
  );
  const sourceRows = [...sources.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([source, count]) => [
      esc(titleCase(source)),
      count.toLocaleString(),
      percent(count, total),
    ]);

  // Detailed register
  const registerRows = rows.map((r, i) => {
    const sentiment = sentimentOf(r);
    return [
      String(i + 1),
      `${formatDate(r.submitted_at)}<br><span class="muted">${formatTime(r.submitted_at)}</span>`,
      `${r.overall_rating} / 5`,
      esc(visitTypeLabel(r.visit_type)),
      r.would_recommend ? "Yes" : "No",
      String(r.total_artifacts ?? 0),
      r.heard_from?.length
        ? esc(r.heard_from.map(titleCase).join(", "))
        : "—",
      sentiment ? SENTIMENT_LABELS[sentiment] : "—",
    ];
  });

  // Comments, numbered to match the register
  const commentRows = rows.flatMap((r, i) => {
    const highlights = r.highlights?.trim();
    const suggestions = r.suggestions?.trim();
    if (!highlights && !suggestions) return [];
    return [
      [
        String(i + 1),
        formatDate(r.submitted_at),
        [
          highlights
            ? `<div class="comment"><strong>Highlights:</strong> ${esc(highlights)}</div>`
            : "",
          suggestions
            ? `<div class="comment"><strong>Suggestions:</strong> ${esc(suggestions)}</div>`
            : "",
        ].join(""),
      ],
    ];
  });

  const summary: [string, string, string][] = [
    ["Total Submissions", total.toLocaleString(), "Feedback forms received"],
    [
      "Average Overall Rating",
      total ? `${avgRating.toFixed(2)} / 5` : "—",
      "Mean of all ratings",
    ],
    [
      "Would Recommend",
      `${recommendYes.toLocaleString()} (${percent(recommendYes, total)})`,
      "Visitors who answered Yes",
    ],
    [
      "Would Not Recommend",
      `${recommendNo.toLocaleString()} (${percent(recommendNo, total)})`,
      "All other responses",
    ],
    [
      "Submissions with Comments",
      `${commented.length.toLocaleString()} (${percent(commented.length, total)})`,
      "Wrote highlights or suggestions",
    ],
    [
      "Artifacts Explored",
      totalArtifacts.toLocaleString(),
      `Average of ${total ? (totalArtifacts / total).toFixed(1) : "0.0"} per submission`,
    ],
  ];

  const body = `
  <h2>1. Executive Summary</h2>
  ${table(
    [{ label: "Indicator", width: "34%" }, num("Result", "24%"), { label: "Description" }],
    summary,
  )}

  <h2>2. Rating Distribution</h2>
  ${barChart(
    [5, 4, 3, 2, 1].map((n): [string, number] => [
      `${n} of 5`,
      rows.filter((r) => r.overall_rating === n).length,
    ]),
  )}
  ${table(
    [{ label: "Rating" }, { label: "Interpretation" }, num("No. of Responses"), num("Percentage")],
    ratingRows,
    ["Total", "", total.toLocaleString(), total ? "100.0%" : "0.0%"],
  )}

  <h2>3. Analysis by Visit Type</h2>
  ${barChart(
    [...byVisitType.entries()]
      .map(([label, list]): [string, number] => [label, list.length])
      .sort((a, b) => b[1] - a[1]),
  )}
  ${
    visitRows.length
      ? table(
          [
            { label: "Visit Type" },
            num("Responses"),
            num("Share"),
            num("Avg. Rating"),
            num("Would Recommend"),
            num("Avg. Artifacts"),
          ],
          visitRows,
        )
      : empty
  }

  <h2>4. Comment Sentiment</h2>
  <p class="note">Based on the ${commented.length.toLocaleString()} submission(s) with written comments.</p>
  ${barChart(
    (["positive", "neutral", "negative"] as const).map((key): [string, number] => [
      SENTIMENT_LABELS[key],
      commented.filter((r) => (sentimentOf(r) ?? "neutral") === key).length,
    ]),
  )}
  ${table(
    [{ label: "Sentiment" }, num("No. of Responses"), num("Percentage")],
    sentimentRows,
    ["Total", commented.length.toLocaleString(), commented.length ? "100.0%" : "0.0%"],
  )}

  <h2>5. How Visitors Heard About Us</h2>
  <p class="note">A visitor may select more than one source, so percentages can exceed 100%.</p>
  ${barChart(
    [...sources.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([source, n]): [string, number] => [titleCase(source), n]),
  )}
  ${
    sourceRows.length
      ? table(
          [{ label: "Source" }, num("No. of Mentions"), num("% of Submissions")],
          sourceRows,
        )
      : empty
  }

  <h2>6. Detailed Feedback Register</h2>
  ${
    registerRows.length
      ? table(
          [
            { label: "No.", width: "6%", align: "center" },
            { label: "Date &amp; Time", width: "14%" },
            { label: "Rating", width: "8%", align: "center" },
            { label: "Visit Type", width: "12%" },
            { label: "Recom&shy;mend", width: "10%", align: "center" },
            { label: "Artifacts", width: "11%", align: "right" },
            { label: "Heard From", width: "26%" },
            { label: "Senti&shy;ment", width: "13%" },
          ],
          registerRows,
          undefined,
          "register",
        )
      : empty
  }

  <h2>7. Visitor Comments</h2>
  <p class="note">"No." refers to the same record in the Detailed Feedback Register.</p>
  ${
    commentRows.length
      ? table(
          [
            { label: "No.", width: "7%", align: "center" },
            { label: "Date", width: "15%" },
            { label: "Comment" },
          ],
          commentRows,
        )
      : empty
  }`;

  return buildReportDocument({
    title: "Visitor Tour Feedback Report",
    code: "FB",
    periodLabel,
    dateFrom,
    dateTo,
    preparedBy,
    extraMeta: [
      [
        "Filters Applied",
        filters.length
          ? filters.map((f) => `${f.label}: ${f.value}`).join("; ")
          : "None (all records in period)",
      ],
      ["Record Order", sortLabel],
    ],
    body,
  });
}

export function printFeedbackReport(options: FeedbackReportOptions): void {
  printHtmlDocument(buildFeedbackReportHtml(options));
}