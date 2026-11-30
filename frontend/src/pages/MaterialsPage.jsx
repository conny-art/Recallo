import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../AuthContext';
import { getMaterialHref, listMaterials, uploadMaterial } from '../api/materials';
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

export default function MaterialsPage({ initialTopicId = null }) {
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const [topics, setTopics] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loadState, setLoadState] = useState({ studentId: null, loading: true, error: '' });
  const [uploadTopicId, setUploadTopicId] = useState('');
  const [filterTopicId, setFilterTopicId] = useState('all');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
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
        const options = topicGroups.flatMap(({ subject, topics: subjectTopics }) => (
          subjectTopics.map((topic) => ({
            ...topic,
            subjectName: subject.subjectName,
          }))
        ));

        if (!active) return;
        setTopics(options);
        setMaterials(sortMaterials(savedMaterials));
        setUploadTopicId((currentId) => {
          if (initialTopicId !== null && options.some((topic) => String(topic.id) === String(initialTopicId))) {
            return String(initialTopicId);
          }
          if (options.some((topic) => String(topic.id) === currentId)) return currentId;
          return String(options[0]?.id ?? '');
        });
        setFilterTopicId((currentId) => (
          initialTopicId !== null && options.some((topic) => String(topic.id) === String(initialTopicId))
            ? String(initialTopicId)
            : currentId
        ));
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
  const visibleMaterials = filterTopicId === 'all'
    ? materials
    : materials.filter((material) => String(material.topicId) === filterTopicId);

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
    if (!uploadTopicId) {
      setError('Add a topic before uploading a learning material.');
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
      const saved = await uploadMaterial(user.id, uploadTopicId, selectedFile);
      setMaterials((current) => sortMaterials([saved, ...current]));
      setFilterTopicId(uploadTopicId);
      setNotice(`${saved.title} uploaded.`);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setIsUploading(false);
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
        <button
          className="primary-button"
          type="button"
          onClick={() => {
            setIsFormOpen((isOpen) => !isOpen);
            setError('');
          }}
          disabled={topics.length === 0 || isLoading}
        >
          {isFormOpen ? 'Cancel' : '+ Add material'}
        </button>
      </section>

      {isFormOpen && (
        <form className="content-card subject-form" onSubmit={handleUpload}>
          <div className="section-heading">
            <div>
              <p className="eyebrow">NEW STUDY FILE</p>
              <h2>Upload a material</h2>
            </div>
          </div>
          <label className="subject-form-field">
            <span>Attach to topic</span>
            <select
              required
              value={uploadTopicId}
              onChange={(event) => setUploadTopicId(event.target.value)}
            >
              {topics.map((topic) => (
                <option key={topic.id} value={String(topic.id)}>
                  {topic.subjectName} — {topic.topicName}
                </option>
              ))}
            </select>
          </label>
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
          {selectedFile && <p className="subject-file-selection">Selected: {selectedFile.name}</p>}
          <button className="primary-button" type="submit" disabled={isUploading || !uploadTopicId}>
            {isUploading ? 'Uploading…' : 'Upload file'}
          </button>
        </form>
      )}

      <section className="content-card">
        <div className="section-heading materials-list-heading">
          <div>
            <p className="eyebrow">ORGANIZED BY TOPIC</p>
            <h2>Saved materials</h2>
          </div>
          <label className="materials-filter">
            <span className="visually-hidden">Filter materials by topic</span>
            <select
              value={filterTopicId}
              onChange={(event) => setFilterTopicId(event.target.value)}
              disabled={topics.length === 0}
            >
              <option value="all">All topics</option>
              {topics.map((topic) => (
                <option key={topic.id} value={String(topic.id)}>
                  {topic.subjectName} — {topic.topicName}
                </option>
              ))}
            </select>
          </label>
        </div>

        {!user?.id ? (
          <p className="subjects-empty">Sign in to view and manage your learning materials.</p>
        ) : isLoading ? (
          <p className="subjects-empty">Loading your learning materials…</p>
        ) : loadError ? (
          <p className="subjects-empty">Materials could not be loaded.</p>
        ) : topics.length === 0 ? (
          <p className="subjects-empty">Add a subject and topic first, then you can upload materials here.</p>
        ) : visibleMaterials.length === 0 ? (
          <p className="subjects-empty">No materials for this selection yet. Add a file to get started.</p>
        ) : (
          <div className="material-list">
            {visibleMaterials.map((material) => {
              const topic = topics.find((item) => String(item.id) === String(material.topicId));
              return (
                <article className="material-item" key={material.id}>
                  <span className="material-file-icon" aria-hidden="true">▤</span>
                  <div className="material-info">
                    <h3>{material.title}</h3>
                    <p>{topic
                      ? `${topic.subjectName} · ${topic.topicName}`
                      : 'Topic unavailable'}</p>
                  </div>
                  <span className="material-location">{formatUploadDate(material.uploadedAt)}</span>
                  <a
                    className="material-open-link"
                    href={getMaterialHref(material.id, user.id)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open
                  </a>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
