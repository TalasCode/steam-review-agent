import { buildCommunityMessage } from "../tools/aggregationTools.js";
import { excerptText } from "../tools/reviewTools.js";
import { runStructuredAgent } from "../llm/llmRouter.js";

export async function runCommunityAgent({
  reviews,
  provider,
  question,
  issues,
  positiveAspects
}) {
  const communityMessage = buildCommunityMessage({ issues, positiveAspects });
  const draft = {
    communityMessage,
    findings: [communityMessage],
    confidence: issues.length > 0 ? "medium" : "low"
  };

  const result = await runStructuredAgent({
    provider,
    agentName: "CommunityAgent",
    goal: "community_response",
    question,
    draft,
    reviewSnippets: reviews.slice(0, 6).map((review) => excerptText(review.text))
  });

  return {
    communityMessage: result.data.communityMessage ?? draft.communityMessage,
    report: {
      agent: "CommunityAgent",
      goal: "community_response",
      findings: result.data.findings ?? draft.findings,
      confidence: result.data.confidence ?? draft.confidence
    },
    generatedBy: result.generatedBy,
    fallbackReason: result.fallbackReason
  };
}
