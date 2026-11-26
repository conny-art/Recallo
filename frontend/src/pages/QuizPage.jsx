import DashboardPageHeading from './DashboardPageHeading';
import { ANSWER_OPTIONS } from './dashboardData';

export default function QuizPage() {
  return (
    <>
      <DashboardPageHeading
        eyebrow="PRACTICE A TOPIC"
        title="Quiz"
        description="A sample multiple-choice question linked to an assessment topic."
      />
      <section className="content-card quiz-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ALGORITHM CHECK-IN</p>
            <h2>Sorting & Searching Algorithms</h2>
          </div>
          <span className="question-count">01 / 10</span>
        </div>
        <h3 className="question-title">What is the main purpose of a sorting algorithm?</h3>
        <div className="answer-list">
          {ANSWER_OPTIONS.map((option) => (
            <div className={`answer-option${option.correct ? ' answer-correct' : ''}`} key={option.key}>
              <span className={`answer-radio${option.correct ? ' answer-radio-selected' : ''}`} aria-hidden="true" />
              <span className="answer-key">{option.key}</span>
              <span className="answer-text">{option.text}</span>
              {option.correct && <span className="correct-label">Correct answer</span>}
            </div>
          ))}
        </div>
        <div className="evaluation-preview">
          <span className="evaluation-check" aria-hidden="true">✓</span>
          <span><strong>Automatic evaluation</strong><small>Answers are checked against the correct choice.</small></span>
          <span className="evaluation-result">Correct</span>
        </div>
        <span className="submit-preview">Submit answer <span aria-hidden="true">→</span></span>
      </section>
    </>
  );
}
