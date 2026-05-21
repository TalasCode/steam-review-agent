import { runMockJson } from "./mockClient.js";
import { generateOllamaJson } from "./ollamaClient.js";

function buildAgentPrompt({ agentName, goal, question, draft, reviewSnippets }) {
  return `
You are ${agentName} in Steam Review Agent Lab.
Goal: ${goal}
User question: ${question}

Review snippets:
${reviewSnippets.map((snippet, index) => `${index + 1}. ${snippet}`).join("\n")}

Draft JSON:
${JSON.stringify(draft, null, 2)}

Instructions:
- Return valid JSON only.
- Do not wrap JSON in markdown.
- Keep the same top-level structure as the draft.
- Improve wording and findings, but do not invent unsupported facts.
- Use confidence values low, medium, or high.
`.trim();
}

function mergeDraftWithResponse(draft, response) {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    return draft;
  }

  return {
    ...draft,
    ...response
  };
}

export async function runStructuredAgent({
  provider,
  agentName,
  goal,
  question,
  draft,
  reviewSnippets = []
}) {
  if (provider !== "ollama") {
    const data = await runMockJson({ draft, goal, question });
    return { data, generatedBy: "mock", fallbackReason: null };
  }

  try {
    const prompt = buildAgentPrompt({
      agentName,
      goal,
      question,
      draft,
      reviewSnippets
    });
    const response = await generateOllamaJson(prompt);

    return {
      data: mergeDraftWithResponse(draft, response),
      generatedBy: "ollama",
      fallbackReason: null
    };
  } catch (error) {
    const data = await runMockJson({ draft, goal, question });
    return {
      data: {
        ...data,
        fallbackReason: error.message
      },
      generatedBy: "mock",
      fallbackReason: error.message
    };
  }
}
