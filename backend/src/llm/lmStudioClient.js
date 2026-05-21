const LM_STUDIO_BASE_URL = process.env.LM_STUDIO_BASE_URL || "http://localhost:1234/v1";

function stripCodeFences(text) {
  return text.replace(/```json|```/gi, "").trim();
}

function extractJsonCandidate(text) {
  const trimmed = stripCodeFences(text);

  try {
    return JSON.parse(trimmed);
  } catch (_error) {
    const match = trimmed.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (!match) {
      return null;
    }

    try {
      return JSON.parse(match[0]);
    } catch (_nestedError) {
      return null;
    }
  }
}

export async function generateLmStudioJson(prompt) {
  const model = process.env.LM_STUDIO_MODEL || "local-model";
  const response = await fetch(`${LM_STUDIO_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: {
        type: "json_object"
      },
      messages: [
        {
          role: "system",
          content: "You are a structured JSON-only analyst. Return valid JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`LM Studio request failed with status ${response.status}.`);
  }

  const payload = await response.json();
  const text = payload.choices?.[0]?.message?.content ?? "";
  const parsed = extractJsonCandidate(text);

  if (!parsed) {
    throw new Error("LM Studio returned a response that could not be parsed as JSON.");
  }

  return parsed;
}
