import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../AuthContext';
import {
  deleteMaterial,
  generateTopicMaterialQuiz,
  getMaterialHref,
  listMaterials,
  uploadMaterial,
} from '../api/materials';
import { listSubjects, listTopics } from '../api/subjects';
import DashboardPageHeading from './DashboardPageHeading';

const FILE_ACCEPT = '.pdf,.doc,.docx,.txt';
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED_FILE_TYPES = /\.(pdf|doc|docx|txt)$/i;

function sortMaterials(items) {
  return [...items].sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
}

function formatUploadDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString();
}

export default function MaterialsPage({
  initialTopicId = null,
  onStartQuiz,
  onDataChanged,
}) {
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const [subjectGroups, setSubjectGroups] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loadState, setLoadState] = useState({ studentId: null, loading: true, error: '' });
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isStartingTopicQuiz, setIsStartingTopicQuiz] = useState(false);
  const [deletingMaterialId, setDeletingMaterialId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!user?.id) return undefined;

    let active = true;
    async function loadMaterialsPage() {
      try {
        const [subjects, savedMaterials] = await Promise.all([
          listSubjects(user.id),
          listMaterials(user.id),
        ]);
        const topicGroups = await Promise.all(subjects.map(async (subject) => ({
          subject,
          topics: await listTopics(subject.id),
        })));

        if (!active) return;
        setSubjectGroups(topicGroups);
        setMaterials(sortMaterials(savedMaterials));
        setSelectedSubjectId((currentId) => {
          const initialGroup = initialTopicId === null
            ? null
            : topicGroups.find(({ topics: subjectTopics }) => (
              subjectTopics.some((topic) => String(topic.id) === String(initialTopicId))
            ));
          if (initialGroup) return String(initialGroup.subject.id);
          return topicGroups.some(({ subject }) => String(subject.id) === currentId) ? currentId : '';
        });
        setSelectedTopicId((currentId) => {
          const hasInitialTopic = topicGroups.some(({ topics: subjectTopics }) => (
            subjectTopics.some((topic) => String(topic.id) === String(initialTopicId))
          ));
          if (initialTopicId !== null && hasInitialTopic) {
            return String(initialTopicId);
          }
          return topicGroups.some(({ topics: subjectTopics }) => (
            subjectTopics.some((topic) => String(topic.id) === currentId)
          )) ? currentId : '';
        });
        setLoadState({ studentId: user.id, loading: false, error: '' });
      } catch (loadError) {
        if (active) setLoadState({ studentId: user.id, loading: false, error: loadError.message });
      }
    }

    loadMaterialsPage();
    return () => {
      active = false;
    };
  }, [user?.id, initialTopicId]);

  const isLoading = Boolean(user?.id)
    && (loadState.studentId !== user.id || loadState.loading);
  const loadError = loadState.studentId === user?.id ? loadState.error : '';
  const displayedError = error || loadError;
  const selectedSubjectGroup = subjectGroups.find(
    ({ subject }) => String(subject.id) === selectedSubjectId,
  ) ?? null;
  const selectedTopic = selectedSubjectGroup?.topics.find(
    (topic) => String(topic.id) === selectedTopicId,
  ) ?? null;
  const visibleMaterials = selectedTopic
    ? materials.filter((material) => String(material.topicId) === selectedTopicId)
    : [];

  function handleFileChange(event) {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    if (!ALLOWED_FILE_TYPES.test(file.name)) {
      setError('Choose a PDF, DOC, DOCX, or TXT file.');
      setSelectedFile(null);
      event.target.value = '';
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('Files must be 20 MB or smaller.');
      setSelectedFile(null);
      event.target.value = '';
      return;
    }
    setError('');
    setSelectedFile(file);
  }

  async function handleUpload(event) {
    event.preventDefault();
    if (!user?.id) {
      setError('Sign in before uploading a learning material.');
      return;
    }
    if (!selectedTopic) {
      setError('Choose a topic before uploading a learning material.');
      return;
    }
    if (!selectedFile) {
      setError('Choose a file to upload.');
      return;
    }

    setIsUploading(true);
    setError('');
    setNotice('');
    try {
      const saved = await uploadMaterial(user.id, selectedTopicId, selectedFile);
      setMaterials((current) => sortMaterials([saved, ...current]));
      setIsFormOpen(false);
      setNotice(`${saved.title} uploaded.`);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDeleteMaterial(material) {
    if (!user?.id || deletingMaterialId !== null) return;
    const confirmed = window.confirm(`Delete "${material.title}"? This cannot be undone.`);
    if (!confirmed) return;

    setDeletingMaterialId(material.id);
    setError('');
    setNotice('');
    try {
      await deleteMaterial(material.id, user.id);
      setMaterials((current) => current.filter((item) => item.id !== material.id));
      setNotice(`Deleted "${material.title}".`);
    } catch (deleteError) {
      setError(`Could not delete the material: ${deleteError.message}`);
    } finally {
      setDeletingMaterialId(null);
    }
  }

  async function handleStartTopicQuiz(topic) {
    if (!user?.id || isStartingTopicQuiz) return;

    setIsStartingTopicQuiz(true);
    setError('');
    setNotice('');
    try {
      const result = await generateTopicMaterialQuiz(topic.id, user.id);
      if (result?.assessment?.id === undefined || result.assessment.id === null) {
        throw new Error('The quiz could not be created for this topic.');
      }
      await onDataChanged?.();
      onStartQuiz?.(result.assessment.id);
    } catch (quizError) {
      setError(`Could not start a quiz for this topic: ${quizError.message}`);
    } finally {
      setIsStartingTopicQuiz(false);
    }
  }

  return (
    <>
      <DashboardPageHeading
        eyebrow="YOUR STUDY FILES"
        title="Learning materials"
        description="Upload study files and attach each one to the topic it supports."
      />

      {displayedError && <p className="subjects-message subjects-error" role="alert">{displayedError}</p>}
      {notice && <p className="subjects-message subjects-success" role="status">{notice}</p>}

      <section className="content-card materials-toolbar">
        <div>
          <p className="eyebrow">MATERIAL LIBRARY</p>
          <p className="syllabus-status">
            {materials.length} {materials.length === 1 ? 'file' : 'files'} saved
          </p>
        </div>
      </section>

      <section className="content-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ORGANIZED BY TOPIC</p>
            <h2>Subjects and topics</h2>
          </div>
        </div>
        {!user?.id ? (
          <p className="subjects-empty">Sign in to view your topics.</p>
        ) : isLoading ? (
          <p className="subjects-empty">Loading your topics…</p>
        ) : loadError ? (
          <p className="subjects-empty">Subjects and topics could not be loaded.</p>
        ) : subjectGroups.length === 0 ? (
          <p className="subjects-empty">Add a subject and topic first, then you can upload materials here.</p>
        ) : (
          <div className="materials-subject-list">
            {subjectGroups.map(({ subject, topics: subjectTopics }) => {
              const isSelected = String(subject.id) === selectedSubjectId;
              return (
                <div className="materials-subject-group" key={subject.id}>
                  <button
                    className={`materials-subject-choice${isSelected ? ' materials-subject-choice-active' : ''}`}
                    type="button"
                    aria-expanded={isSelected}
                    onClick={() => {
                      setSelectedSubjectId(isSelected ? '' : String(subject.id));
                      setSelectedTopicId('');
                      setIsFormOpen(false);
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                      setError('');
                      setNotice('');
                    }}
                  >
                    <span className="materials-subject-info">
                      <strong>{subject.subjectName}</strong>
                      <small>{subjectTopics.length} {subjectTopics.length === 1 ? 'topic' : 'topics'}</small>
                    </span>
                    <span className="materials-subject-toggle" aria-hidden="true">
                      {isSelected ? '−' : '+'}
                    </span>
                  </button>
                  {isSelected && (
                    subjectTopics.length === 0 ? (
                      <p className="subjects-empty materials-no-topics">This subject has no topics yet.</p>
                    ) : (
                      <div className="materials-nested-topic-list">
                        {subjectTopics.map((topic) => {
                          const materialCount = materials.filter(
                            (material) => String(material.topicId) === String(topic.id),
                          ).length;
                          const isTopicSelected = String(topic.id) === selectedTopicId;
                          return (
                            <div className="materials-topic-entry" key={topic.id}>
                              <button
                                className={`materials-topic-choice${isTopicSelected ? ' materials-topic-choice-active' : ''}`}
                                type="button"
                                aria-expanded={isTopicSelected}
                                onClick={() => {
                                  setSelectedTopicId(isTopicSelected ? '' : String(topic.id));
                                  setIsFormOpen(false);
                                  setSelectedFile(null);
                                  if (fileInputRef.current) fileInputRef.current.value = '';
                                  setError('');
                                  setNotice('');
                                }}
                              >
                                <strong>{topic.topicName}</strong>
                                <small>{materialCount} {materialCount === 1 ? 'file' : 'files'}</small>
                              </button>
                              {isTopicSelected && (
                                <div className="materials-inline-topic-content">
                                  <div className="materials-inline-topic-heading">
                                    <p className="eyebrow">FILES IN THIS TOPIC</p>
                                    <div className="materials-topic-actions">
                                      <button
                                        className="primary-button"
                                        type="button"
                                        onClick={() => handleStartTopicQuiz(topic)}
                                        disabled={isStartingTopicQuiz || visibleMaterials.length === 0}
                                      >
                                        {isStartingTopicQuiz ? 'Preparing quiz…' : 'Start topic quiz'}
                                      </button>
                                      <button
                                        className="primary-button"
                                        type="button"
                                        onClick={() => {
                                          setIsFormOpen((isOpen) => !isOpen);
                                          setSelectedFile(null);
                                          setError('');
                                          setNotice('');
                                          if (fileInputRef.current) fileInputRef.current.value = '';
                                        }}
                                        disabled={isUploading || deletingMaterialId !== null}
                                      >
                                        {isFormOpen ? 'Cancel' : '+ Add material'}
                                      </button>
                                    </div>
                                  </div>
                                  {isFormOpen && (
                                    <form className="subject-form materials-upload-form" onSubmit={handleUpload}>
                                      <p className="materials-upload-topic">
                                        Uploading to <strong>
                                          {selectedSubjectGroup.subject.subjectName} · {topic.topicName}
                                        </strong>
                                      </p>
                                      <label className="subject-form-field">
                                        <span>File <small>(PDF, DOC, DOCX, or TXT; up to 20 MB)</small></span>
                                        <input
                                          ref={fileInputRef}
                                          required
                                          type="file"
                                          accept={FILE_ACCEPT}
                                          onChange={handleFileChange}
                                        />
                                      </label>
                                      {selectedFile && (
                                        <p className="subject-file-selection">
                                          Selected: {selectedFile.name}
                                        </p>
                                      )}
                                      <button className="primary-button" type="submit" disabled={isUploading}>
                                        {isUploading ? 'Uploading…' : 'Upload file'}
                                      </button>
                                    </form>
                                  )}
                                  {visibleMaterials.length === 0 ? (
                                    <p className="subjects-empty">
                                      No materials in this topic yet. Add a file to get started.
                                    </p>
                                  ) : (
                                    <div className="material-list">
                                      {visibleMaterials.map((material) => (
                                        <article className="material-item" key={material.id}>
                                          <span className="material-file-icon" aria-hidden="true">▤</span>
                                          <div className="material-info">
                                            <h3>{material.title}</h3>
                                            <p>{formatUploadDate(material.uploadedAt)}</p>
                                          </div>
                                          <a
                                            className="material-open-link"
                                            href={getMaterialHref(material.id, user.id)}
                                            target="_blank"
                                            rel="noreferrer"
                                          >
                                            Open
                                          </a>
                                          <button
                                            className="material-delete-button"
                                            type="button"
                                            disabled={deletingMaterialId !== null}
                                            onClick={() => handleDeleteMaterial(material)}
                                          >
                                            {deletingMaterialId === material.id ? 'Deleting…' : 'Delete'}
                                          </button>
                                        </article>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )
                  )}
                </div>
              );
            })}
            {!selectedSubjectGroup && (
              <p className="subjects-empty">Select a subject to see its topics.</p>
            )}
          </div>
        )}
      </section>

    </>
  );
}
