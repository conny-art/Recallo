import { apiRequest } from './client';

export function deleteAssessment(assessmentId, studentId) {
  const query = new URLSearchParams({ studentId: String(studentId) });
  return apiRequest(`/api/assessments/${encodeURIComponent(assessmentId)}?${query}`, {
    method: 'DELETE',
  });
}
