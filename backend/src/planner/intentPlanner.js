const GOAL_RULES = [
  {
    goal: "aspect_extraction",
    keywords: ["aspect", "positive", "negative", "pros", "cons", "themes", "love", "hate"]
  },
  {
    goal: "sentiment_overview",
    keywords: ["overall", "sentiment", "mood", "feeling", "mixed", "summary"]
  },
  {
    goal: "pain_point_detection",
    keywords: ["frustrated", "frustrating", "complaint", "complaints", "issue", "issues", "problem", "fix"]
  },
  {
    goal: "gameplay_analysis",
    keywords: ["gameplay", "performance", "bugs", "pricing", "multiplayer", "matchmaking", "servers", "balance", "difficulty"]
  },
  {
    goal: "product_prioritization",
    keywords: ["product manager", "priority", "prioritize", "fix first", "one week", "roadmap", "studio"]
  },
  {
    goal: "community_response",
    keywords: ["community", "tell the community", "update", "acknowledge", "message", "players"]
  }
];

export function planAnalysis(question) {
  const normalizedQuestion = question.toLowerCase();
  const goals = new Set();

  for (const rule of GOAL_RULES) {
    if (rule.keywords.some((keyword) => normalizedQuestion.includes(keyword))) {
      goals.add(rule.goal);
    }
  }

  if (normalizedQuestion.includes("top positive and negative aspects")) {
    goals.add("aspect_extraction");
    goals.add("sentiment_overview");
  }

  if (normalizedQuestion.includes("what should we tell the community")) {
    goals.add("pain_point_detection");
    goals.add("community_response");
  }

  if (normalizedQuestion.includes("what should the studio fix first")) {
    goals.add("pain_point_detection");
    goals.add("gameplay_analysis");
    goals.add("product_prioritization");
  }

  if (goals.size === 0) {
    goals.add("general_summary");
  }

  if (goals.has("product_prioritization")) {
    goals.add("pain_point_detection");
  }

  return Array.from(goals);
}
