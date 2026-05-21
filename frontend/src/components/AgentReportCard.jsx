export default function AgentReportCard({ report }) {
  return (
    <article className="mini-card">
      <div className="mini-card-header">
        <h3>{report.agent}</h3>
        <span className={`confidence ${report.confidence}`}>{report.confidence}</span>
      </div>
      <p className="goal-tag">{report.goal}</p>
      <ul className="list">
        {report.findings?.map((finding, index) => (
          <li key={`${report.agent}-${index}`}>{finding}</li>
        ))}
      </ul>
    </article>
  );
}
