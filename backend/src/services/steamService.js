import { normalizeReviews } from "../tools/reviewTools.js";

const STEAM_BASE_URL = "https://store.steampowered.com/appreviews";
export const MAX_REVIEW_LIMIT = 10000;
const DEFAULT_REVIEW_LIMIT = 200;
const STEAM_MAX_PAGE_SIZE = 100;

function normalizeReviewLimit(reviewLimit) {
  const parsed = Number.parseInt(String(reviewLimit ?? DEFAULT_REVIEW_LIMIT), 10);

  if (Number.isNaN(parsed)) {
    return DEFAULT_REVIEW_LIMIT;
  }

  return Math.min(Math.max(parsed, 1), MAX_REVIEW_LIMIT);
}

export async function fetchSteamReviews(
  appId,
  { reviewType = "all", reviewLimit = DEFAULT_REVIEW_LIMIT, numPerPage = STEAM_MAX_PAGE_SIZE } = {}
) {
  let cursor = "*";
  const collectedReviews = [];
  const safeReviewLimit = normalizeReviewLimit(reviewLimit);
  const safeNumPerPage = Math.min(Math.max(numPerPage, 1), STEAM_MAX_PAGE_SIZE);
  const maxPages = Math.ceil(safeReviewLimit / safeNumPerPage);

  for (let page = 0; page < maxPages; page += 1) {
    const params = new URLSearchParams({
      json: "1",
      filter: "recent",
      language: "english",
      purchase_type: "all",
      review_type: reviewType,
      num_per_page: String(safeNumPerPage),
      cursor
    });

    const response = await fetch(`${STEAM_BASE_URL}/${appId}?${params.toString()}`);

    if (!response.ok) {
      throw new Error(`Steam review request failed with status ${response.status}.`);
    }

    const payload = await response.json();

    if (payload.success !== 1) {
      throw new Error("Steam review response reported failure.");
    }

    collectedReviews.push(...(payload.reviews ?? []));

    if (collectedReviews.length >= safeReviewLimit) {
      break;
    }

    if (!payload.cursor || payload.cursor === cursor || (payload.reviews ?? []).length === 0) {
      break;
    }

    cursor = payload.cursor;
  }

  return normalizeReviews(collectedReviews.slice(0, safeReviewLimit), "steam");
}

export async function resolveReviewSource({
  appId,
  manualReviews,
  reviewLimit = DEFAULT_REVIEW_LIMIT
}) {
  const safeReviewLimit = normalizeReviewLimit(reviewLimit);

  if (manualReviews?.length) {
    return {
      source: "manual",
      reviews: normalizeReviews(manualReviews, "manual").slice(0, safeReviewLimit),
      requestedReviewCount: safeReviewLimit
    };
  }

  try {
    const reviews = await fetchSteamReviews(appId, { reviewLimit: safeReviewLimit });

    if (reviews.length === 0) {
      return {
        source: "steam",
        reviews: [],
        warning: "No reviews were found for this Steam app.",
        noReviewsFound: true,
        requestedReviewCount: safeReviewLimit
      };
    }

    return {
      source: "steam",
      reviews,
      requestedReviewCount: safeReviewLimit
    };
  } catch (error) {
    return {
      source: "steam",
      reviews: [],
      warning: `Steam reviews could not be fetched. ${error.message}`,
      fetchFailed: true,
      requestedReviewCount: safeReviewLimit
    };
  }
}
