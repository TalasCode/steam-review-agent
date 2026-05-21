export const POSITIVE_KEYWORDS = [
  "fun",
  "addictive",
  "beautiful",
  "smooth",
  "great",
  "love",
  "excellent",
  "immersive",
  "worth it",
  "replayable"
];

export const NEGATIVE_KEYWORDS = [
  "bug",
  "bugs",
  "crash",
  "crashes",
  "lag",
  "boring",
  "repetitive",
  "expensive",
  "server",
  "servers",
  "matchmaking",
  "pay to win",
  "toxic",
  "unbalanced",
  "stutter",
  "fps"
];

export const ISSUE_CATEGORY_KEYWORDS = {
  performance: ["performance", "lag", "stutter", "fps", "optimization", "smooth"],
  bugs: ["bug", "bugs", "crash", "crashes", "glitch", "broken"],
  multiplayer: ["server", "servers", "matchmaking", "multiplayer", "co-op", "friends", "cheater", "cheaters"],
  gameplay: ["gameplay", "mechanics", "controls", "combat", "boring", "repetitive", "difficulty"],
  pricing: ["expensive", "price", "pricing", "worth it", "dlc", "battle pass", "pay to win", "microtransaction"],
  content: ["content", "maps", "modes", "variety", "updates", "endgame", "replayable"],
  balance: ["balance", "balanced", "unbalanced", "overpowered", "underpowered", "matchmaking"],
  community: ["toxic", "community", "cheater", "cheaters", "harassment"]
};

export const THEME_DEFINITIONS = {
  gameplay: {
    label: "Gameplay",
    keywords: ["gameplay", "combat", "mechanics", "gunplay", "controls", "loop"]
  },
  performance: {
    label: "Performance",
    keywords: ["performance", "fps", "stutter", "lag", "smooth", "optimization"]
  },
  visuals: {
    label: "Visuals",
    keywords: ["beautiful", "graphics", "art", "visuals", "atmosphere", "maps"]
  },
  audio: {
    label: "Audio",
    keywords: ["music", "soundtrack", "audio", "sound", "sound design"]
  },
  progression: {
    label: "Progression",
    keywords: ["progression", "grind", "rewards", "loot", "unlock", "battle pass"]
  },
  multiplayer: {
    label: "Multiplayer",
    keywords: ["server", "servers", "matchmaking", "multiplayer", "co-op", "friends"]
  },
  balance: {
    label: "Balance",
    keywords: ["balance", "balanced", "unbalanced", "difficulty", "overpowered", "underpowered"]
  },
  pricing: {
    label: "Pricing",
    keywords: ["expensive", "price", "pricing", "worth it", "pay to win", "microtransaction"]
  },
  content: {
    label: "Content",
    keywords: ["content", "variety", "replayable", "maps", "modes", "endgame"]
  },
  stability: {
    label: "Stability",
    keywords: ["bug", "bugs", "crash", "crashes", "glitch", "broken"]
  },
  community: {
    label: "Community",
    keywords: ["community", "toxic", "cheater", "cheaters"]
  }
};

export function normalizeReviews(rawReviews = [], source = "steam") {
  return rawReviews
    .map((review, index) => {
      if (typeof review === "string") {
        return {
          id: `${source}-${index + 1}`,
          text: review.trim(),
          votedUp: null,
          playtimeHours: null
        };
      }

      const text = review.review ?? review.text ?? "";

      return {
        id:
          review.id ??
          review.recommendationid ??
          `${source}-${index + 1}`,
        text: String(text).trim(),
        votedUp:
          typeof review.voted_up === "boolean"
            ? review.voted_up
            : typeof review.votedUp === "boolean"
              ? review.votedUp
              : null,
        playtimeHours: review.author?.playtime_forever
          ? Math.round((review.author.playtime_forever / 60) * 10) / 10
          : review.playtimeHours ?? null
      };
    })
    .filter((review) => review.text.length > 0);
}

export function countKeywordMatches(text, keywords = []) {
  const normalized = text.toLowerCase();
  return keywords.reduce((count, keyword) => {
    return count + (normalized.includes(keyword.toLowerCase()) ? 1 : 0);
  }, 0);
}

export function inferTextSentiment(text) {
  const positiveHits = countKeywordMatches(text, POSITIVE_KEYWORDS);
  const negativeHits = countKeywordMatches(text, NEGATIVE_KEYWORDS);

  if (positiveHits === 0 && negativeHits === 0) {
    return "neutral";
  }

  if (positiveHits > 0 && negativeHits > 0) {
    return positiveHits === negativeHits
      ? "mixed"
      : positiveHits > negativeHits
        ? "positive"
        : "negative";
  }

  return positiveHits > negativeHits ? "positive" : "negative";
}

export function getReviewSentiment(review) {
  if (typeof review.votedUp === "boolean") {
    return review.votedUp ? "positive" : "negative";
  }

  return inferTextSentiment(review.text);
}

export function excerptText(text, maxLength = 140) {
  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength - 3).trim()}...`;
}

export function collectEvidence(reviews, keywords, limit = 3) {
  const matches = [];

  for (const review of reviews) {
    const lowerText = review.text.toLowerCase();
    if (keywords.some((keyword) => lowerText.includes(keyword.toLowerCase()))) {
      matches.push(excerptText(review.text));
    }

    if (matches.length >= limit) {
      break;
    }
  }

  return matches;
}
