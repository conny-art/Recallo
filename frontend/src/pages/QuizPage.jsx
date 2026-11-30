import { useEffect, useState } from 'react';
import { API_URL } from '../api/config';
import { useAuth } from '../AuthContext';
import DashboardPageHeading from './DashboardPageHeading';

const OPTION_KEYS = [
  { key: 'A', field: 'optionA' },
  { key: 'B', field: 'optionB' },
  { key: 'C', field: 'optionC' },
  { key: 'D', field: 'optionD' },
];

export default function QuizPage({
  assessments = [],
  selectedAssessmentId = null,
  onSelectAssessment,
  onQuizSubmitted,
  onNavigate,
}) {
  const { user } = useAuth();
  const studentId = user?.id;

  const [assessmentId, setAssessmentId] = useState(selectedAssessmentId || assessments[0]?.id || '');
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [submissionResult, setSubmissionResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (selectedAssessmentId) {
      setAssessmentId(selectedAssessmentId);
    } else if (!assessmentId && assessments.length > 0) {
      setAssessmentId(assessments[0].id);
    }
  }, [selectedAssessmentId, assessments]);

  useEffect(() => {
    if (!assessmentId) {
      setQuestions([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');
    setSubmissionResult(null);
    setSelectedAnswers({});
    setCurrentIndex(0);

    fetch(`${API_URL}/api/assessments/${assessmentId}/questions`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Could not load questions (HTTP ${res.status})`);
        return res.json();
      })
      .then((data) => {
        if (!cancelled) {
          setQuestions(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [assessmentId]);

  const activeAssessment = assessments.find((a) => String(a.id) === String(assessmentId));

  if (assessments.length === 0) {
    return (
      <>
        <DashboardPageHeading
          eyebrow="PRACTICE A TOPIC"
          title="Quiz"
          description="Test your recall with multiple-choice questions."
        />
        <section className="content-card home-focus">
          <div>
            <p className="eyebrow">NO QUIZZES AVAILABLE</p>
            <h2>Create an assessment first</h2>
            <p className="page-description">
              Once an assessment and its questions are added to a topic, you can practice them here.
            </p>
          </div>
          {onNavigate && (
            <button className="primary-button" type="button" onClick={() => onNavigate('Assessments')}>
              Go to Assessments →
            </button>
          )}
        </section>
      </>
    );
  }

  const handleChooseOption = (questionId, key) => {
    if (submissionResult) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: key }));
  };

  const handleSubmitQuiz = async () => {
    if (!studentId) {
      setError('You must be logged in to submit a quiz.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        studentId,
        answers: questions.map((q) => ({
          questionId: q.id,
          selectedAnswer: selectedAnswers[q.id] || '',
        })),
      };
      const res = await fetch(`${API_URL}/api/assessments/${assessmentId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Quiz submission failed (HTTP ${res.status})`);
      const data = await res.json();
      setSubmissionResult(data);
      if (onQuizSubmitted) onQuizSubmitted(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetake = () => {
    setSubmissionResult(null);
    setSelectedAnswers({});
    setCurrentIndex(0);
    setError('');
  };

  if (submissionResult) {
    const scorePct = Math.round(submissionResult.scorePercentage ?? 0);
    const masteryPct = Math.round(submissionResult.topicMasteryScore ?? 0);

    return (
      <>
        <DashboardPageHeading
          eyebrow="QUIZ RESULT"
          title={activeAssessment?.title || 'Quiz Summary'}
          description="Review your score and see which answers were correct or need review."
        />

        <section className="summary-grid" aria-label="Quiz score summary">
          <article className="summary-card">
            <span className="summary-icon mint" aria-hidden="true">✓</span>
            <div>
              <p>Score</p>
              <strong>{scorePct}%</strong>
            </div>
            <span className="summary-detail">
              {submissionResult.correctCount} of {submissionResult.totalItems} correct
            </span>
          </article>
          <article className="summary-card">
            <span className="summary-icon lavender" aria-hidden="true">↗</span>
            <div>
              <p>Topic mastery</p>
              <strong>{masteryPct}%</strong>
            </div>
            <span className="summary-detail">{submissionResult.topicStatus?.replace('_', ' ')}</span>
          </article>
        </section>

        <section className="content-card quiz-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">ANSWER BREAKDOWN</p>
              <h2>Question-by-question review</h2>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="primary-button" type="button" onClick={handleRetake}>
                Retake quiz
              </button>
              {onNavigate && (
                <button className="primary-button" type="button" onClick={() => onNavigate('Progress')}>
                  View progress →
                </button>
              )}
            </div>
          </div>

          <div className="topic-list">
            {submissionResult.breakdown.map((item, idx) => (
              <div key={item.questionId} style={{ padding: '1rem 0', borderBottom: '1px solid #eee' }}>
                <div className="topic-title-row">
                  <h3 className="question-title" style={{ margin: 0 }}>
                    {String(idx + 1).padStart(2, '0')}. {item.questionText}
                  </h3>
                  <span className={`mastery-status ${item.isCorrect ? 'mastered' : 'review'}`}>
                    {item.isCorrect ? 'Correct' : 'Wrong'}
                  </span>
                </div>

                <div className="answer-list" style={{ marginTop: '0.75rem' }}>
                  {OPTION_KEYS.map(({ key, field }) => {
                    const isRight = item.correctAnswer === key;
                    const isPickedWrong = !item.isCorrect && item.selectedAnswer === key;

                    return (
                      <div
                        key={key}
                        className={`answer-option${isRight ? ' answer-correct' : ''}`}
                        style={isPickedWrong ? { borderColor: '#e11d48', backgroundColor: '#fff1f2' } : undefined}
                      >
                        <span
                          className={`answer-radio${isRight || isPickedWrong ? ' answer-radio-selected' : ''}`}
                          aria-hidden="true"
                        />
                        <span className="answer-key">{key}</span>
                        <span className="answer-text">{item[field]}</span>
                        {isRight && <span className="correct-label">Correct answer</span>}
                        {isPickedWrong && (
                          <span className="correct-label" style={{ color: '#be123c' }}>
                            Your answer
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      </>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => Boolean(selectedAnswers[q.id])).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;

  return (
    <>
      <DashboardPageHeading
        eyebrow="PRACTICE A TOPIC"
        title="Quiz"
        description="Select one of the four choices for each question and submit to check your score."
      />

      <section className="content-card quiz-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ASSESSMENT</p>
            {assessments.length > 1 ? (
              <select
                value={assessmentId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setAssessmentId(nextId);
                  if (onSelectAssessment) onSelectAssessment(Number(nextId));
                }}
                aria-label="Choose assessment"
                style={{ fontSize: '1.1rem', fontWeight: 600, padding: '0.35rem 0.6rem', borderRadius: '8px' }}
              >
                {assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            ) : (
              <h2>{activeAssessment?.title || 'Practice Quiz'}</h2>
            )}
          </div>
          {questions.length > 0 && (
            <span className="question-count">
              {String(currentIndex + 1).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}
            </span>
          )}
        </div>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p className="page-description">Loading questions...</p>
        ) : questions.length === 0 ? (
          <p className="page-description">No questions have been added to this assessment yet.</p>
        ) : (
          <>
            <h3 className="question-title">{currentQuestion.questionText}</h3>

            <div className="answer-list" role="radiogroup" aria-label="Answer choices">
              {OPTION_KEYS.map(({ key, field }) => {
                const isSelected = selectedAnswers[currentQuestion.id] === key;
                return (
                  <button
                    type="button"
                    key={key}
                    onClick={() => handleChooseOption(currentQuestion.id, key)}
                    className={`answer-option${isSelected ? ' answer-correct' : ''}`}
                    style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
                    aria-pressed={isSelected}
                  >
                    <span
                      className={`answer-radio${isSelected ? ' answer-radio-selected' : ''}`}
                      aria-hidden="true"
                    />
                    <span className="answer-key">{key}</span>
                    <span className="answer-text">{currentQuestion[field]}</span>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '1.25rem',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="primary-button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  className="primary-button"
                  disabled={currentIndex >= questions.length - 1}
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                >
                  Next →
                </button>
              </div>

              <span className="quiet-action">
                {answeredCount} of {questions.length} answered
              </span>

              <button
                type="button"
                className="primary-button"
                disabled={!allAnswered || submitting}
                onClick={handleSubmitQuiz}
              >
                {submitting ? 'Submitting...' : 'Submit quiz →'}
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}