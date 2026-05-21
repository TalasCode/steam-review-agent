import { deriveMoodSummary } from "../tools/aggregationTools.js";
import { runStructuredAgent } from "../llm/llmRouter.js";

function buildFallbackAnswer(question, state) {
  const leadIssue = state.issues[0]?.label?.toLowerCase();
  const topPositive =
    state.positiveAspects
      .map((item) => item.aspect?.toLowerCase())
      .find((aspect) => aspect && aspect !== leadIssue) ?? null;
  const mood = deriveMoodSummary(state.sentiment);
  const intro = `Question: ${question}`;

  if (leadIssue && topPositive) {
    return `${intro}\n\n${mood} Players most often praise ${topPositive}, while the biggest drag is ${leadIssue}. ${state.recommendedActions[0] ?? "The clearest next step is to address the highest-frequency complaint first."}`;
  }

  return `${intro}\n\n${mood} ${state.recommendedActions[0] ?? "Use the reported issues and aspect themes as the next decision input."}`;
}

export async function runSummaryAgent({ provider, question, state, reviewCount }) {
  const draft = {
    answer: buildFallbackAnswer(question, state),
    findings: [
      `Review count analyzed: ${reviewCount}.`,
      deriveMoodSummary(state.sentiment)
    ],
    confidence: reviewCount >= 10 ? "high" : "medium"
  };

  const result = await runStructuredAgent({
    provider,
    agentName: "SummaryAgent",
    goal: "general_summary",
    question,
    draft,
    reviewSnippets: [
      ...state.recommendedActions.slice(0, 2),
      ...state.gameplayInsights.slice(0, 2),
      ...state.issues.slice(0, 2).map((issue) => `${issue.label}: ${issue.summary}`)
    ]
  });

  return {
    answer: result.data.answer ?? draft.answer,
    report: {
      agent: "SummaryAgent",
      goal: "general_summary",
      findings: result.data.findings ?? draft.findings,
      confidence: result.data.confidence ?? draft.confidence
    },
    generatedBy: result.generatedBy,
    fallbackReason: result.fallbackReason
  };
}
