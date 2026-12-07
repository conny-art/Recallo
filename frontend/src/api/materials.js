import { API_URL } from './config';
import { apiRequest } from './client';

export function listMaterials(studentId) {
  return apiRequest(`/api/materials/by-student/${encodeURIComponent(studentId)}`);
}

export function uploadMaterial(studentId, topicId, file) {
  const formData = new FormData();
  formData.append('file', file);
  const query = new URLSearchParams({
    studentId: String(studentId),
    topicId: String(topicId),
  });
  return apiRequest(`/api/materials/upload?${query}`, {
    method: 'POST',
    body: formData,
  });
}

export function deleteMaterial(materialId, studentId) {
  const query = new URLSearchParams({ studentId: String(studentId) });
  return apiRequest(`/api/materials/${encodeURIComponent(materialId)}?${query}`, {
    method: 'DELETE',
  });
}

export function generateTopicMaterialQuiz(topicId, studentId, count = 5) {
  const query = new URLSearchParams({
    studentId: String(studentId),
    count: String(count),
  });
  return apiRequest(
    `/api/topics/${encodeURIComponent(topicId)}/generate-quiz-from-materials?${query}`,
    { method: 'POST' },
  );
}

export function getMaterialHref(materialId, studentId) {
  const query = new URLSearchParams({ studentId: String(studentId) });
  return `${API_URL}/api/materials/${encodeURIComponent(materialId)}/file?${query}`;
}
