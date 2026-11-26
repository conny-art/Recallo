import DashboardPageHeading from './DashboardPageHeading';

export default function AssessmentsPage({ assessments, onStartQuiz }) {
  return (
    <>
      <DashboardPageHeading
        eyebrow="PRACTICE & CHECK IN"
        title="Assessments"
        description="Review assessments connected to the topics in your subjects."
      />
      <section className="content-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">AVAILABLE TO PRACTICE</p>
            <h2>Topic assessments</h2>
          </div>
          <span className="quiet-action">{assessments.length} assessments</span>
        </div>
        <div className="assessment-list">
          {assessments.map((assessment) => (
            <article className="assessment-item" key={assessment.title}>
              <span className="assessment-icon" aria-hidden="true">✎</span>
              <div className="assessment-info">
                <h3>{assessment.title}</h3>
                <p>{assessment.subject} <span aria-hidden="true">·</span> {assessment.topic}</p>
                <span className="assessment-meta">{assessment.questions} questions <span aria-hidden="true">·</span> Best score {assessment.score}%</span>
              </div>
              <button className="primary-button" type="button" onClick={onStartQuiz}>Start →</button>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
