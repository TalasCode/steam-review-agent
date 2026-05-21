import { buildRecommendedActions } from "../tools/aggregationTools.js";
import { excerptText } from "../tools/reviewTools.js";
import { runStructuredAgent } from "../llm/llmRouter.js";

export async function runProductAgent({ reviews, provider, question, issues }) {
  const recommendedActions = buildRecommendedActions(issues, question);
  const draft = {
    recommendedActions,
    findings: recommendedActions,
    confidence: issues.length >= 2 ? "medium" : "low"
  };

  const result = await runStructuredAgent({
    provider,
    agentName: "ProductAgent",
    goal: "product_prioritization",
    question,
    draft,
    reviewSnippets: reviews.slice(0, 8).map((review) => excerptText(review.text))
  });

  return {
    recommendedActions: result.data.recommendedActions ?? draft.recommendedActions,
    report: {
      agent: "ProductAgent",
      goal: "product_prioritization",
      findings: result.data.findings ?? draft.findings,
      confidence: result.data.confidence ?? draft.confidence
    },
    generatedBy: result.generatedBy,
    fallbackReason: result.fallbackReason
  };
}
