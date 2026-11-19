import { useRef } from 'react';
import DashboardPageHeading from './DashboardPageHeading';

export default function SubjectsPage({ subjects, selectedSubject, selectedCode, onSelectSubject, uploadedName, onUpload, onStartQuiz }) {
  const fileInputRef = useRef(null);

  return (
    <>
      <DashboardPageHeading
        eyebrow="YOUR LEARNING LIBRARY"
        title="Subjects & syllabus"
        description="Keep each subject and its syllabus topics together."
      />
      <section className="content-card syllabus-overview">
        <div>
          <p className="eyebrow">SUBJECT OVERVIEW</p>
          <p className="syllabus-status">{uploadedName ? `Uploaded: ${uploadedName}` : 'Select a subject or upload your syllabus.'}</p>
        </div>
        <button className="primary-button" type="button" onClick={() => fileInputRef.current?.click()}>
          📤 Upload Your File
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.txt"
          onChange={(event) => onUpload(event.target.files?.[0])}
          hidden
        />
      </section>

      <div className="subject-layout">
        <section className="subject-picker">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR SUBJECTS</p>
              <h2>Enrolled subjects</h2>
            </div>
            <span className="quiet-action">＋ Add subject</span>
          </div>
          <div className="subject-list">
            {subjects.map((subject) => (
              <button
                className={`subject-choice${subject.code === selectedCode ? ' subject-choice-active' : ''}`}
                key={subject.code}
                type="button"
                onClick={() => onSelectSubject(subject.code)}
                aria-pressed={subject.code === selectedCode}
              >
                <span className="subject-code">{subject.code}</span>
                <strong>{subject.name}</strong>
                <span className="subject-topic-count">{subject.topics.length} Topics</span>
              </button>
            ))}
          </div>
        </section>

        <section className="content-card subject-detail">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{selectedSubject.code}</p>
              <h2>{selectedSubject.name}</h2>
              <p className="page-description">{selectedSubject.description}</p>
            </div>
            <button className="primary-button" type="button" onClick={onStartQuiz}>Start Quiz →</button>
          </div>
          <div className="section-divider" />
          <div className="syllabus-detail">
            <span className="file-icon" aria-hidden="true">📄</span>
            <div>
              <strong>Syllabus file</strong>
              <p>{uploadedName || 'No syllabus uploaded yet.'}</p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
