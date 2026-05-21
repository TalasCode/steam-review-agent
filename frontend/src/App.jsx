import { useState } from "react";
import { analyzeReviews } from "./api";
import QuestionBox from "./components/QuestionBox.jsx";
import ResultDashboard from "./components/ResultDashboard.jsx";
import SteamAppInput from "./components/SteamAppInput.jsx";

export default function App() {
  const [appId, setAppId] = useState("730");
  const [provider, setProvider] = useState("lmstudio");
  const [reviewLimit, setReviewLimit] = useState("500");
  const [question, setQuestion] = useState("What are the top positive and negative aspects?");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleAnalyze() {
    setLoading(true);
    setError("");

    try {
      const payload = {
        appId: appId.trim() || "730",
        question,
        provider,
        reviewLimit: Number(reviewLimit)
      };

      const analysis = await analyzeReviews(payload);
      setResult(analysis);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function handleAppIdChange(value) {
    setAppId(value);
    setResult(null);
  }

  return (
    <main className="app-shell">
      <div className="background-orb orb-one" />
      <div className="background-orb orb-two" />

      <div className="content-wrap">
        <SteamAppInput
          appId={appId}
          provider={provider}
          reviewLimit={reviewLimit}
          onAppIdChange={handleAppIdChange}
          onProviderChange={setProvider}
          onReviewLimitChange={setReviewLimit}
        />

        <QuestionBox
          question={question}
          loading={loading}
          onQuestionChange={setQuestion}
          onAnalyze={handleAnalyze}
        />

        {error ? <p className="error-banner">{error}</p> : null}

        <ResultDashboard result={result} />
      </div>
    </main>
  );
}
