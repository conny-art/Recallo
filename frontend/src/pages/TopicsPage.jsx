import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import { createTopic, deleteTopic, listSubjects, listTopics, updateTopic } from '../api/subjects';
import DashboardPageHeading from './DashboardPageHeading';

const EMPTY_FORM = { topicName: '', description: '', topicOrder: '' };

function sortTopics(items) {
  return [...items].sort((a, b) => a.topicOrder - b.topicOrder);
}

export default function TopicsPage({ onOpenMaterials, onDataChanged }) {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [topics, setTopics] = useState([]);
  const [subjectsLoadedFor, setSubjectsLoadedFor] = useState(null);
  const [topicsLoadedFor, setTopicsLoadedFor] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!user?.id) return undefined;

    let active = true;
    listSubjects(user.id)
      .then((items) => {
        if (!active) return;
        setSubjects(items);
        setError('');
        setSelectedSubjectId((currentId) => (
          items.some((subject) => String(subject.id) === currentId)
            ? currentId
            : String(items[0]?.id ?? '')
        ));
      })
      .catch((loadError) => {
        if (active) {
          setSubjects([]);
          setSelectedSubjectId('');
          setError(loadError.message);
        }
      })
      .finally(() => {
        if (active) setSubjectsLoadedFor(user.id);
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
        if (!active) return;
        setTopics(sortTopics(items));
        setError('');
      })
      .catch((loadError) => {
        if (active) {
          setTopics([]);
          setError(loadError.message);
        }
      })
      .finally(() => {
        if (active) setTopicsLoadedFor(selectedSubjectId);
      });

    return () => {
      active = false;
    };
  }, [selectedSubjectId]);

  const selectedSubject = subjects.find(
    (subject) => String(subject.id) === selectedSubjectId,
  );
  const isLoadingSubjects = Boolean(user?.id) && subjectsLoadedFor !== user.id;
  const isLoadingTopics = Boolean(selectedSubjectId) && topicsLoadedFor !== selectedSubjectId;

  function openCreateForm() {
    setEditingTopicId(null);
    setForm({ ...EMPTY_FORM, topicOrder: String(topics.length + 1) });
    setError('');
    setNotice('');
    setIsFormOpen(true);
  }

  function openEditForm(topic) {
    setEditingTopicId(topic.id);
    setForm({
      topicName: topic.topicName,
      description: topic.description || '',
      topicOrder: String(topic.topicOrder),
    });
    setError('');
    setNotice('');
    setIsFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selectedSubjectId) return;

    const topicOrder = Number(form.topicOrder);
    if (!Number.isInteger(topicOrder) || topicOrder < 1) {
      setError('Lesson order must be a whole number greater than zero.');
      return;
    }

    const topic = {
      subjectId: Number(selectedSubjectId),
      topicName: form.topicName.trim(),
      description: form.description.trim() || null,
      topicOrder,
    };
    if (!topic.topicName) {
      setError('Enter a topic name.');
      return;
    }

    setIsSaving(true);
    setError('');
    setNotice('');
    try {
      if (editingTopicId === null) {
        const created = await createTopic(topic);
        setTopics((current) => sortTopics([...current, created]));
        setNotice('Topic added.');
      } else {
        const updated = await updateTopic(editingTopicId, topic);
        setTopics((current) => sortTopics(
          current.map((item) => (item.id === updated.id ? updated : item)),
        ));
        setNotice('Topic updated.');
      }
      onDataChanged?.();
      setIsFormOpen(false);
      setForm(EMPTY_FORM);
      setEditingTopicId(null);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(topic) {
    if (!window.confirm(`Delete "${topic.topicName}"? This cannot be undone.`)) return;

    setError('');
    setNotice('');
    try {
      await deleteTopic(topic.id);
      setTopics((current) => current.filter((item) => item.id !== topic.id));
      onDataChanged?.();
      setNotice('Topic deleted.');
      if (editingTopicId === topic.id) {
        setIsFormOpen(false);
        setEditingTopicId(null);
      }
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  return (
    <>
      <DashboardPageHeading
        eyebrow="SYLLABUS ORGANIZATION"
        title="Topics"
        description="Organize the topics in each subject and keep them in lesson order."
      />

      {error && <p className="subjects-message subjects-error" role="alert">{error}</p>}
      {notice && <p className="subjects-message subjects-success" role="status">{notice}</p>}

      <section className="content-card topics-toolbar">
        <label className="subject-form-field" htmlFor="topics-subject">
          <span>Subject</span>
          <select
            id="topics-subject"
            value={selectedSubjectId}
            onChange={(event) => {
              setSelectedSubjectId(event.target.value);
              setIsFormOpen(false);
              setError('');
              setNotice('');
            }}
            disabled={isLoadingSubjects || subjects.length === 0}
          >
            {subjects.length === 0 && <option value="">No subjects available</option>}
            {subjects.map((subject) => (
              <option key={subject.id} value={String(subject.id)}>
                {subject.subjectName}
              </option>
            ))}
          </select>
        </label>
        <button
          className="primary-button"
          type="button"
          onClick={openCreateForm}
          disabled={!selectedSubjectId || isLoadingTopics}
        >
          + Add topic
        </button>
      </section>

      {isFormOpen && (
        <form className="content-card subject-form" onSubmit={handleSubmit}>
          <div className="section-heading">
            <div>
              <p className="eyebrow">{editingTopicId === null ? 'NEW TOPIC' : 'EDIT TOPIC'}</p>
              <h2>{editingTopicId === null ? 'Add a topic' : 'Update topic details'}</h2>
            </div>
            <button
              className="topic-edit-button"
              type="button"
              onClick={() => setIsFormOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </button>
          </div>
          <label className="subject-form-field">
            <span>Topic name</span>
            <input
              autoFocus
              required
              maxLength={255}
              value={form.topicName}
              onChange={(event) => setForm((current) => ({ ...current, topicName: event.target.value }))}
              placeholder="e.g. Introduction to ecosystems"
            />
          </label>
          <label className="subject-form-field">
            <span>Description <small>(optional)</small></span>
            <textarea
              maxLength={2000}
              rows={3}
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="What will you learn in this topic?"
            />
          </label>
          <label className="subject-form-field">
            <span>Lesson order</span>
            <input
              required
              type="number"
              min="1"
              step="1"
              value={form.topicOrder}
              onChange={(event) => setForm((current) => ({ ...current, topicOrder: event.target.value }))}
            />
          </label>
          <button className="primary-button" type="submit" disabled={isSaving}>
            {isSaving ? 'Saving…' : editingTopicId === null ? 'Save topic' : 'Save changes'}
          </button>
        </form>
      )}

      <section className="content-card">
        {!user?.id ? (
          <p className="subjects-empty">Sign in to view and manage your topics.</p>
        ) : isLoadingSubjects ? (
          <p className="subjects-empty">Loading your subjects…</p>
        ) : subjects.length === 0 ? (
          <p className="subjects-empty">Add a subject first, then you can organize its topics here.</p>
        ) : isLoadingTopics ? (
          <p className="subjects-empty">Loading topics…</p>
        ) : (
          <>
            <div className="section-heading">
              <div>
                <p className="eyebrow">SUBJECT {selectedSubject?.id}</p>
                <h2>{selectedSubject?.subjectName}</h2>
              </div>
              <span className="quiet-action">{topics.length} {topics.length === 1 ? 'topic' : 'topics'}</span>
            </div>
            {topics.length === 0 ? (
              <p className="subjects-empty">No topics yet. Add the first topic for this subject.</p>
            ) : (
              <div className="topic-list">
                {topics.map((topic) => (
                  <article className="topic-item" key={topic.id}>
                    <span className="topic-order">{topic.topicOrder}</span>
                    <div className="topic-details">
                      <h3>{topic.topicName}</h3>
                      {topic.description && <p>{topic.description}</p>}
                    </div>
                    <div className="topic-actions">
                      <button
                        className="topic-edit-button"
                        type="button"
                        onClick={() => onOpenMaterials?.(topic.id)}
                      >
                        Materials
                      </button>
                      <button
                        className="topic-edit-button"
                        type="button"
                        onClick={() => openEditForm(topic)}
                      >
                        Edit
                      </button>
                      <button
                        className="topic-edit-button topic-delete-button"
                        type="button"
                        onClick={() => handleDelete(topic)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}