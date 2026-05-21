import { summarizeSentiment, deriveMoodSummary } from "../tools/aggregationTools.js";
import { excerptText } from "../tools/reviewTools.js";
import { runStructuredAgent } from "../llm/llmRouter.js";

export async function runSentimentAgent({ reviews, provider, question }) {
  const sentiment = summarizeSentiment(reviews);
  const draft = {
    sentiment,
    findings: [deriveMoodSummary(sentiment)],
    confidence: reviews.length >= 10 ? "high" : reviews.length >= 5 ? "medium" : "low"
  };

  const result = await runStructuredAgent({
    provider,
    agentName: "SentimentAgent",
    goal: "sentiment_overview",
    question,
    draft,
    reviewSnippets: reviews.slice(0, 6).map((review) => excerptText(review.text))
  });

  return {
    sentiment: result.data.sentiment ?? sentiment,
    report: {
      agent: "SentimentAgent",
      goal: "sentiment_overview",
      findings: result.data.findings ?? draft.findings,
      confidence: result.data.confidence ?? draft.confidence
    },
    generatedBy: result.generatedBy,
    fallbackReason: result.fallbackReason
  };
}
