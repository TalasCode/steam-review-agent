const OLLAMA_URL = "http://localhost:11434/api/generate";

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

export async function generateOllamaJson(prompt) {
  const model = process.env.OLLAMA_MODEL || "llama3.1";

  const response = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      prompt,
      stream: false
    })
  });

  if (!response.ok) {
    throw new Error(`Ollama request failed with status ${response.status}.`);
  }

  const payload = await response.json();
  const parsed = extractJsonCandidate(payload.response ?? "");

  if (!parsed) {
    throw new Error("Ollama returned a response that could not be parsed as JSON.");
  }

  return parsed;
}
