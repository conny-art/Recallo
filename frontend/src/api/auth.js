
import { API_URL } from './config';

const FALLBACK_MESSAGES = {
  400: 'Please check the details you entered.',
  401: 'Incorrect email or password.',
  409: 'An account with this email already exists.',
};

async function post(path, body) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || FALLBACK_MESSAGES[res.status] || 'Something went wrong. Please try again.');
  }
  return data;
}

// The backend returns a Student { id, name, email, dateCreated }.
// The rest of the app expects { id, fullName, email }.
const toUser = (student) => ({ id: student.id, fullName: student.name, email: student.email });

// POST /api/students  { name, email, password }  ->  201 Student
export async function register(fullName, email, password) {
  const student = await post('/api/students', {
    name: fullName.trim(),
    email: email.trim(),
    password,
  });
  // The backend does not issue a token yet, so token stays null.
  return { token: null, user: toUser(student) };
}

// POST /api/students/login  { email, password }  ->  200 Student
export async function login(email, password) {
  const student = await post('/api/students/login', { email: email.trim(), password });
  return { token: null, user: toUser(student) };
}
// PUT /api/students/{id}  { name, email, currentPassword?, newPassword? }  ->  200 Student
export async function updateAccount(id, { fullName, email, currentPassword, newPassword }) {
  let res;
  try {
    res = await fetch(`${API_URL}/api/students/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: fullName.trim(),
        email: email.trim(),
        currentPassword: currentPassword || null,
        newPassword: newPassword || null,
      }),
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fieldMessage = data.fields && Object.values(data.fields)[0];
    throw new Error(fieldMessage || data.message || 'Could not save your changes. Please try again.');
  }
  return toUser(data);
}
