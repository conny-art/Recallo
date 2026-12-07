import { useState } from 'react';
import { API_URL } from '../api/config';
import { deleteAssessment } from '../api/assessments';
import { generateSubjectQuiz } from '../api/subjects';
import { useAuth } from '../AuthContext';
import DashboardPageHeading from './DashboardPageHeading';

export default function AssessmentsPage({
  subjects = [],
  assessments = [],
  topics = [],
  onStartQuiz,
  onNavigate,
  onDataChanged,
}) {
  const { user } = useAuth();
  const [generatingAssessmentId, setGeneratingAssessmentId] = useState(null);
  const [generatingSubjectId, setGeneratingSubjectId] = useState(null);
  const [deletingAssessmentId, setDeletingAssessmentId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const subjectsWithReadyQuiz = new Set(
    assessments
      .filter((a) => (a.questions ?? 0) > 0 && a.subjectId != null)
      .map((a) => String(a.subjectId)),
  );

  const subjectsWithoutQuiz = subjects.filter(
    (subject) => !subjectsWithReadyQuiz.has(String(subject.id)),
  );

  async function handleGenerateForAssessment(assessmentId) {
    if (!user?.id) {
      setError('Sign in before generating questions.');
      return;
    }
    setGeneratingAssessmentId(assessmentId);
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
      await onDataChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setGeneratingAssessmentId(null);
    }
  }

  async function handleGenerateForSubject(subject) {
    if (!user?.id) {
      setError('Sign in before generating a quiz.');
      return;
    }
    setGeneratingSubjectId(subject.id);
    setError('');
    setNotice('');
    try {
      const result = await generateSubjectQuiz(subject.id, user.id);
      await onDataChanged?.();
      setNotice(
        `Generated "${result.assessment?.title || subject.subjectName}" with ${result.questions?.length || 0} questions.`,
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setGeneratingSubjectId(null);
    }
  }

  async function handleDeleteAssessment(assessment) {
    if (!user?.id || deletingAssessmentId !== null) {
      if (!user?.id) setError('Sign in before deleting a quiz.');
      return;
    }
    if (generatingAssessmentId === assessment.id) return;
    const confirmed = window.confirm(
      `Delete "${assessment.title}"? Its questions and all past scores/results will also be deleted. This cannot be undone.`,
    );
    if (!confirmed) return;

    setDeletingAssessmentId(assessment.id);
    setError('');
    setNotice('');
    try {
      await deleteAssessment(assessment.id, user.id);
      await onDataChanged?.();
      setNotice(`Deleted "${assessment.title}" and its quiz history.`);
    } catch (deleteError) {
      setError(`Could not delete the quiz: ${deleteError.message}`);
    } finally {
      setDeletingAssessmentId(null);
    }
  }

  const readyAssessments = assessments.filter((a) => (a.questions ?? 0) > 0);

  return (
    <>
      <DashboardPageHeading
        eyebrow="AUTO-GENERATED QUIZZES"
        title="Assessments"
        description="Quizzes are automatically generated from your enrolled subjects and syllabi."
      />

      {error && <p className="subjects-message subjects-error" role="alert">{error}</p>}
      {notice && <p className="subjects-message subjects-success" role="status">{notice}</p>}

      <section className="content-card syllabus-overview">
        <div>
          <p className="eyebrow">QUIZ OVERVIEW</p>
          <p className="syllabus-status">
            {readyAssessments.length} {readyAssessments.length === 1 ? 'quiz' : 'quizzes'} ready to practice
          </p>
        </div>
        {onNavigate && (
          <div className="subject-actions">
            <button
              className="primary-button"
              type="button"
              onClick={() => onNavigate('Subjects')}
            >
              Manage subjects →
            </button>
          </div>
        )}
      </section>

      <section className="content-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">AVAILABLE TO PRACTICE</p>
            <h2>Generated quizzes</h2>
          </div>
          <span className="quiet-action">{assessments.length} assessments</span>
        </div>

        {subjects.length === 0 && assessments.length === 0 ? (
          <div style={{ padding: '1rem 0' }}>
            <p className="page-description">
              Add a subject and upload its syllabus first — Recallo will automatically generate your quiz.
            </p>
            {onNavigate && (
              <button className="primary-button" type="button" onClick={() => onNavigate('Subjects')}>
                Go to Subjects →
              </button>
            )}
          </div>
        ) : assessments.length === 0 ? (
          <p className="page-description" style={{ padding: '0.5rem 0' }}>
            No quizzes generated yet. Generate one from your subjects below or upload a syllabus.
          </p>
        ) : (
          <div className="assessment-list">
            {assessments.map((assessment) => {
              const isGeneratingThis = generatingAssessmentId === assessment.id;
              const isDeletingThis = deletingAssessmentId === assessment.id;
              const hasQuestions = (assessment.questions ?? 0) > 0;
              return (
                <article className="assessment-item" key={assessment.id ?? assessment.title}>
                  <span className="assessment-icon" aria-hidden="true">✎</span>
                  <div className="assessment-info">
                    <h3>{assessment.title}</h3>
                    <p>{assessment.subject} <span aria-hidden="true">·</span> {assessment.topic}</p>
                    <span className="assessment-meta">
                      {assessment.questions} {assessment.questions === 1 ? 'question' : 'questions'}{' '}
                      <span aria-hidden="true">·</span>{' '}
                      {assessment.score != null ? `Best score ${assessment.score}%` : 'Not attempted yet'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {!hasQuestions && (
                      <button
                        className="topic-edit-button"
                        type="button"
                        disabled={isGeneratingThis || isDeletingThis || deletingAssessmentId !== null}
                        onClick={() => handleGenerateForAssessment(assessment.id)}
                      >
                        {isGeneratingThis ? 'Generating…' : 'Generate questions'}
                      </button>
                    )}
                    <button
                      className="primary-button"
                      type="button"
                      disabled={!hasQuestions || isDeletingThis || deletingAssessmentId !== null}
                      onClick={() => onStartQuiz(assessment.id)}
                    >
                      Start Quiz →
                    </button>
                    <button
                      className="subject-delete-button"
                      type="button"
                      disabled={isDeletingThis || isGeneratingThis || deletingAssessmentId !== null}
                      onClick={() => handleDeleteAssessment(assessment)}
                    >
                      {isDeletingThis ? 'Deleting…' : 'Delete quiz'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {subjectsWithoutQuiz.length > 0 && (
        <section className="content-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">ENROLLED SUBJECTS</p>
              <h2>Subjects waiting for a quiz</h2>
            </div>
            <span className="quiet-action">{subjectsWithoutQuiz.length} subjects</span>
          </div>

          <div className="assessment-list">
            {subjectsWithoutQuiz.map((subject) => {
              const subjectTopicCount = topics.filter(
                (t) => String(t.subjectId) === String(subject.id),
              ).length;
              const canAutoGenerate = Boolean(subject.syllabusFile) || subjectTopicCount >= 2;
              const isGeneratingThis = generatingSubjectId === subject.id;

              return (
                <article className="assessment-item" key={subject.id}>
                  <span className="assessment-icon" aria-hidden="true">📖</span>
                  <div className="assessment-info">
                    <h3>{subject.subjectName}</h3>
                    <p>
                      {subject.syllabusName
                        ? `Syllabus: ${subject.syllabusName}`
                        : subjectTopicCount > 0
                          ? `${subjectTopicCount} ${subjectTopicCount === 1 ? 'topic' : 'topics'} added`
                          : 'No syllabus uploaded yet'}
                    </p>
                    <span className="assessment-meta">
                      {canAutoGenerate
                        ? 'Ready to auto-generate a multiple-choice quiz'
                        : 'Upload a syllabus on Subjects to automatically generate a quiz'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {canAutoGenerate ? (
                      <button
                        className="primary-button"
                        type="button"
                        disabled={isGeneratingThis}
                        onClick={() => handleGenerateForSubject(subject)}
                      >
                        {isGeneratingThis ? 'Generating…' : 'Generate quiz'}
                      </button>
                    ) : onNavigate ? (
                      <button
                        className="primary-button"
                        type="button"
                        onClick={() => onNavigate('Subjects')}
                      >
                        Upload syllabus →
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
