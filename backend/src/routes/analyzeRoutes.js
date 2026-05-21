import express from "express";
import { runAspectAgent } from "../agents/aspectAgent.js";
import { runCommunityAgent } from "../agents/communityAgent.js";
import { runGameplayAgent } from "../agents/gameplayAgent.js";
import { runIssueAgent } from "../agents/issueAgent.js";
import { runProductAgent } from "../agents/productAgent.js";
import { runSentimentAgent } from "../agents/sentimentAgent.js";
import { runSummaryAgent } from "../agents/summaryAgent.js";
import { planAnalysis } from "../planner/intentPlanner.js";
import { analysisRequestSchema, formatZodError } from "../schemas/analysisSchemas.js";
import { resolveReviewSource } from "../services/steamService.js";
import { summarizeSentiment } from "../tools/aggregationTools.js";

const router = express.Router();

router.post("/", async (request, response) => {
  const parsed = analysisRequestSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({
      error: formatZodError(parsed.error)
    });
  }

  const {
    appId,
    question,
    provider,
    reviewLimit,
    reviews: manualReviews
  } = parsed.data;
  const reviewSource = await resolveReviewSource({
    appId,
    manualReviews,
    reviewLimit
  });
  const reviews = reviewSource.reviews;
  const plan = planAnalysis(question);

  if (reviews.length === 0 && (reviewSource.noReviewsFound || reviewSource.fetchFailed)) {
    return response.json({
      game: {
        appId,
        source: reviewSource.source,
        requestedReviewCount: reviewSource.requestedReviewCount ?? reviewLimit,
        reviewCount: 0
      },
      question,
      plan,
      answer: reviewSource.noReviewsFound
        ? `No reviews found for Steam App ID ${appId}. Try another game.`
        : `Steam reviews could not be fetched for App ID ${appId}. Try again later.`,
      sentiment: {
        positive: 0,
        negative: 0,
        neutral: 0,
        mixed: 0
      },
      positiveAspects: [],
      negativeAspects: [],
      issues: [],
      gameplayInsights: [],
      recommendedActions: [],
      communityMessage: "",
      agentReports: [],
      generatedBy: "mock",
      warning: reviewSource.warning ?? null
    });
  }

  const state = {
    sentiment: summarizeSentiment(reviews),
    positiveAspects: [],
    negativeAspects: [],
    issues: [],
    gameplayInsights: [],
    recommendedActions: [],
    communityMessage: ""
  };
  const agentReports = [];
  const fallbackReasons = [];
  let generatedBy = provider === "ollama" ? "ollama" : "mock";

  if (plan.includes("sentiment_overview")) {
    const result = await runSentimentAgent({ reviews, provider, question });
    state.sentiment = result.sentiment;
    agentReports.push(result.report);
    if (result.generatedBy === "mock") {
      generatedBy = "mock";
    }
    if (result.fallbackReason) {
      fallbackReasons.push(result.fallbackReason);
    }
  }

  if (plan.includes("aspect_extraction")) {
    const result = await runAspectAgent({ reviews, provider, question });
    state.positiveAspects = result.positiveAspects;
    state.negativeAspects = result.negativeAspects;
    agentReports.push(result.report);
    if (result.generatedBy === "mock") {
      generatedBy = "mock";
    }
    if (result.fallbackReason) {
      fallbackReasons.push(result.fallbackReason);
    }
  }

  if (plan.includes("pain_point_detection")) {
    const result = await runIssueAgent({ reviews, provider, question });
    state.issues = result.issues;
    agentReports.push(result.report);
    if (result.generatedBy === "mock") {
      generatedBy = "mock";
    }
    if (result.fallbackReason) {
      fallbackReasons.push(result.fallbackReason);
    }
  }

  if (plan.includes("gameplay_analysis")) {
    const result = await runGameplayAgent({
      reviews,
      provider,
      question,
      issues: state.issues
    });
    state.gameplayInsights = result.gameplayInsights;
    agentReports.push(result.report);
    if (result.generatedBy === "mock") {
      generatedBy = "mock";
    }
    if (result.fallbackReason) {
      fallbackReasons.push(result.fallbackReason);
    }
  }

  if (plan.includes("product_prioritization")) {
    const result = await runProductAgent({
      reviews,
      provider,
      question,
      issues: state.issues
    });
    state.recommendedActions = result.recommendedActions;
    agentReports.push(result.report);
    if (result.generatedBy === "mock") {
      generatedBy = "mock";
    }
    if (result.fallbackReason) {
      fallbackReasons.push(result.fallbackReason);
    }
  }

  if (plan.includes("community_response")) {
    const result = await runCommunityAgent({
      reviews,
      provider,
      question,
      issues: state.issues,
      positiveAspects: state.positiveAspects
    });
    state.communityMessage = result.communityMessage;
    agentReports.push(result.report);
    if (result.generatedBy === "mock") {
      generatedBy = "mock";
    }
    if (result.fallbackReason) {
      fallbackReasons.push(result.fallbackReason);
    }
  }

  if (state.issues.length === 0 && reviews.length > 0) {
    const result = await runIssueAgent({ reviews, provider: "mock", question });
    state.issues = result.issues;
  }

  if (state.recommendedActions.length === 0 && state.issues.length > 0) {
    const result = await runProductAgent({
      reviews,
      provider: "mock",
      question,
      issues: state.issues
    });
    state.recommendedActions = result.recommendedActions;
  }

  const summaryResult = await runSummaryAgent({
    provider,
    question,
    state,
    reviewCount: reviews.length
  });
  agentReports.push(summaryResult.report);
  if (summaryResult.generatedBy === "mock") {
    generatedBy = "mock";
  }
  if (summaryResult.fallbackReason) {
    fallbackReasons.push(summaryResult.fallbackReason);
  }

  const llmWarning =
    provider === "ollama" && fallbackReasons.length > 0
      ? `Ollama fallback: ${fallbackReasons[0]}`
      : null;

  return response.json({
    game: {
      appId,
      source: reviewSource.source,
      requestedReviewCount: reviewSource.requestedReviewCount ?? reviewLimit,
      reviewCount: reviews.length
    },
    question,
    plan,
    answer: summaryResult.answer,
    sentiment: state.sentiment,
    positiveAspects: state.positiveAspects,
    negativeAspects: state.negativeAspects,
    issues: state.issues,
    gameplayInsights: state.gameplayInsights,
    recommendedActions: state.recommendedActions,
    communityMessage: state.communityMessage,
    agentReports,
    generatedBy,
    warning: reviewSource.warning ?? llmWarning,
    llmWarning
  });
});

export default router;
