import { extractGameplayInsights, extractIssues } from "../tools/aggregationTools.js";
import { excerptText } from "../tools/reviewTools.js";
import { runStructuredAgent } from "../llm/llmRouter.js";

export async function runGameplayAgent({ reviews, provider, question, issues: existingIssues }) {
  const issues = existingIssues?.length ? existingIssues : extractIssues(reviews);
  const gameplayInsights = extractGameplayInsights(reviews, issues);
  const draft = {
    gameplayInsights,
    findings: gameplayInsights,
    confidence: gameplayInsights.length >= 2 ? "medium" : "low"
  };

  const result = await runStructuredAgent({
    provider,
    agentName: "GameplayAgent",
    goal: "gameplay_analysis",
    question,
    draft,
    reviewSnippets: reviews.slice(0, 8).map((review) => excerptText(review.text))
  });

  return {
    gameplayInsights: result.data.gameplayInsights ?? draft.gameplayInsights,
    report: {
      agent: "GameplayAgent",
      goal: "gameplay_analysis",
      findings: result.data.findings ?? draft.findings,
      confidence: result.data.confidence ?? draft.confidence
    },
    generatedBy: result.generatedBy,
    fallbackReason: result.fallbackReason
  };
}
