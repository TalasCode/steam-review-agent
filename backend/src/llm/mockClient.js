export async function runMockJson({ draft }) {
  return {
    ...draft,
    generatedBy: "mock"
  };
}
