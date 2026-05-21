import {
  ISSUE_CATEGORY_KEYWORDS,
  THEME_DEFINITIONS,
  collectEvidence,
  countKeywordMatches,
  getReviewSentiment,
  inferTextSentiment
} from "./reviewTools.js";

const CATEGORY_LABELS = {
  performance: "Performance",
  bugs: "Bugs",
  multiplayer: "Multiplayer",
  gameplay: "Gameplay",
  pricing: "Pricing",
  content: "Content",
  balance: "Balance",
  community: "Community"
};

function createEmptySentimentSummary() {
  return {
    positive: 0,
    negative: 0,
    neutral: 0,
    mixed: 0
  };
}

function severityFromScore(score) {
  if (score >= 8) {
    return "high";
  }

  if (score >= 4) {
    return "medium";
  }

  return "low";
}

export function summarizeSentiment(reviews) {
  const sentiment = createEmptySentimentSummary();

  for (const review of reviews) {
    const label = getReviewSentiment(review);
    sentiment[label] += 1;
  }

  return sentiment;
}

export function extractAspects(reviews) {
  const scoredThemes = Object.entries(THEME_DEFINITIONS).map(([key, config]) => ({
    key,
    label: config.label,
    positiveMentions: 0,
    negativeMentions: 0
  }));
  const positiveEligibleThemes = new Set([
    "gameplay",
    "performance",
    "visuals",
    "audio",
    "progression",
    "multiplayer",
    "balance",
    "pricing",
    "content"
  ]);

  for (const review of reviews) {
    const textSentiment = inferTextSentiment(review.text);
    const sentiment = textSentiment === "neutral" ? getReviewSentiment(review) : textSentiment;
    const lowerText = review.text.toLowerCase();

    for (const theme of scoredThemes) {
      const definition = THEME_DEFINITIONS[theme.key];
      const matched = definition.keywords.some((keyword) =>
        lowerText.includes(keyword.toLowerCase())
      );

      if (!matched) {
        continue;
      }

      if (sentiment === "negative") {
        theme.negativeMentions += 1;
      } else {
        theme.positiveMentions += 1;
      }
    }
  }

  const positiveReviews = reviews.filter((review) => {
    const textSentiment = inferTextSentiment(review.text);
    const sentiment = textSentiment === "neutral" ? getReviewSentiment(review) : textSentiment;
    return sentiment === "positive";
  });
  const negativeReviews = reviews.filter((review) => {
    const textSentiment = inferTextSentiment(review.text);
    const sentiment = textSentiment === "neutral" ? getReviewSentiment(review) : textSentiment;
    return sentiment === "negative" || sentiment === "mixed";
  });

  const positiveAspects = scoredThemes
    .filter(
      (theme) =>
        theme.positiveMentions > 0 &&
        positiveEligibleThemes.has(theme.key) &&
        theme.positiveMentions > theme.negativeMentions
    )
    .sort((left, right) => right.positiveMentions - left.positiveMentions)
    .slice(0, 5)
    .map((theme) => ({
      aspect: theme.label,
      mentions: theme.positiveMentions,
      evidence: collectEvidence(positiveReviews, THEME_DEFINITIONS[theme.key].keywords, 2)
    }));

  const negativeAspects = scoredThemes
    .filter((theme) => theme.negativeMentions > 0)
    .sort((left, right) => right.negativeMentions - left.negativeMentions)
    .slice(0, 5)
    .map((theme) => ({
      aspect: theme.label,
      mentions: theme.negativeMentions,
      evidence: collectEvidence(negativeReviews, THEME_DEFINITIONS[theme.key].keywords, 2)
    }));

  return { positiveAspects, negativeAspects };
}

export function extractIssues(reviews) {
  const issueScores = Object.entries(ISSUE_CATEGORY_KEYWORDS).map(([key, keywords]) => ({
    category: key,
    label: CATEGORY_LABELS[key],
    mentions: 0,
    severity: "low",
    evidence: collectEvidence(reviews, keywords, 2)
  }));

  for (const review of reviews) {
    const sentiment = getReviewSentiment(review);
    const weight = sentiment === "negative" ? 2 : sentiment === "mixed" ? 1.5 : 1;

    for (const issue of issueScores) {
      const hits = countKeywordMatches(review.text, ISSUE_CATEGORY_KEYWORDS[issue.category]);
      if (hits === 0) {
        continue;
      }

      issue.mentions += weight * hits;
    }
  }

  return issueScores
    .filter((issue) => issue.mentions > 0)
    .map((issue) => ({
      category: issue.category,
      label: issue.label,
      mentions: Math.round(issue.mentions),
      severity: severityFromScore(issue.mentions),
      summary: buildIssueSummary(issue.label, issue.category),
      evidence: issue.evidence
    }))
    .sort((left, right) => right.mentions - left.mentions)
    .slice(0, 6);
}

