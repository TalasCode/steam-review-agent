import { extractAspects } from "../tools/aggregationTools.js";
import { excerptText } from "../tools/reviewTools.js";
import { runStructuredAgent } from "../llm/llmRouter.js";

export async function runAspectAgent({ reviews, provider, question }) {
  const aspects = extractAspects(reviews);
  const draft = {
    positiveAspects: aspects.positiveAspects,
    negativeAspects: aspects.negativeAspects,
    findings: [
      `Top positive themes: ${aspects.positiveAspects.map((item) => item.aspect).join(", ") || "none detected"}.`,
      `Top negative themes: ${aspects.negativeAspects.map((item) => item.aspect).join(", ") || "none detected"}.`
    ],
    confidence: reviews.length >= 10 ? "high" : "medium"
  };

  const result = await runStructuredAgent({
    provider,
    agentName: "AspectAgent",
    goal: "aspect_extraction",
    question,
    draft,
    reviewSnippets: reviews.slice(0, 8).map((review) => excerptText(review.text))
  });

  return {
    positiveAspects: result.data.positiveAspects ?? draft.positiveAspects,
    negativeAspects: result.data.negativeAspects ?? draft.negativeAspects,
    report: {
      agent: "AspectAgent",
      goal: "aspect_extraction",
      findings: result.data.findings ?? draft.findings,
      confidence: result.data.confidence ?? draft.confidence
    },
    generatedBy: result.generatedBy,
    fallbackReason: result.fallbackReason
  };
}
