import {
  DashboardDemographics,
  DashboardStats,
  TourFeedbackStats,
} from "../types";
import { clusterLocations } from "./locationClusters";
import {
  barChart,
  buildReportDocument,
  emptyNote,
  esc,
  formatDate,
  num,
  percent,
  printHtmlDocument,
  table,
  timeChart,
  titleCase,
} from "./reportDocument";

export type DashboardReportOptions = {
  stats: DashboardStats;
  demographics: DashboardDemographics;
  feedback: TourFeedbackStats;
  periodLabel: string;
  dateFrom: string;
  dateTo: string;
  preparedBy?: string;
};

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const count = (value: number | undefined) => (value ?? 0).toLocaleString();
const rating = (value: number | undefined) =>
  value ? `${value.toFixed(2)} / 5` : "—";

// Day values are plain YYYY-MM-DD: format in UTC so the date never shifts.
const day = (value: string) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });

// A "name / count / percentage" table with a total row.
const breakdown = (
  heading: string,
  entries: [string, number][],
  totalLabel = "Total",
) => {
  const total = sum(entries.map(([, n]) => n));
  if (!total) return emptyNote;
  return (
    barChart(entries) +
    table(
      [
        { label: heading, width: "52%" },
        num("Count", "24%"),
        num("Percentage", "24%"),
      ],
      entries.map(([label, n]) => [esc(label), count(n), percent(n, total)]),
      [totalLabel, count(total), "100.0%"],
    )
  );
};

