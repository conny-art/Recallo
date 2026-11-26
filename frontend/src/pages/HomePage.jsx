import DashboardPageHeading from './DashboardPageHeading';

export default function HomePage({ firstName, subjects, assessments, topics, onNavigate }) {
  const averageMastery = Math.round(topics.reduce((sum, topic) => sum + topic.score, 0) / topics.length);
  const weakestTopic = topics.reduce((weakest, topic) => topic.score < weakest.score ? topic : weakest, topics[0]);

  return (
    <>
      <DashboardPageHeading
        eyebrow="YOUR OVERVIEW"
        title={`Welcome back, ${firstName}!`}
        description="Pick up where you left off and keep moving forward."
      />
      <section className="summary-grid" aria-label="Learning summary">
        <article className="summary-card">
          <span className="summary-icon pink" aria-hidden="true">▤</span>
          <div><p>Subjects</p><strong>{String(subjects.length).padStart(2, '0')}</strong></div>
          <span className="summary-detail">in your library</span>
        </article>
        <article className="summary-card">
          <span className="summary-icon peach" aria-hidden="true">▦</span>
          <div><p>Topics</p><strong>{String(topics.length).padStart(2, '0')}</strong></div>
          <span className="summary-detail">across your subjects</span>
        </article>
        <article className="summary-card">
          <span className="summary-icon lavender" aria-hidden="true">✓</span>
          <div><p>Assessments</p><strong>{String(assessments.length).padStart(2, '0')}</strong></div>
          <span className="summary-detail">available to practice</span>
        </article>
        <article className="summary-card">
          <span className="summary-icon mint" aria-hidden="true">↗</span>
          <div><p>Average mastery</p><strong>{averageMastery}%</strong></div>
          <span className="summary-detail">across all topics</span>
        </article>
      </section>
      <section className="content-card home-focus">
        <div>
          <p className="eyebrow">A GOOD PLACE TO START</p>
          <h2>Review {weakestTopic.title}</h2>
          <p className="page-description">Your current mastery is {weakestTopic.score}%. A short practice session can help strengthen this topic.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => onNavigate('Assessments')}>Go to assessments →</button>
      </section>
      <div className="home-links">
        <button className="content-card home-link-card" type="button" onClick={() => onNavigate('Subjects')}>
          <span className="summary-icon pink" aria-hidden="true">📖</span>
          <span><strong>Browse your subjects</strong><small>View syllabi and topic order</small></span>
          <span aria-hidden="true">→</span>
        </button>
        <button className="content-card home-link-card" type="button" onClick={() => onNavigate('Progress')}>
          <span className="summary-icon mint" aria-hidden="true">↗</span>
          <span><strong>Check your progress</strong><small>See scores and learning status</small></span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </>
  );
}
