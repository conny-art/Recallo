import { API_URL } from './config';

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (HTTP ${response.status}). Please try again.`);
  }
  return data;
}

export function listSubjects(studentId) {
  return request(`/api/subjects/by-student/${encodeURIComponent(studentId)}`);
}

export function listTopics(subjectId) {
  return request(`/api/topics/by-subject/${encodeURIComponent(subjectId)}`);
}

export function createSubject(subject) {
  return request('/api/subjects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(subject),
  });
}

export function uploadSyllabus(subjectId, studentId, file) {
  const formData = new FormData();
  formData.append('file', file);
  const query = new URLSearchParams({ studentId: String(studentId) });
  return request(`/api/subjects/${encodeURIComponent(subjectId)}/syllabus?${query}`, {
    method: 'POST',
    body: formData,
  });
}

export function getSyllabusHref(subjectId, studentId) {
  const query = new URLSearchParams({ studentId: String(studentId) });
  return `${API_URL}/api/subjects/${encodeURIComponent(subjectId)}/syllabus?${query}`;
}
