import { API_URL } from './config';
import { apiRequest } from './client';

export function listSubjects(studentId) {
  return apiRequest(`/api/subjects/by-student/${encodeURIComponent(studentId)}`);
}

export function listTopics(subjectId) {
  return apiRequest(`/api/topics/by-subject/${encodeURIComponent(subjectId)}`);
}

export function createTopic(topic) {
  return apiRequest('/api/topics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(topic),
  });
}

export function updateTopic(topicId, topic) {
  return apiRequest(`/api/topics/${encodeURIComponent(topicId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(topic),
  });
}

export function deleteTopic(topicId) {
  return apiRequest(`/api/topics/${encodeURIComponent(topicId)}`, {
    method: 'DELETE',
  });
}

export function createSubject(subject) {
  return apiRequest('/api/subjects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(subject),
  });
}

export function deleteSubject(subjectId, studentId) {
  const query = new URLSearchParams({ studentId: String(studentId) });
  return apiRequest(`/api/subjects/${encodeURIComponent(subjectId)}?${query}`, {
    method: 'DELETE',
  });
}

export function uploadSyllabus(subjectId, studentId, file) {
  const formData = new FormData();
  formData.append('file', file);
  const query = new URLSearchParams({ studentId: String(studentId) });
  return apiRequest(`/api/subjects/${encodeURIComponent(subjectId)}/syllabus?${query}`, {
    method: 'POST',
    body: formData,
  });
}

export function analyzeSyllabus(subjectId, studentId, file) {
  const formData = new FormData();
  formData.append('file', file);
  const query = new URLSearchParams({ studentId: String(studentId) });
  return apiRequest(`/api/subjects/${encodeURIComponent(subjectId)}/syllabus/analyze?${query}`, {
    method: 'POST',
    body: formData,
  });
}

export function analyzeStoredSyllabus(subjectId, studentId) {
  const query = new URLSearchParams({ studentId: String(studentId) });
  return apiRequest(`/api/subjects/${encodeURIComponent(subjectId)}/syllabus/analyze?${query}`);
}

export function saveSyllabusTopics(subjectId, studentId, topics) {
  const query = new URLSearchParams({ studentId: String(studentId) });
  return apiRequest(`/api/subjects/${encodeURIComponent(subjectId)}/syllabus/topics?${query}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topics }),
  });
}

export function getSyllabusHref(subjectId, studentId) {
  const query = new URLSearchParams({ studentId: String(studentId) });
  return `${API_URL}/api/subjects/${encodeURIComponent(subjectId)}/syllabus?${query}`;
}

export function getSyllabusDownloadHref(subjectId, studentId) {
  const query = new URLSearchParams({ studentId: String(studentId) });
  return `${API_URL}/api/subjects/${encodeURIComponent(subjectId)}/syllabus/download?${query}`;
}