function buildIssueSummary(label, category) {
  const summaryByCategory = {
    performance: "Players repeatedly mention frame drops, lag, or general optimization problems.",
    bugs: "Reviews call out crashes, glitches, or broken flows that interrupt play sessions.",
    multiplayer: "Players are running into server, matchmaking, or online session quality issues.",
    gameplay: "Some reviewers like the core loop, but others describe it as repetitive or shallow.",
    pricing: "There is visible friction around price, value, DLC, or pay-to-win perceptions.",
    content: "Players want more variety, endgame depth, or a stronger content cadence.",
    balance: "Complaints point to unfair matchups, overtuned systems, or inconsistent difficulty.",
    community: "Players flag toxicity, cheaters, or poor social environment as a drag on retention."
  };

  return summaryByCategory[category] ?? `${label} shows up as a recurring concern in the review set.`;
}

export function extractGameplayInsights(reviews, issues) {
  const insightMap = [
    {
      category: "gameplay",
      text: "Core mechanics are getting attention, which suggests the moment-to-moment loop is shaping overall review quality."
    },
    {
      category: "balance",
      text: "Balance and fairness concerns are strong enough to affect match satisfaction and long-term retention."
    },
    {
      category: "multiplayer",
      text: "Online reliability is materially influencing how players judge the game, especially around matchmaking and servers."
    },
    {
      category: "performance",
      text: "Performance complaints are bleeding into the gameplay experience rather than staying a pure technical footnote."
    },
    {
      category: "content",
      text: "Replayability appears constrained by content depth and variety, particularly for repeat players."
    }
  ];

  const topIssues = issues.map((issue) => issue.category);
  const insights = insightMap
    .filter((item) => topIssues.includes(item.category))
    .map((item) => item.text);

  if (insights.length === 0 && reviews.length > 0) {
    insights.push(
      "The review set is broad and mixed enough that the gameplay conversation spans both design quality and operational stability."
    );
  }

  return insights.slice(0, 4);
}

export function buildRecommendedActions(issues, question) {
  const actions = [];
  const topIssue = issues[0];

  if (topIssue) {
    actions.push(
      `Fix ${topIssue.label.toLowerCase()} first because it has the strongest combination of frequency and severity.`
    );
  }

  if (issues.some((issue) => issue.category === "performance")) {
    actions.push("Ship a targeted performance patch with patch-note transparency on fps, stutter, and lag improvements.");
  }

  if (issues.some((issue) => issue.category === "multiplayer")) {
    actions.push("Audit matchmaking and server health to remove friction from early-session multiplayer experiences.");
  }

  if (issues.some((issue) => issue.category === "content")) {
    actions.push("Bundle a short-term content or rewards improvement so fixes also feel player-visible.");
  }

  if (question.toLowerCase().includes("one week")) {
    actions.push("Use a one-week plan: stabilize the top issue, communicate scope clearly, and defer broader roadmap work.");
  }

  if (actions.length === 0) {
    actions.push("Keep reinforcing what players already praise while reducing the most repeated friction point.");
  }

  return actions.slice(0, 5);
}

export function buildCommunityMessage({ issues, positiveAspects }) {
  const praise = positiveAspects[0]?.aspect ?? "the core game";
  const issue = issues[0]?.label?.toLowerCase() ?? "the biggest friction points";

  return `Thanks for the recent feedback. Players are still responding well to ${praise.toLowerCase()}, but we also see repeated frustration around ${issue}. Our near-term focus is fixing the highest-impact problems first, sharing progress clearly, and making sure the next update improves the day-to-day player experience.`;
}

export function deriveMoodSummary(sentiment) {
  const total = Object.values(sentiment).reduce((sum, count) => sum + count, 0);
  if (total === 0) {
    return "No usable reviews were available, so the mood signal is limited.";
  }

  const positiveShare = Math.round((sentiment.positive / total) * 100);
  const negativeShare = Math.round((sentiment.negative / total) * 100);

  if (positiveShare >= 60) {
    return `Overall mood skews positive, with about ${positiveShare}% of reviews landing positive.`;
  }

  if (negativeShare >= 50) {
    return `Overall mood is under pressure, with about ${negativeShare}% of reviews landing negative.`;
  }

  return "Player mood is mixed, with praise for the core experience offset by repeated friction points.";
}
