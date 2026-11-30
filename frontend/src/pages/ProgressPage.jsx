import DashboardPageHeading from './DashboardPageHeading';
import { getStatus } from './dashboardData';

export default function ProgressPage({ topics = [], onNavigate }) {
  if (topics.length === 0) {
    return (
      <>
        <DashboardPageHeading
          eyebrow="YOUR LEARNING JOURNEY"
          title="Progress"
          description="See your mastery and find topics that may need a little more review."
        />
        <section className="content-card home-focus">
          <div>
            <p className="eyebrow">NO PROGRESS YET</p>
            <h2>Take a quiz to unlock topic mastery</h2>
            <p className="page-description">
              Once you add topics and complete an assessment, your mastery score per topic will appear here.
            </p>
          </div>
          {onNavigate && (
            <button className="primary-button" type="button" onClick={() => onNavigate('Assessments')}>
              Go to assessments →
            </button>
          )}
        </section>
      </>
    );
  }

  const averageMastery = Math.round(topics.reduce((sum, topic) => sum + (topic.score ?? 0), 0) / topics.length);

  return (
    <>
      <DashboardPageHeading
        eyebrow="YOUR LEARNING JOURNEY"
        title="Progress"
        description="See your mastery and find topics that may need a little more review."
      />
      <section className="summary-card progress-summary">
        <span className="summary-icon mint" aria-hidden="true">↗</span>
        <div><p>Average mastery</p><strong>{averageMastery}%</strong></div>
        <span className="summary-detail">across {topics.length} topics</span>
      </section>
      <section className="content-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">BY SUBJECT & TOPIC</p>
            <h2>Topic mastery</h2>
          </div>
          <span className="quiet-action">{topics.length} topics</span>
        </div>
        <div className="topic-list">
          {topics.map((topic) => {
            const score = Math.round(topic.score ?? 0);
            const status = getStatus(score);
            return (
              <article className="topic-item progress-topic" key={topic.id ?? `${topic.subject}-${topic.title}`}>
                <span className="topic-order">{topic.order}</span>
                <div className="topic-details">
                  <div className="topic-title-row">
                    <h3>{topic.title}</h3>
                    <span className={`mastery-status ${status.className}`}>{status.label}</span>
                  </div>
                  <p>{topic.subject} <span aria-hidden="true">·</span> {topic.description}</p>
                  <div className="mastery-track" aria-label={`${score}% mastery`}>
                    <span className={`mastery-fill ${status.className}`} style={{ width: `${score}%` }} />
                  </div>
                </div>
                <strong className="mastery-score">{score}%</strong>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}