import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../AuthContext';
import {
  analyzeSyllabus,
  analyzeStoredSyllabus,
  createSubject,
  deleteSubject,
  getSyllabusDownloadHref,
  getSyllabusHref,
  listSubjects,
  listTopics,
  saveSyllabusTopics,
  uploadSyllabus,
} from '../api/subjects';
import DashboardPageHeading from './DashboardPageHeading';

const FILE_ACCEPT = '.pdf,.doc,.docx,.txt';
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED_FILE_TYPES = /\.(pdf|doc|docx|txt)$/i;

function suggestSubjectName(fileName) {
  return fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function validateFile(file) {
  if (!ALLOWED_FILE_TYPES.test(file.name)) {
    return 'Choose a PDF, DOC, DOCX, or TXT syllabus.';
  }
  if (file.size > MAX_FILE_SIZE) {
    return 'Syllabus files must be 20 MB or smaller.';
  }
  return '';
}

export default function SubjectsPage({ onStartQuiz }) {
  const { user } = useAuth();
  const newFileInputRef = useRef(null);
  const selectedFileInputRef = useRef(null);
  const [subjects, setSubjects] = useState([]);
  const [topicResult, setTopicResult] = useState({ subjectId: null, items: [], error: '' });
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [subjectLoad, setSubjectLoad] = useState({ studentId: null, loading: true, error: '' });
  const [subjectError, setSubjectError] = useState('');
  const [notice, setNotice] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [subjectName, setSubjectName] = useState('');
  const [description, setDescription] = useState('');
  const [newSyllabus, setNewSyllabus] = useState(null);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzingSyllabus, setIsAnalyzingSyllabus] = useState(false);
  const [isDeletingSubject, setIsDeletingSubject] = useState(false);

  useEffect(() => {
    if (!user?.id) return undefined;
    let active = true;
    listSubjects(user.id)
      .then((items) => {
        if (!active) return;
        setSubjects(items);
        setSelectedSubjectId((currentId) => (
          items.some((subject) => subject.id === currentId) ? currentId : items[0]?.id ?? null
        ));
        setSubjectLoad({ studentId: user.id, loading: false, error: '' });
      })
      .catch((error) => {
        if (active) setSubjectLoad({ studentId: user.id, loading: false, error: error.message });
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!selectedSubjectId) return undefined;
    let active = true;
    listTopics(selectedSubjectId)
      .then((items) => {
        if (active) setTopicResult({ subjectId: selectedSubjectId, items, error: '' });
      })
      .catch((error) => {
        if (active) {
          setTopicResult({ subjectId: selectedSubjectId, items: [], error: error.message });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedSubjectId]);

  const selectedSubject = subjects.find((subject) => subject.id === selectedSubjectId);
  const topics = topicResult.subjectId === selectedSubjectId ? topicResult.items : [];
  const topicError = topicResult.subjectId === selectedSubjectId ? topicResult.error : '';
  const loadingTopics = Boolean(selectedSubjectId) && topicResult.subjectId !== selectedSubjectId;
  const loadingSubjects = Boolean(user?.id)
    && (subjectLoad.studentId !== user.id || subjectLoad.loading);
  const loadError = !user?.id
    ? 'Sign in to view and manage your subjects.'
    : subjectLoad.studentId === user.id ? subjectLoad.error : '';
  const displayedSubjectError = subjectError || loadError;

  function openCreateForm(file = null) {
    setNewSyllabus(file);
    setSubjectName(file ? suggestSubjectName(file.name) : '');
    setDescription('');
    setFormError('');
    setSubjectError('');
    setNotice('');
    setIsFormOpen(true);
  }

  async function requestSyllabusAnalysis(subjectId, requestAnalysis) {
    setIsAnalyzingSyllabus(true);
    setSubjectError('');
    setNotice('');
    try {
      const analysis = await requestAnalysis();
      if (!analysis.textExtracted) {
        setSubjectError(
          'No readable text was found, so no topics were added. This may be a scanned PDF; try a text-based syllabus.',
        );
        return;
      }

      const suggestedTopics = analysis.suggestedTopics ?? [];
      if (suggestedTopics.length === 0) {
        setNotice('Syllabus text was read, but no topics were identified automatically. You can add topics from the Topics page.');
        return;
      }

      let addedTopics;
      try {
        addedTopics = await saveSyllabusTopics(subjectId, user.id, suggestedTopics);
      } catch (error) {
        setSubjectError(`Syllabus text was read, but its topics could not be saved: ${error.message}`);
        return;
      }

      setTopicResult((current) => ({
        subjectId,
        items: [
          ...(current.subjectId === subjectId ? current.items : []),
          ...addedTopics,
        ].sort((a, b) => a.topicOrder - b.topicOrder),
        error: '',
      }));
      setNotice(addedTopics.length > 0
        ? `Automatically added ${addedTopics.length} topics from the syllabus. You can edit them from the Topics page.`
        : 'The syllabus topics were already in this subject. You can edit them from the Topics page.');
    } catch (error) {
      setSubjectError(`Could not read the syllabus text: ${error.message}`);
    } finally {
      setIsAnalyzingSyllabus(false);
    }
  }

  function analyzeUploadedSyllabus(subjectId, file) {
    return requestSyllabusAnalysis(
      subjectId,
      () => analyzeSyllabus(subjectId, user.id, file),
    );
  }

  function analyzeStoredSubjectSyllabus() {
    if (!selectedSubject || !user?.id) return;
    return requestSyllabusAnalysis(
      selectedSubject.id,
      () => analyzeStoredSyllabus(selectedSubject.id, user.id),
    );
  }

  function handleNewFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const validationMessage = validateFile(file);
    if (validationMessage) {
      setSubjectError(validationMessage);
      return;
    }
    openCreateForm(file);
  }

  async function handleCreateSubject(event) {
    event.preventDefault();
    if (!user?.id) {
      setFormError('Sign in before adding a subject.');
      return;
    }

    setIsSaving(true);
    setFormError('');
    setSubjectError('');
    setNotice('');
    try {
      const created = await createSubject({
        studentId: user.id,
        subjectName: subjectName.trim(),
        description: description.trim() || null,
      });
      setSubjects((current) => [created, ...current]);
      setSelectedSubjectId(created.id);
      setIsFormOpen(false);
      setNewSyllabus(null);

      if (newSyllabus) {
        await analyzeUploadedSyllabus(created.id, newSyllabus);
        try {
          const updated = await uploadSyllabus(created.id, user.id, newSyllabus);
          setSubjects((current) => current.map((subject) => (
            subject.id === updated.id ? updated : subject
          )));
          setNotice((current) => current
            ? `Subject added and ${updated.syllabusName} uploaded. ${current}`
            : `Subject added and ${updated.syllabusName} uploaded.`);
        } catch (error) {
          setSubjectError(`Subject added, but the syllabus upload failed: ${error.message}`);
        }
      } else {
        setNotice('Subject added.');
      }
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSelectedFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !selectedSubject || !user?.id) return;

    const validationMessage = validateFile(file);
    if (validationMessage) {
      setSubjectError(validationMessage);
      return;
    }

    setIsUploading(true);
    setSubjectError('');
    setNotice('');
    await analyzeUploadedSyllabus(selectedSubject.id, file);
    try {
      const updated = await uploadSyllabus(selectedSubject.id, user.id, file);
      setSubjects((current) => current.map((subject) => (
        subject.id === updated.id ? updated : subject
      )));
      setNotice((current) => current
        ? `${updated.syllabusName} uploaded. ${current}`
        : `${updated.syllabusName} uploaded.`);
    } catch (error) {
      setSubjectError(error.message);
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDeleteSelectedSubject() {
    if (!selectedSubject || !user?.id || isDeletingSubject) return;
    const confirmed = window.confirm(
      `Delete "${selectedSubject.subjectName}"? Its topics, materials, assessments, quiz results, progress, and syllabus will also be deleted. This cannot be undone.`,
    );
    if (!confirmed) return;

    setIsDeletingSubject(true);
    setSubjectError('');
    setNotice('');
    try {
      await deleteSubject(selectedSubject.id, user.id);
      const remainingSubjects = subjects.filter((subject) => subject.id !== selectedSubject.id);
      setSubjects(remainingSubjects);
      setSelectedSubjectId(remainingSubjects[0]?.id ?? null);
      setTopicResult({ subjectId: null, items: [], error: '' });
      setNotice(`Deleted "${selectedSubject.subjectName}".`);
    } catch (error) {
      setSubjectError(`Could not delete the subject: ${error.message}`);
    } finally {
      setIsDeletingSubject(false);
    }
  }

  return (
    <>
      <DashboardPageHeading
        eyebrow="YOUR LEARNING LIBRARY"
        title="Subjects & syllabus"
        description="Manage your enrolled subjects and open each syllabus from your library."
      />

      {displayedSubjectError && (
        <p className="subjects-message subjects-error" role="alert">{displayedSubjectError}</p>
      )}
      {notice && <p className="subjects-message subjects-success" role="status">{notice}</p>}

      <section className="content-card syllabus-overview">
        <div>
          <p className="eyebrow">SUBJECT OVERVIEW</p>
          <p className="syllabus-status">
            {selectedSubject
              ? `${subjects.length} enrolled ${subjects.length === 1 ? 'subject' : 'subjects'}`
              : 'Add a subject or upload a syllabus to get started.'}
          </p>
        </div>
        <div className="subject-actions">
          <button className="primary-button" type="button" onClick={() => openCreateForm()}>
            + Add subject
          </button>
          <button className="primary-button" type="button" onClick={() => newFileInputRef.current?.click()}>
            Upload syllabus
          </button>
          <input
            ref={newFileInputRef}
            type="file"
            accept={FILE_ACCEPT}
            onChange={handleNewFileChange}
            hidden
          />
        </div>
      </section>

      {isFormOpen && (
        <form className="content-card subject-form" onSubmit={handleCreateSubject}>
          <div className="section-heading">
            <div>
              <p className="eyebrow">{newSyllabus ? 'NEW SYLLABUS' : 'NEW ENROLLMENT'}</p>
              <h2>{newSyllabus ? 'Confirm subject details' : 'Add an enrolled subject'}</h2>
            </div>
            <button className="quiet-action" type="button" onClick={() => setIsFormOpen(false)}>
              Cancel
            </button>
          </div>
          {newSyllabus && (
            <p className="subject-file-selection">
              File selected: <strong>{newSyllabus.name}</strong>. Confirm or edit the suggested subject name.
            </p>
          )}
          <label className="subject-form-field">
            <span>Subject name</span>
            <input
              autoFocus
              required
              maxLength={255}
              value={subjectName}
              onChange={(event) => setSubjectName(event.target.value)}
              placeholder="e.g. Introduction to Biology"
            />
          </label>
          <label className="subject-form-field">
            <span>Description <small>(optional)</small></span>
            <textarea
              maxLength={2000}
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a short description"
            />
          </label>
          {formError && <p className="subjects-message subjects-error" role="alert">{formError}</p>}
          <button className="primary-button" type="submit" disabled={isSaving}>
            {isSaving ? 'Saving…' : newSyllabus ? 'Add subject & upload syllabus' : 'Save subject'}
          </button>
        </form>
      )}

      <div className="subject-layout">
        <section className="subject-picker">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR SUBJECTS</p>
              <h2>Enrolled subjects</h2>
            </div>
          </div>
          {loadingSubjects ? (
            <p className="subjects-empty">Loading your subjects…</p>
          ) : subjects.length === 0 ? (
            <p className="subjects-empty">No subjects yet. Add one or upload a syllabus to create one.</p>
          ) : (
            <div className="subject-list">
              {subjects.map((subject) => (
                <button
                  className={`subject-choice${subject.id === selectedSubjectId ? ' subject-choice-active' : ''}`}
                  key={subject.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(subject.id)}
                  aria-pressed={subject.id === selectedSubjectId}
                >
                  <span className="subject-code">SUBJECT {subject.id}</span>
                  <strong>{subject.subjectName}</strong>
                  <span className="subject-topic-count">
                    {subject.syllabusName ? 'Syllabus uploaded' : 'No syllabus uploaded'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="content-card subject-detail">
          {!selectedSubject ? (
            <div className="subjects-empty">
              <h2>Your subject details will appear here</h2>
              <p>Select a subject from your enrolled list, or add your first subject.</p>
            </div>
          ) : (
            <>
              <div className="section-heading">
                <div>
                  <p className="eyebrow">SUBJECT {selectedSubject.id}</p>
                  <h2>{selectedSubject.subjectName}</h2>
                  <p className="page-description">
                    {selectedSubject.description || 'No description added.'}
                  </p>
                </div>
                <div className="subject-detail-actions">
                  <button className="primary-button" type="button" onClick={onStartQuiz}>
                    Start Quiz →
                  </button>
                  <button
                    className="subject-delete-button"
                    type="button"
                    onClick={handleDeleteSelectedSubject}
                    disabled={isDeletingSubject}
                  >
                    {isDeletingSubject ? 'Deleting…' : 'Delete subject'}
                  </button>
                </div>
              </div>
              <div className="section-divider" />
              <div className="syllabus-detail">
                <span className="file-icon" aria-hidden="true">📄</span>
                <div className="syllabus-file-info">
                  <strong>
                    {selectedSubject.syllabusFile ? 'Syllabus uploaded' : 'Syllabus file'}
                  </strong>
                  {selectedSubject.syllabusFile ? (
                    <>
                      <a
                        href={getSyllabusHref(selectedSubject.id, user.id)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open {selectedSubject.syllabusName || 'syllabus'}
                      </a>
                      <a
                        className="syllabus-download-link"
                        href={getSyllabusDownloadHref(selectedSubject.id, user.id)}
                      >
                        Download original file
                      </a>
                    </>
                  ) : (
                    <p>No syllabus uploaded yet.</p>
                  )}
                </div>
                {selectedSubject.syllabusFile ? (
                  <>
                    <button
                      className="primary-button"
                      type="button"
                      onClick={analyzeStoredSubjectSyllabus}
                      disabled={isAnalyzingSyllabus || isUploading}
                    >
                      {isAnalyzingSyllabus ? 'Reading & adding topics…' : 'Read & add topics'}
                    </button>
                    <button
                      className="quiet-action"
                      type="button"
                      onClick={() => selectedFileInputRef.current?.click()}
                      disabled={isUploading || isAnalyzingSyllabus}
                    >
                      {isUploading ? 'Replacing…' : 'Replace syllabus'}
                    </button>
                    <input
                      ref={selectedFileInputRef}
                      type="file"
                      accept={FILE_ACCEPT}
                      onChange={handleSelectedFileChange}
                      hidden
                    />
                  </>
                ) : (
                  <>
                    <button
                      className="primary-button"
                      type="button"
                      onClick={() => selectedFileInputRef.current?.click()}
                      disabled={isUploading || isAnalyzingSyllabus}
                    >
                      {isAnalyzingSyllabus ? 'Reading syllabus…' : isUploading ? 'Uploading…' : 'Upload syllabus'}
                    </button>
                    <input
                      ref={selectedFileInputRef}
                      type="file"
                      accept={FILE_ACCEPT}
                      onChange={handleSelectedFileChange}
                      hidden
                    />
                  </>
                )}
              </div>
              <div className="section-divider" />
              <div className="section-heading">
                <div>
                  <p className="eyebrow">SUBJECT OUTLINE</p>
                  <h2>Topics</h2>
                </div>
              </div>
              {topicError && <p className="subjects-message subjects-error" role="alert">{topicError}</p>}
              {loadingTopics ? (
                <p className="subjects-empty">Loading topics…</p>
              ) : topics.length === 0 ? (
                <p className="subjects-empty">No topics have been added to this subject yet.</p>
              ) : (
                <div className="topic-list">
                  {topics.map((topic) => (
                    <article className="topic-item" key={topic.id}>
                      <span className="topic-order">{topic.topicOrder}</span>
                      <div className="topic-details">
                        <h3>{topic.topicName}</h3>
                        {topic.description && <p>{topic.description}</p>}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
