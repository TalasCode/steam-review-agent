import express from "express";
import { MAX_REVIEW_LIMIT, resolveReviewSource } from "../services/steamService.js";

const router = express.Router();

router.get("/reviews/:appId", async (request, response) => {
  const { appId } = request.params;
  const parsedReviewLimit = Number.parseInt(String(request.query.reviewLimit ?? 200), 10);

  const result = await resolveReviewSource({
    appId,
    reviewLimit: Number.isNaN(parsedReviewLimit)
      ? 200
      : Math.min(Math.max(parsedReviewLimit, 1), MAX_REVIEW_LIMIT)
  });

  response.json({
    appId,
    source: result.source,
    requestedReviewCount: result.requestedReviewCount,
    reviewCount: result.reviews.length,
    warning: result.warning ?? null,
    reviews: result.reviews
  });
});

export default router;