export function buildDashboardReportHtml(
  options: DashboardReportOptions,
): string {
  const {
    stats,
    demographics,
    feedback,
    periodLabel,
    dateFrom,
    dateTo,
    preparedBy,
  } = options;

  const overview: [string, string][] = [
    ["Total Visitors", count(stats.totalVisitors)],
    ["Registered Users", count(stats.users)],
    [
      "Active Users (last 5 minutes, at time of printing)",
      count(stats.activeUsers),
    ],
    ["Blocked Users", count(stats.blockedUsers)],
    ["Total Artifacts", count(stats.artifacts)],
    ["Artifacts with QR Code", count(stats.scannedArtifacts)],
    ["Audio Plays", count(stats.audioPlays)],
    ["Reviews", count(stats.reviews)],
    ["Average Rating", rating(stats.averageRating)],
  ];

  // Visitor trend
  const trend = stats.visitorsTrend ?? [];
  const trendTotal = sum(trend.map((p) => p.count));
  const peak = trend.reduce<(typeof trend)[number] | null>(
    (best, p) => (!best || p.count > best.count ? p : best),
    null,
  );

  // Locations
  const clustered = clusterLocations(demographics.locations);
  const regions: [string, number][] = Object.entries(clustered.regions)
    .map(([region, n]): [string, number] => [region, n])
    .sort((a, b) => b[1] - a[1]);
  if (clustered.unknownPhilippines > 0)
    regions.push(["Unresolved (Philippines)", clustered.unknownPhilippines]);

  const countries = Object.entries(clustered.international)
    .flatMap(([subRegion, data]) =>
      Object.entries(data.countries).map(([country, n]) => ({
        country,
        subRegion,
        n,
      })),
    )
    .sort((a, b) => b.n - a.n);
  const countryTotal = sum(countries.map((c) => c.n));

  // Tour feedback
  const submissions = feedback.totalSubmissions;
  const sources = Object.entries(feedback.heardFrom).sort(
    (a, b) => b[1] - a[1],
  );
  const daily = (feedback.dailyTrend ?? []).filter((d) => d.submissions > 0);

  const body = `
  <h2>1. System Overview</h2>
  ${table(
    [{ label: "Indicator", width: "70%" }, num("Value", "30%")],
    overview,
  )}

  <h2>2. Visitor Trend</h2>
  ${
    trend.length
      ? `<p class="note">Total of ${count(trendTotal)} over ${trend.length} day(s). Highest: ${count(peak?.count)} on ${peak ? day(peak.date) : "—"}.</p>
         ${timeChart(trend.map((p) => ({ day: p.date, value: p.count })))}
         ${table(
           [{ label: "Date", width: "70%" }, num("Visitors", "30%")],
           trend.map((p) => [day(p.date), count(p.count)]),
           ["Total", count(trendTotal)],
         )}`
      : emptyNote
  }

  <h2>3. Visitors by Gender</h2>
  ${breakdown("Gender", [
    ["Male", demographics.gender.male],
    ["Female", demographics.gender.female],
    ["Other", demographics.gender.other],
  ])}

  <h2>4. Visitors by Age Group</h2>
  ${breakdown("Age Group", Object.entries(demographics.ageGroups))}

  <h2>5. Visitors by Philippine Region</h2>
  ${breakdown("Region", regions)}

  <h2>6. Visitors from Other Countries</h2>
  ${
    countries.length
      ? (countries.length > 10
          ? `<p class="note">Graph shows the top 10 countries.</p>`
          : "") +
        barChart(
          countries.slice(0, 10).map((c): [string, number] => [c.country, c.n]),
        ) +
        table(
          [
            { label: "Country", width: "32%" },
            { label: "Sub-region", width: "32%" },
            num("Count", "18%"),
            num("Percentage", "18%"),
          ],
          countries.map((c) => [
            esc(c.country),
            esc(c.subRegion),
            count(c.n),
            percent(c.n, countryTotal),
          ]),
          ["Total", "", count(countryTotal), "100.0%"],
        )
      : emptyNote
  }

  <h2>7. Tour Feedback Summary</h2>
  ${table(
    [{ label: "Indicator", width: "70%" }, num("Value", "30%")],
    [
      ["Total Submissions", count(submissions)],
      ["Submissions in Last 7 Days", count(feedback.submissionsLast7d)],
      ["Submissions in Last 30 Days", count(feedback.submissionsLast30d)],
      ["Average Tour Rating", rating(feedback.avgRating)],
      [
        "Would Recommend",
        `${count(feedback.recommendYes)} (${percent(feedback.recommendYes, submissions)})`,
      ],
      [
        "Would Not Recommend",
        `${count(feedback.recommendNo)} (${percent(feedback.recommendNo, submissions)})`,
      ],
      [
        "Average Artifacts Explored",
        (feedback.avgArtifactsExplored ?? 0).toFixed(1),
      ],
    ],
  )}

  <h2>8. Rating Distribution</h2>
  ${breakdown(
    "Rating",
    ([5, 4, 3, 2, 1] as const).map((star): [string, number] => [
      `${star} of 5`,
      feedback.ratingDistribution[star],
    ]),
  )}

  <h2>9. Visit Type</h2>
  ${breakdown(
    "Visit Type",
    Object.entries(feedback.visitTypes).map(([k, v]): [string, number] => [
      titleCase(k),
      v,
    ]),
  )}

  <h2>10. How Visitors Heard About Us</h2>
  <p class="note">A visitor may select more than one source, so percentages can exceed 100%.</p>
  ${
    sources.length
      ? barChart(
          sources.map(([source, n]): [string, number] => [
            titleCase(source),
            n,
          ]),
        ) +
        table(
          [
            { label: "Source", width: "52%" },
            num("Mentions", "24%"),
            num("% of Submissions", "24%"),
          ],
          sources.map(([source, n]) => [
            esc(titleCase(source)),
            count(n),
            percent(n, submissions),
          ]),
        )
      : emptyNote
  }

  <h2>11. Daily Feedback Submissions</h2>
  <p class="note">The table omits days without submissions.</p>
  ${
    daily.length
      ? timeChart(
          feedback.dailyTrend.map((d) => ({
            day: d.day,
            value: d.submissions,
          })),
        ) +
        table(
          [
            { label: "Date", width: "52%" },
            num("Submissions", "24%"),
            num("Average Rating", "24%"),
          ],
          daily.map((d) => [
            day(d.day),
            count(d.submissions),
            rating(Number(d.avg_rating)),
          ]),
        )
      : emptyNote
  }

  <h2>12. Recent Feedback</h2>
  ${
    feedback.recentFeedback.length
      ? table(
          [
            { label: "Date", width: "15%" },
            { label: "Rating", width: "10%", align: "center" },
            { label: "Visit Type", width: "14%" },
            { label: "Recommend", width: "14%", align: "center" },
            { label: "Highlights" },
          ],
          feedback.recentFeedback.map((fb) => [
            formatDate(fb.submitted_at),
            `${fb.overall_rating} / 5`,
            esc(titleCase(fb.visit_type ?? "")),
            fb.would_recommend ? "Yes" : "No",
            fb.highlights ? esc(fb.highlights) : "—",
          ]),
        )
      : emptyNote
  }`;

  return buildReportDocument({
    title: "Dashboard Analytics Report",
    code: "DB",
    periodLabel,
    dateFrom,
    dateTo,
    preparedBy,
    body,
  });
}

export function printDashboardReport(options: DashboardReportOptions): void {
  printHtmlDocument(buildDashboardReportHtml(options));
}
