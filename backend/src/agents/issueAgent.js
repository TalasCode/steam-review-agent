import { extractIssues } from "../tools/aggregationTools.js";
import { excerptText } from "../tools/reviewTools.js";
import { runStructuredAgent } from "../llm/llmRouter.js";

export async function runIssueAgent({ reviews, provider, question }) {
  const issues = extractIssues(reviews);
  const draft = {
    issues,
    findings: issues.map(
      (issue) => `${issue.label}: ${issue.summary}`
    ),
    confidence: reviews.length >= 10 ? "high" : "medium"
  };

  const result = await runStructuredAgent({
    provider,
    agentName: "IssueAgent",
    goal: "pain_point_detection",
    question,
    draft,
    reviewSnippets: reviews.slice(0, 8).map((review) => excerptText(review.text))
  });

  return {
    issues: result.data.issues ?? draft.issues,
    report: {
      agent: "IssueAgent",
      goal: "pain_point_detection",
      findings: result.data.findings ?? draft.findings,
      confidence: result.data.confidence ?? draft.confidence
    },
    generatedBy: result.generatedBy,
    fallbackReason: result.fallbackReason
  };
}
