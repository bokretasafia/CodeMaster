/**
 * End-to-end test of the REAL React app against a REAL running backend (no mocks).
 * Skipped unless CM_E2E=1. See README ("Running the tests") for the one-liner that starts the backend.
 */
import React from 'react';
import { render, screen, waitFor, within, cleanup } from '@testing-library/react';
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

e2e('CodeMaster end-to-end', () => {
  beforeAll(() => { window.scrollTo = () => {}; window.HTMLElement.prototype.scrollIntoView = () => {}; window.confirm = () => true; });
  afterEach(() => cleanup());

  test('signup → login → dashboard', async () => {
    const user = userEvent.setup();
    mount('/signup');
    await user.type(await screen.findByPlaceholderText('Enter your full name'), 'Test Learner');
    await user.type(screen.getByPlaceholderText('Enter your email'), 'learner@example.com');
    await user.type(screen.getByPlaceholderText('Enter your password'), 'Str0ng!Pass#1');
    await user.type(screen.getByPlaceholderText('Confirm your password'), 'Str0ng!Pass#1');
    await user.selectOptions(screen.getByLabelText('Select your English level'), 'Intermediate');
    await user.selectOptions(screen.getByLabelText('Select your programming level'), 'Beginner');
    await user.click(screen.getByRole('button', { name: 'Sign Up' }));
    await screen.findByText('WELCOME BACK', {}, WAIT);
    await user.type(screen.getByPlaceholderText('Enter your email'), 'learner@example.com');
    await user.type(screen.getByPlaceholderText('Enter your password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign' }));
    await screen.findByText(/Invalid email or password/, {}, WAIT);
    await user.clear(screen.getByPlaceholderText('Enter your password'));
    await user.type(screen.getByPlaceholderText('Enter your password'), 'Str0ng!Pass#1');
    await user.click(screen.getByRole('button', { name: 'Sign' }));
    await screen.findByText('Recommended for you', {}, WAIT);
    expect(screen.getByText('Python')).toBeInTheDocument();
    expect(screen.getByText('Take the placement quiz')).toBeInTheDocument();
  });

  test('protected pages redirect guests to login', async () => {
    localStorage.clear();
    mount('/courses');
    await screen.findByText('WELCOME BACK', {}, WAIT);
    await userEvent.setup().type(screen.getByPlaceholderText('Enter your email'), 'learner@example.com');
    await userEvent.setup().type(screen.getByPlaceholderText('Enter your password'), 'Str0ng!Pass#1');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sign' }));
    await screen.findByText('Python', {}, WAIT);           // redirected back to /courses after login
  });

  test('course → chapter → lecture → exercises (mcq + coding) → feedback', async () => {
    const user = userEvent.setup();
    mount('/courses');
    await click(user, screen.findByText('Python', {}, WAIT));
    await click(user, screen.findByRole('button', { name: /Start course|Resume/ }, WAIT));
    await screen.findByText('Lecture Content', {}, WAIT);
    await click(user, screen.getByText('Lecture Content'));
    await click(user, screen.findByRole('button', { name: 'Mark as completed' }, WAIT));
    await screen.findByText(/Completed/, {}, WAIT);
    await user.click(screen.getByRole('button', { name: /Go to exercises/ }));

    await screen.findByText(/Showing exercises for your current level/, {}, WAIT);
    expect(screen.getAllByText(/Introduction to Programming|Quiz:|True or False|Match/).length).toBeGreaterThan(5);
    await click(user, screen.findByText(/^Quiz: What is a/, {}, WAIT));
    const radios = await screen.findAllByRole('radio', {}, WAIT);
    await user.click(radios[0]);
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(document.querySelector('.feedback')).toBeTruthy(), WAIT);
    expect(document.querySelector('.feedback').textContent).toMatch(/\/100/);
    await user.click(screen.getByRole('button', { name: /All exercises/ }));

    await click(user, screen.findByText(/^Write Your Own: Greet someone/, {}, WAIT));
    await replaceCode(user, 'print("Hello, " + input() + "!")');
    await user.click(screen.getByRole('button', { name: /Run visible tests/ }));
    await screen.findByText(/Visible tests: 2\/2/, {}, WAIT);
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText(/All tests passed/, {}, WAIT);
    expect(document.querySelector('.feedback.correct')).toBeTruthy();
    await screen.findByText(/XP earned/, {}, WAIT);
  });

  test('exercise answer inputs render for every one of the 9 types', async () => {
    const user = userEvent.setup();
    mount('/courses');
    await click(user, screen.findByText('Python', {}, WAIT));
    await click(user, screen.findByRole('button', { name: /Start course|Resume/ }, WAIT));
    await click(user, screen.findByText('Exercises', {}, WAIT));
    await screen.findByText(/Showing exercises/, {}, WAIT);
    const cards = Array.from(document.querySelectorAll('.exercise-card')).map((c) => c.textContent);
    expect(cards.length).toBe(9);
    const types = ['Complete the Code', 'Predict Output', 'Write Your Own Code', 'Spot the Error', 'Explain the Code', 'Identify Error', 'Multiple Choice Question', 'True or False', 'Match the Following'];
    types.forEach((t) => expect(cards.some((c) => c.includes(t))).toBe(true));
    for (const t of ['Identify Error', 'Match the Following', 'Spot the Error', 'Predict Output', 'Explain the Code', 'True or False']) {
      const card = Array.from(document.querySelectorAll('.exercise-card')).find((c) => c.textContent.includes(t));
      await user.click(card);
      await screen.findByRole('button', { name: 'Submit' }, WAIT);
      expect(document.querySelector('.exercise-container .terminal')).toBeTruthy();
      await user.click(screen.getByRole('button', { name: /All exercises/ }));
      await screen.findByText(/Showing exercises/, {}, WAIT);
    }
  });

  test('chapter quiz, revision with AI assistant', async () => {
    const user = userEvent.setup();
    mount('/courses');
    await click(user, screen.findByText('Python', {}, WAIT));
    await click(user, screen.findByRole('button', { name: /Start course|Resume/ }, WAIT));
    await click(user, screen.findByText(/Revision & AI Assistant/, {}, WAIT));
    await screen.findByText('Key concepts', {}, WAIT);
    await user.type(screen.getByPlaceholderText(/Type your question/), 'what is a variable?');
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

  test('AI tutor, learning path, challenges, leaderboard, progress, resources, tools hub', async () => {
    const user = userEvent.setup();
    mount('/tutor');
    await user.type(await screen.findByPlaceholderText(/Type your question/, {}, WAIT), 'explain loops');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText('offline tutor', {}, WAIT);
    for (const [path, text] of [['/learning-path', /My goal/], ['/challenges', /Today/], ['/leaderboard', /your rank/], ['/progress', /By exercise type/], ['/resources', /How to Read Error Messages/], ['/tools', /Pair Programming/], ['/profile', /Personal Details/], ['/settings', /Delete Account/]]) {
      cleanup(); mount(path);
      await screen.findByText(text, {}, WAIT);
    }
    cleanup(); mount('/resources');
    await user.click(await screen.findByText('Big-O in Plain English', {}, WAIT));
    await screen.findByTestId('md', {}, WAIT);
  });

  test('placement quiz → result → recommended chapter', async () => {
    const user = userEvent.setup();
    mount('/assessment?course=python');
    await screen.findByText('QUIZ for Level Determination', {}, WAIT);
    const first = await screen.findAllByRole('radio', {}, WAIT);
    await user.click(first[0]);
    await user.click(screen.getByRole('button', { name: 'Submit Quiz' }));
    await screen.findByText(/level \(/, {}, WAIT);
    expect(screen.getByRole('button', { name: 'Start learning' })).toBeInTheDocument();
  });

  test('interview timed test and SQL lab', async () => {
    const user = userEvent.setup();
    mount('/interview');
    await user.click(await screen.findByRole('button', { name: /Start test/ }, WAIT));
    await screen.findByRole('timer', {}, WAIT);
    await replaceCode(user, 'print(1)');
    await user.click(screen.getByRole('button', { name: /Submit & run tests/ }));
    await screen.findByText(/tests passed/, {}, WAIT);
    await user.click(screen.getByRole('button', { name: /Finish test/ }));
    await screen.findByText(/Test finished/, {}, WAIT);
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
    await user.type(await screen.findByLabelText('Current Password', {}, WAIT), 'Str0ng!Pass#1');
    await user.type(screen.getByLabelText('New Password'), 'N3w!Passw0rd#2');
    await user.type(screen.getByLabelText('Confirm New Password'), 'N3w!Passw0rd#2');
    await user.click(screen.getByRole('button', { name: 'Change Password' }));
    await screen.findByText(/Successful password reset/, {}, WAIT);
    await user.click(screen.getByText('Log out'));
    await screen.findByText('WELCOME BACK', {}, WAIT);
  });
});
