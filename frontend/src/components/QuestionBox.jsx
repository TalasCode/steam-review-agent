const SUGGESTED_QUESTIONS = [
  "What are the top positive and negative aspects?",
  "What are players most frustrated about?",
  "What should the studio fix first?",
  "What would a product manager conclude?",
  "What should we tell the community?"
];

export default function QuestionBox({
  question,
  loading,
  onQuestionChange,
  onAnalyze
}) {
  return (
    <section className="panel">
      <div className="section-heading">
        <h2>Ask a review question</h2>
        <p>
          The planner selects the right analysis goals, then the selected agents produce structured outputs.
        </p>
      </div>

      <label className="field">
        <span>Question</span>
        <textarea
          rows="5"
          value={question}
          onChange={(event) => onQuestionChange(event.target.value)}
          placeholder="If the studio only has one week, what should they fix first?"
        />
      </label>

      <div className="chip-row">
        {SUGGESTED_QUESTIONS.map((item) => (
          <button
            key={item}
            type="button"
            className="chip"
            onClick={() => onQuestionChange(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="action-row">
        <button type="button" className="primary-button" onClick={onAnalyze} disabled={loading}>
          {loading ? "Analyzing..." : "Analyze"}
        </button>
      </div>
    </section>
  );
}
