import { useEffect, useState } from 'react';
import { API_URL } from '../api/config';
import { useAuth } from '../AuthContext';
import DashboardPageHeading from './DashboardPageHeading';

function createEmptyQuestion() {
  return {
    questionText: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctAnswer: 'A',
  };
}

export default function AssessmentsPage({
  assessments = [],
  topics = [],
  onStartQuiz,
  onNavigate,
  onDataChanged,
}) {
  const { user } = useAuth();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [topicId, setTopicId] = useState(topics[0]?.id ? String(topics[0].id) : '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState([createEmptyQuestion()]);
  const [isSaving, setIsSaving] = useState(false);
  const [generatingId, setGeneratingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!topicId && topics.length > 0) {
      setTopicId(String(topics[0].id));
    }
  }, [topicId, topics]);

  function openForm() {
    setTopicId(topics[0]?.id ? String(topics[0].id) : '');
    setTitle('');
    setDescription('');
    setQuestions([createEmptyQuestion()]);
    setError('');
    setNotice('');
    setIsFormOpen(true);
  }

  function updateQuestionField(index, field, value) {
    setQuestions((current) =>
      current.map((q, idx) => (idx === index ? { ...q, [field]: value } : q)),
    );
  }

  function addQuestionDraft() {
    setQuestions((current) => [...current, createEmptyQuestion()]);
  }

  function removeQuestionDraft(index) {
    setQuestions((current) => (current.length > 1 ? current.filter((_, idx) => idx !== index) : current));
  }

  async function handleGenerateFromSyllabus(assessmentId) {
    if (!user?.id) {
      setError('Sign in before generating questions.');
      return;
    }
    setGeneratingId(assessmentId);
    setError('');
    setNotice('');
    try {
      const res = await fetch(
        `${API_URL}/api/assessments/${assessmentId}/generate-from-syllabus?studentId=${user.id}&count=5`,
        { method: 'POST' },
      );
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Could not generate questions (HTTP ${res.status})`);
      }
      const generated = await res.json();
      setNotice(`Generated ${generated.length} questions from your syllabus.`);
      onDataChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setGeneratingId(null);
    }
  }

  async function handleCreateAssessment(event) {
    event.preventDefault();
    if (!user?.id) {
      setError('Sign in before creating an assessment.');
      return;
    }

    const numericTopicId = Number(topicId);
    if (!numericTopicId) {
      setError('Select a topic first.');
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Enter an assessment title.');
      return;
    }

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (
        !q.questionText.trim() ||
        !q.optionA.trim() ||
        !q.optionB.trim() ||
        !q.optionC.trim() ||
        !q.optionD.trim()
      ) {
        setError(`Complete the question text and all 4 options (A–D) for Question ${i + 1}.`);
        return;
      }
    }

    setIsSaving(true);
    setError('');
    setNotice('');

    try {
      const assessmentRes = await fetch(`${API_URL}/api/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicId: numericTopicId,
          title: trimmedTitle,
          description: description.trim() || null,
        }),
      });

      if (!assessmentRes.ok) {
        const errData = await assessmentRes.json().catch(() => ({}));
        throw new Error(errData.message || `Could not create assessment (HTTP ${assessmentRes.status})`);
      }

      const createdAssessment = await assessmentRes.json();

      for (const q of questions) {
        const questionRes = await fetch(`${API_URL}/api/questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assessmentId: createdAssessment.id,
            questionText: q.questionText.trim(),
            optionA: q.optionA.trim(),
            optionB: q.optionB.trim(),
            optionC: q.optionC.trim(),
            optionD: q.optionD.trim(),
            correctAnswer: q.correctAnswer,
          }),
        });

        if (!questionRes.ok) {
          const errData = await questionRes.json().catch(() => ({}));
          throw new Error(
            errData.message || `Assessment saved, but a question failed (HTTP ${questionRes.status})`,
          );
        }
      }

      setIsFormOpen(false);
      setTitle('');
      setDescription('');
      setQuestions([createEmptyQuestion()]);
      setNotice(`Created "${createdAssessment.title}" with ${questions.length} question(s).`);
      onDataChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <DashboardPageHeading
        eyebrow="PRACTICE & CHECK IN"
        title="Assessments"
        description="Create quizzes and practice assessments connected to your topics."
      />

      {error && <p className="subjects-message subjects-error" role="alert">{error}</p>}
      {notice && <p className="subjects-message subjects-success" role="status">{notice}</p>}

      <section className="content-card syllabus-overview">
        <div>
          <p className="eyebrow">QUIZ BUILDER</p>
          <p className="syllabus-status">
            {assessments.length} {assessments.length === 1 ? 'assessment' : 'assessments'} ready for practice
          </p>
        </div>
        <div className="subject-actions">
          <button
            className="primary-button"
            type="button"
            onClick={openForm}
            disabled={topics.length === 0}
          >
            + New assessment
          </button>
        </div>
      </section>

      {isFormOpen && (
        <form className="content-card subject-form" onSubmit={handleCreateAssessment}>
          <div className="section-heading">
            <div>
              <p className="eyebrow">NEW ASSESSMENT</p>
              <h2>Create assessment &amp; multiple-choice questions</h2>
            </div>
            <button
              className="quiet-action"
              type="button"
              onClick={() => setIsFormOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </button>
          </div>

          <label className="subject-form-field">
            <span>Topic</span>
            <select
              value={topicId}
              onChange={(event) => setTopicId(event.target.value)}
              required
            >
              {topics.map((topic) => (
                <option key={topic.id} value={String(topic.id)}>
                  {topic.subject} — {topic.title ?? topic.topicName}
                </option>
              ))}
            </select>
          </label>

          <label className="subject-form-field">
            <span>Assessment title</span>
            <input
              autoFocus
              required
              maxLength={255}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Sorting & Searching Check-In"
            />
          </label>

          <label className="subject-form-field">
            <span>Description <small>(optional)</small></span>
            <textarea
              maxLength={2000}
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Short note on what this quiz covers"
            />
          </label>

          <div className="section-divider" />

          {questions.map((q, index) => (
            <div
              key={`draft-q-${index}`}
              style={{
                padding: '1rem',
                border: '1px solid #e4e1dc',
                borderRadius: '10px',
                marginBottom: '1rem',
              }}
            >
              <div className="section-heading">
                <strong>Question {index + 1}</strong>
                {questions.length > 1 && (
                  <button
                    className="topic-edit-button topic-delete-button"
                    type="button"
                    onClick={() => removeQuestionDraft(index)}
                  >
                    Remove
                  </button>
                )}
              </div>

              <label className="subject-form-field">
                <span>Question prompt</span>
                <input
                  required
                  maxLength={2000}
                  value={q.questionText}
                  onChange={(event) => updateQuestionField(index, 'questionText', event.target.value)}
                  placeholder="Enter the question"
                />
              </label>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '0.75rem',
                }}
              >
                <label className="subject-form-field">
                  <span>Option A</span>
                  <input
                    required
                    value={q.optionA}
                    onChange={(event) => updateQuestionField(index, 'optionA', event.target.value)}
                    placeholder="Choice A"
                  />
                </label>
                <label className="subject-form-field">
                  <span>Option B</span>
                  <input
                    required
                    value={q.optionB}
                    onChange={(event) => updateQuestionField(index, 'optionB', event.target.value)}
                    placeholder="Choice B"
                  />
                </label>
                <label className="subject-form-field">
                  <span>Option C</span>
                  <input
                    required
                    value={q.optionC}
                    onChange={(event) => updateQuestionField(index, 'optionC', event.target.value)}
                    placeholder="Choice C"
                  />
                </label>
                <label className="subject-form-field">
                  <span>Option D</span>
                  <input
                    required
                    value={q.optionD}
                    onChange={(event) => updateQuestionField(index, 'optionD', event.target.value)}
                    placeholder="Choice D"
                  />
                </label>
              </div>

              <label className="subject-form-field" style={{ maxWidth: '200px' }}>
                <span>Correct answer</span>
                <select
                  value={q.correctAnswer}
                  onChange={(event) => updateQuestionField(index, 'correctAnswer', event.target.value)}
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </label>
            </div>
          ))}

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button className="topic-edit-button" type="button" onClick={addQuestionDraft}>
              + Add another question
            </button>
            <button className="primary-button" type="submit" disabled={isSaving}>
              {isSaving ? 'Saving…' : 'Save assessment'}
            </button>
          </div>
        </form>
      )}

      <section className="content-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">AVAILABLE TO PRACTICE</p>
            <h2>Topic assessments</h2>
          </div>
          <span className="quiet-action">{assessments.length} assessments</span>
        </div>

        {assessments.length === 0 ? (
          <div style={{ padding: '1rem 0' }}>
            <p className="page-description">
              {topics.length === 0
                ? 'Add a subject and at least one topic first before creating an assessment.'
                : 'No assessments created yet. Click "+ New assessment" above to build your first quiz.'}
            </p>
            {topics.length === 0 && onNavigate && (
              <button className="primary-button" type="button" onClick={() => onNavigate('Subjects')}>
                Go to Subjects →
              </button>
            )}
          </div>
        ) : (
          <div className="assessment-list">
            {assessments.map((assessment) => {
              const isGeneratingThis = generatingId === assessment.id;
              return (
                <article className="assessment-item" key={assessment.id ?? assessment.title}>
                  <span className="assessment-icon" aria-hidden="true">✎</span>
                  <div className="assessment-info">
                    <h3>{assessment.title}</h3>
                    <p>{assessment.subject} <span aria-hidden="true">·</span> {assessment.topic}</p>
                    <span className="assessment-meta">
                      {assessment.questions} questions <span aria-hidden="true">·</span>{' '}
                      {assessment.score != null ? `Best score ${assessment.score}%` : 'Not attempted yet'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      className="topic-edit-button"
                      type="button"
                      disabled={isSaving || isGeneratingThis}
                      onClick={() => handleGenerateFromSyllabus(assessment.id)}
                    >
                      {isGeneratingThis ? 'Generating…' : 'Generate from syllabus'}
                    </button>
                    <button
                      className="primary-button"
                      type="button"
                      onClick={() => onStartQuiz(assessment.id)}
                    >
                      Start →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}