import DashboardPageHeading from './DashboardPageHeading';

export default function HomePage({
  firstName,
  subjects = [],
  assessments = [],
  topics = [],
  hasResults = false,
  onNavigate,
}) {
  const isFirstVisit = subjects.length === 0 && topics.length === 0 && assessments.length === 0;
  const averageMastery = topics.length
    ? Math.round(topics.reduce((sum, topic) => sum + (topic.score ?? 0), 0) / topics.length)
    : 0;
  const weakestTopic = topics.length
    ? topics.reduce((weakest, topic) => ((topic.score ?? 0) < (weakest.score ?? 0) ? topic : weakest), topics[0])
    : null;

  const checklistSteps = [
    {
      id: 'subject',
      done: subjects.length > 0,
      title: 'Add a subject or upload a syllabus',
      description: 'Organize your course topics in one place.',
      actionLabel: 'Go to Subjects →',
      targetPage: 'Subjects',
    },
    {
      id: 'topics',
      done: topics.length > 0,
      title: 'Review your course topics',
      description: 'Break your subject down into bite-sized study units.',
      actionLabel: 'Open Topics →',
      targetPage: 'Topics',
    },
    {
      id: 'quiz',
      done: hasResults,
      title: 'Take your first practice quiz',
      description: 'Answer a multiple-choice check-in to measure your baseline mastery.',
      actionLabel: 'Browse Assessments →',
      targetPage: 'Assessments',
    },
  ];

  return (
    <>
      <DashboardPageHeading
        eyebrow={isFirstVisit ? 'WELCOME TO RECALLO' : 'YOUR OVERVIEW'}
        title={isFirstVisit ? `Welcome, ${firstName}!` : `Welcome back, ${firstName}!`}
        description={
          isFirstVisit
            ? 'Set up your first subject and take a quick quiz to start tracking your mastery.'
            : 'Pick up where you left off and keep moving forward.'
        }
      />

      <section className="summary-grid" aria-label="Learning summary">
        <article className="summary-card">
          <span className="summary-icon pink" aria-hidden="true">▤</span>
          <div><p>Subjects</p><strong>{String(subjects.length).padStart(2, '0')}</strong></div>
          <span className="summary-detail">{subjects.length ? 'in your library' : 'none added yet'}</span>
        </article>
        <article className="summary-card">
          <span className="summary-icon peach" aria-hidden="true">▦</span>
          <div><p>Topics</p><strong>{String(topics.length).padStart(2, '0')}</strong></div>
          <span className="summary-detail">{topics.length ? 'across your subjects' : 'waiting for a subject'}</span>
        </article>
        <article className="summary-card">
          <span className="summary-icon lavender" aria-hidden="true">✓</span>
          <div><p>Assessments</p><strong>{String(assessments.length).padStart(2, '0')}</strong></div>
          <span className="summary-detail">{assessments.length ? 'available to practice' : 'no quizzes yet'}</span>
        </article>
        <article className="summary-card">
          <span className="summary-icon mint" aria-hidden="true">↗</span>
          <div><p>Average mastery</p><strong>{topics.length ? `${averageMastery}%` : '—'}</strong></div>
          <span className="summary-detail">{topics.length ? 'across all topics' : 'complete a quiz to score'}</span>
        </article>
      </section>

      {isFirstVisit ? (
        <section className="content-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">GETTING STARTED</p>
              <h2>Your first-visit checklist</h2>
            </div>
            <span className="quiet-action">
              {checklistSteps.filter((s) => s.done).length} / {checklistSteps.length} complete
            </span>
          </div>
          <div className="topic-list">
            {checklistSteps.map((step, index) => (
              <article className="topic-item progress-topic" key={step.id}>
                <span className="topic-order">{step.done ? '✓' : String(index + 1).padStart(2, '0')}</span>
                <div className="topic-details">
                  <div className="topic-title-row">
                    <h3>{step.title}</h3>
                    <span className={`mastery-status ${step.done ? 'mastered' : 'review'}`}>
                      {step.done ? 'Done' : 'To do'}
                    </span>
                  </div>
                  <p>{step.description}</p>
                </div>
                <button className="primary-button" type="button" onClick={() => onNavigate(step.targetPage)}>
                  {step.actionLabel}
                </button>
              </article>
            ))}
          </div>
        </section>
      ) : weakestTopic ? (
        <section className="content-card home-focus">
          <div>
            <p className="eyebrow">A GOOD PLACE TO START</p>
            <h2>Review {weakestTopic.title}</h2>
            <p className="page-description">
              Your current mastery is {weakestTopic.score ?? 0}%. A short practice session can help strengthen this topic.
            </p>
          </div>
          <button className="primary-button" type="button" onClick={() => onNavigate('Assessments')}>
            Go to assessments →
          </button>
        </section>
      ) : null}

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