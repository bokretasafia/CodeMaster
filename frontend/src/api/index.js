import http from './client';

const get = (url, params) => http.get(url, { params }).then((r) => r.data);
const post = (url, body, config) => http.post(url, body, config).then((r) => r.data);
const patch = (url, body) => http.patch(url, body).then((r) => r.data);
const del = (url) => http.delete(url).then((r) => r.data);

export const auth = {
  signup: (d) => post('/auth/signup/', d),
  verifyEmail: (email, code) => post('/auth/verify-email/', { email, code }),
  resendCode: (email) => post('/auth/resend-code/', { email }),
  login: (email, password) => post('/auth/login/', { email, password }),
  google: (credential) => post('/auth/google/', { credential }),
  logout: (refresh) => post('/auth/logout/', { refresh }),
  me: () => get('/auth/me/'),
  updateMe: (d) => patch('/auth/me/', d),
  uploadAvatar: (file) => { const f = new FormData(); f.append('avatar', file); return post('/auth/me/avatar/', f); },
  resetRequest: (email) => post('/auth/password-reset/', { email }),
  resetConfirm: (d) => post('/auth/password-reset/confirm/', d),
  codeRequest: () => post('/auth/password-code/'),
  codeConfirm: (d) => post('/auth/password-code/confirm/', d),
  changePassword: (d) => post('/auth/change-password/', d),
  changeEmail: (new_email) => post('/auth/change-email/', { new_email }),
  changeEmailConfirm: (d) => post('/auth/change-email/confirm/', d),
  deleteAccount: (password) => post('/auth/delete-account/', { password }),
};

export const health = () => get('/health/');

export const courses = {
  list: (params) => get('/courses/', params),
  detail: (slug) => get(`/courses/${slug}/`),
  favorite: (slug) => post(`/courses/${slug}/favorite/`),
  favorites: () => get('/favorites/'),
  chapter: (id) => get(`/chapters/${id}/`),
  saveChapter: (id) => post(`/chapters/${id}/save/`),
  lecture: (id) => get(`/chapters/${id}/lecture/`),
  completeLecture: (id) => post(`/chapters/${id}/lecture/complete/`),
  revision: (id) => get(`/chapters/${id}/revision/`),
  exercises: (id, params) => get(`/chapters/${id}/exercises/`, params),
  quiz: (id) => get(`/chapters/${id}/quiz/`),
  certificate: (slug) => post(`/courses/${slug}/certificate/`),
  eligibility: (slug) => get(`/courses/${slug}/certificate/eligibility/`),
};

export const exercises = {
  explorer: (params) => get('/exercises/', params),
  detail: (id) => get(`/exercises/${id}/`),
  hint: (id, n) => get(`/exercises/${id}/hint/`, { n }),
  test: (id, code) => post(`/exercises/${id}/test/`, { code }),
  submit: (id, answer, extra = {}) => post(`/exercises/${id}/submit/`, { answer, ...extra }),
  submissions: (id) => get(`/exercises/${id}/submissions/`),
  propose: (d) => post('/community/exercises/', d),
  mine: () => get('/community/exercises/mine/'),
};

export const assessment = {
  placement: (course) => get('/assessment/placement/', { course }),
  status: () => get('/assessment/status/'),
  submit: (id, answers) => post(`/assessment/quizzes/${id}/submit/`, { answers }),
};

export const learning = {
  dashboard: () => get('/dashboard/'),
  report: () => get('/progress/report/'),
  leaderboard: (scope) => get('/leaderboard/', { scope }),
  path: (goal) => get('/learning-path/', goal ? { goal } : undefined),
  setGoal: (goal) => post('/learning-path/', { goal }),
  challenges: () => get('/challenges/'),
  newChallenge: () => post('/challenges/new/'),
  certificates: () => get('/certificates/'),
  verifyCertificate: (code) => get(`/certificates/verify/${code}/`),
};

export const resources = {
  list: (params) => get('/resources/', params),
  detail: (slug) => get(`/resources/${slug}/`),
  create: (d) => post('/resources/create/', d),
};

export const ai = {
  chat: (d) => post('/ai/chat/', d),
  sessions: (params) => get('/ai/sessions/', params),
  session: (id) => get(`/ai/sessions/${id}/`),
  deleteSession: (id) => del(`/ai/sessions/${id}/`),
  debug: (d) => post('/ai/debug/', d),
  optimize: (d) => post('/ai/optimize/', d),
};

export const sandbox = {
  run: (language, code, stdin = '') => post('/sandbox/run/', { language, code, stdin }),
  languages: () => get('/sandbox/languages/'),
  snippets: () => get('/sandbox/snippets/'),
  saveSnippet: (d) => (d.id ? patch(`/sandbox/snippets/${d.id}/`, d) : post('/sandbox/snippets/', d)),
  deleteSnippet: (id) => del(`/sandbox/snippets/${id}/`),
};

export const pair = {
  rooms: () => get('/pair/rooms/'),
  create: (d) => post('/pair/rooms/', d),
  join: (code) => post('/pair/join/', { code }),
  room: (code) => get(`/pair/rooms/${code}/`),
  close: (code) => del(`/pair/rooms/${code}/`),
};

export const interview = {
  problems: (params) => get('/interview/problems/', params),
  sessions: () => get('/interview/sessions/'),
  start: (d) => post('/interview/sessions/', d),
  session: (id) => get(`/interview/sessions/${id}/`),
  submit: (id, d) => post(`/interview/sessions/${id}/submit/`, d),
  finish: (id) => post(`/interview/sessions/${id}/finish/`),
};

export const tools = {
  http: (d) => post('/tools/http/', d),
  sql: (d) => post('/tools/sql/', d),
  datasets: () => get('/tools/sql/datasets/'),
  libraries: () => get('/tools/libraries/'),
  explainLibrary: (d) => post('/tools/libraries/explain/', d),
};

export const mentor = {
  students: () => get('/mentor/students/'),
  pending: () => get('/mentor/pending/'),
  review: (id, approve, note) => post(`/mentor/exercises/${id}/review/`, { approve, note }),
};
