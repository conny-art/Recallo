
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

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
 
const toUser = (student) => ({ id: student.id, fullName: student.name, email: student.email });
 
export async function register(fullName, email, password) {
  const student = await post('/api/students', {
    name: fullName.trim(),
    email: email.trim(),
    password,
  });
  return { token: null, user: toUser(student) };
}
 
export async function login(email, password) {
  const student = await post('/api/students/login', { email: email.trim(), password });
  return { token: null, user: toUser(student) };
}