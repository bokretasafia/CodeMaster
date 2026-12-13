/**
 * End-to-end test of the REAL React app against a REAL running backend (no mocks).
 * Skipped unless CM_E2E=1. Run it with ./scripts/e2e.sh from the project root.
 */
import React from 'react';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { NotifyProvider } from '../context/NotifyContext';

const e2e = process.env.CM_E2E === '1' ? describe : describe.skip;
jest.setTimeout(180000);
const WAIT = { timeout: 20000 };

const mount = (path) => render(
  <MemoryRouter initialEntries={[path]}><AuthProvider><NotifyProvider><App /></NotifyProvider></AuthProvider></MemoryRouter>,
);
const click = async (user, el) => user.click(await el);
const replaceCode = async (user, text) => {
  const box = await screen.findByLabelText(/code editor|your solution/i, {}, WAIT);
  await user.clear(box);
  await user.type(box, text);
};
const goToPythonChapter1 = async (user) => {
  mount('/courses');
  await click(user, screen.findByRole('link', { name: 'Python' }, WAIT));
  await click(user, screen.findByRole('button', { name: /Start course|Resume/ }, WAIT));
  await screen.findByText(/The four steps/, {}, WAIT);
};

e2e('CodeMaster end-to-end', () => {
  beforeAll(() => { window.scrollTo = () => {}; window.HTMLElement.prototype.scrollIntoView = () => {}; window.confirm = () => true; });
  afterEach(() => cleanup());

  test('signup → login → dashboard', async () => {
    const user = userEvent.setup();
    mount('/signup');
    await user.type(await screen.findByLabelText('Full name'), 'Test Learner');
    await user.type(screen.getByLabelText('Email'), 'learner@example.com');
    await user.type(screen.getByLabelText('Password'), 'Str0ng!Pass#1');
    await user.type(screen.getByLabelText('Confirm password'), 'Str0ng!Pass#1');
    await user.selectOptions(screen.getByLabelText('Select your English level'), 'Intermediate');
    await user.selectOptions(screen.getByLabelText('Select your programming level'), 'Beginner');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('heading', { name: 'Welcome back' }, WAIT);
    await user.type(screen.getByLabelText('Email'), 'learner@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    await screen.findByText(/Invalid email or password/, {}, WAIT);
    await user.clear(screen.getByLabelText('Password'));
    await user.type(screen.getByLabelText('Password'), 'Str0ng!Pass#1');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    await screen.findByText('Your courses', {}, WAIT);
    expect(screen.getByText('Take the placement quiz')).toBeInTheDocument();
    expect(screen.getAllByText('Python').length).toBeGreaterThan(0);
  });

  test('protected pages redirect guests to login and back', async () => {
    localStorage.clear();
    const user = userEvent.setup();
    mount('/courses');
    await screen.findByRole('heading', { name: 'Welcome back' }, WAIT);
    await user.type(screen.getByLabelText('Email'), 'learner@example.com');
    await user.type(screen.getByLabelText('Password'), 'Str0ng!Pass#1');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    await screen.findByRole('link', { name: 'Python' }, WAIT);
  });

  test('lecture: mark as done reveals the next steps; back arrow; exercises; feedback', async () => {
    const user = userEvent.setup();
    await goToPythonChapter1(user);
    await click(user, screen.findByRole('link', { name: /^Lecture/ }, WAIT));
    // before marking: the user already sees where to go next, plus the previous-page arrow
    await screen.findByText('Finished reading?', {}, WAIT);
    expect(screen.getByRole('link', { name: /Start the exercises/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Go back/ })).toBeInTheDocument();
    await click(user, screen.findByRole('button', { name: 'Mark as done' }, WAIT));
    await screen.findByText('Lesson complete. What next?', {}, WAIT);
    expect(screen.queryByRole('button', { name: 'Mark as done' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Take the chapter quiz/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Revise with notes/ })).toBeInTheDocument();
    // the back arrow returns to the chapter page
    await user.click(screen.getByRole('button', { name: /Go back/ }));
    await screen.findByText(/The four steps/, {}, WAIT);
    await user.click(screen.getByRole('link', { name: /^Lecture/ }));
    await user.click(await screen.findByRole('link', { name: /Start the exercises/ }, WAIT));

    await screen.findByText(/Your level here is/, {}, WAIT);
    expect(document.querySelectorAll('.exercise-row').length).toBe(9);
    await click(user, screen.findByText(/^Quiz: What is a/, {}, WAIT));
    const radios = await screen.findAllByRole('radio', {}, WAIT);
    await user.click(radios[0]);
    await user.click(screen.getByRole('button', { name: 'Submit answer' }));
    await waitFor(() => expect(document.querySelector('.feedback')).toBeTruthy(), WAIT);
    expect(document.querySelector('.feedback').textContent).toMatch(/\/ 100/);
    await user.click(screen.getByRole('button', { name: /Go back/ }));

    await click(user, screen.findByText(/^Write Your Own: Greet someone/, {}, WAIT));
    await replaceCode(user, 'print("Hello, " + input() + "!")');
    await user.click(screen.getByRole('button', { name: /Run visible tests/ }));
    await screen.findByText(/Visible tests: 2 of 2/, {}, WAIT);
    await user.click(screen.getByRole('button', { name: 'Submit answer' }));
    await screen.findByText(/All tests passed/, {}, WAIT);
    expect(document.querySelector('.feedback.correct')).toBeTruthy();
    await screen.findByText(/XP earned/, {}, WAIT);
    await screen.findByText(/Nice work. Keep going./, {}, WAIT);
    expect(screen.getByRole('link', { name: /Next exercise/ })).toBeInTheDocument();
  });

  test('all 9 exercise types render their answer inputs', async () => {
    const user = userEvent.setup();
    await goToPythonChapter1(user);
    await click(user, screen.findByRole('link', { name: /^Exercises/ }, WAIT));
    await screen.findByText(/Your level here is/, {}, WAIT);
    const rows = Array.from(document.querySelectorAll('.exercise-row')).map((c) => c.textContent);
    expect(rows.length).toBe(9);
    ['Complete the Code', 'Predict Output', 'Write Your Own Code', 'Spot the Error', 'Explain the Code', 'Identify Error', 'Multiple Choice Question', 'True or False', 'Match the Following']
      .forEach((t) => expect(rows.some((c) => c.includes(t))).toBe(true));
    for (const t of ['Identify Error', 'Match the Following', 'Spot the Error', 'Predict Output', 'Explain the Code', 'True or False']) {
      const row = Array.from(document.querySelectorAll('.exercise-row')).find((c) => c.textContent.includes(t));
      await user.click(row);
      await screen.findByRole('button', { name: 'Submit answer' }, WAIT);
      expect(document.querySelector('.answer')).toBeTruthy();
      await user.click(screen.getByRole('button', { name: /Go back/ }));
      await screen.findByText(/Your level here is/, {}, WAIT);
    }
  });

  test('chapter journey, revision with AI assistant', async () => {
    const user = userEvent.setup();
    await goToPythonChapter1(user);
    await click(user, screen.findByRole('link', { name: /^Revision and AI assistant/ }, WAIT));
    await screen.findByText('Key concepts', {}, WAIT);
    expect(screen.getByRole('navigation', { name: 'Chapter steps' })).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText('Ask a question'), 'what is a variable?');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText('offline tutor', {}, WAIT);
  });

  test('playground runs code, debugger explains an error, optimizer reviews', async () => {
    const user = userEvent.setup();
    mount('/playground');
    await replaceCode(user, 'print(6 * 7)');
    await user.click(screen.getByRole('button', { name: /Run/ }));
    await screen.findByText('42', {}, WAIT);
    await user.click(screen.getByRole('button', { name: /Save/ }));
    await screen.findByText('Snippet saved', {}, WAIT);
    cleanup();
    mount('/debugger');
    await user.click(await screen.findByRole('button', { name: /Analyse/ }, WAIT));
    await screen.findByText(/Problem found/, {}, WAIT);
    cleanup();
    mount('/optimizer');
    await user.click(await screen.findByRole('button', { name: /Review my code/ }, WAIT));
    await screen.findByText(/Quality score/, {}, WAIT);
  });

  test('AI tutor, learning path, challenges, leaderboard, progress, articles, tools hub, profile, settings', async () => {
    const user = userEvent.setup();
    mount('/tutor');
    await user.type(await screen.findByPlaceholderText('Ask a question', {}, WAIT), 'explain loops');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText('offline tutor', {}, WAIT);
    for (const [path, text] of [['/learning-path', /My goal/], ['/challenges', /^Today$/], ['/leaderboard', /your rank/], ['/progress', /By exercise type/], ['/resources', /How to Read Error Messages/],
      ['/tools', /Pair programming/i], ['/profile', /Saved modules and favorite courses/], ['/settings', /Delete account/]]) {
      cleanup(); mount(path);
      await screen.findAllByText(text, {}, WAIT);
    }
    cleanup(); mount('/resources');
    await user.click(await screen.findByText('Big-O in Plain English', {}, WAIT));
    await screen.findByTestId('md', {}, WAIT);
    expect(screen.getByRole('button', { name: /Go back/ })).toBeInTheDocument();
  });

  test('placement quiz → result → recommended chapter', async () => {
    const user = userEvent.setup();
    mount('/assessment?course=python');
    await screen.findByText('QUIZ for Level Determination', {}, WAIT);
    const first = await screen.findAllByRole('radio', {}, WAIT);
    await user.click(first[0]);
    await user.click(screen.getByRole('button', { name: 'Submit quiz' }));
    await screen.findByRole('button', { name: 'Start learning' }, WAIT);
    expect(screen.getByText(/correct\)/)).toBeInTheDocument();
  });

  test('interview timed test and SQL lab', async () => {
    const user = userEvent.setup();
    mount('/interview');
    await user.click(await screen.findByRole('button', { name: /Start test/ }, WAIT));
    await screen.findByRole('timer', {}, WAIT);
    await replaceCode(user, 'print(1)');
    await user.click(screen.getByRole('button', { name: /Submit and run tests/ }));
    await screen.findByText(/tests passed/, {}, WAIT);
    await user.click(screen.getByRole('button', { name: /Finish test/ }));
    await screen.findByRole('heading', { name: /Test finished/ }, WAIT);
    cleanup();
    mount('/api-tools');
    await user.click(await screen.findByRole('tab', { name: /SQL/ }, WAIT));
    await user.click(await screen.findByRole('button', { name: /Run SQL/ }, WAIT));
    expect((await screen.findAllByText('Amina', {}, WAIT)).length).toBe(2);
  });

  test('pair programming room opens a real websocket and the creator is the driver', async () => {
    const user = userEvent.setup();
    mount('/pair');
    await user.click(await screen.findByRole('button', { name: 'Create room' }, WAIT));
    await screen.findByText(/You are the driver/, {}, WAIT);
    expect(screen.getByText('connected')).toBeInTheDocument();
    const box = screen.getByLabelText('Code editor');
    await user.clear(box);
    await user.type(box, 'print(5)');
    await user.click(screen.getByRole('button', { name: /Run for both/ }));
    await screen.findByText('5', {}, WAIT);
  });

  test('settings: change password flow and logout', async () => {
    const user = userEvent.setup();
    mount('/change-password-profile');
    await user.type(await screen.findByLabelText('Current password', {}, WAIT), 'Str0ng!Pass#1');
    await user.type(screen.getByLabelText('New password'), 'N3w!Passw0rd#2');
    await user.type(screen.getByLabelText('Confirm new password'), 'N3w!Passw0rd#2');
    await user.click(screen.getByRole('button', { name: 'Change password' }));
    await screen.findByRole('heading', { name: /Password changed/ }, WAIT);
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    await screen.findByRole('heading', { name: 'Welcome back' }, WAIT);
  });
});
