import { errorMessage, fieldErrors } from '../api/client';
import { highlight } from '../utils/prism';
import { mmss } from '../utils/format';
import { initialAnswer, isAnswered } from '../components/exercises/AnswerInputs';

test('errorMessage prefers the backend message and handles network/throttle errors', () => {
  expect(errorMessage({ response: { data: { message: 'Nope' } } })).toBe('Nope');
  expect(errorMessage({ response: { status: 429, data: {} } })).toMatch(/Too many/);
  expect(errorMessage({ code: 'ERR_NETWORK' })).toMatch(/Cannot reach the server/);
  expect(errorMessage({})).toMatch(/Something went wrong/);
});

test('fieldErrors flattens DRF style errors', () => {
  expect(fieldErrors({ response: { data: { errors: { email: ['Bad'], password: 'Short' } } } })).toEqual({ email: 'Bad', password: 'Short' });
});

test('highlight escapes HTML for unknown languages and highlights known ones', () => {
  expect(highlight('<script>alert(1)</script>', 'text')).not.toContain('<script>');
  expect(highlight('print("x")', 'python')).toContain('token');
});

test('timer format', () => { expect(mmss(125)).toBe('02:05'); expect(mmss(0)).toBe('00:00'); });

test('answers are only submittable when complete', () => {
  const mcq = { type: 'mcq', payload: {} };
  expect(isAnswered(mcq, {})).toBe(false);
  expect(isAnswered(mcq, { choice: 0 })).toBe(true);
  const match = { type: 'match', payload: { left: ['a', 'b'] } };
  expect(isAnswered(match, { pairs: { a: 'x' } })).toBe(false);
  expect(isAnswered(match, { pairs: { a: 'x', b: 'y' } })).toBe(true);
  expect(isAnswered({ type: 'identify_error' }, { line: 2 })).toBe(false);
  expect(initialAnswer({ type: 'write_code', payload: { code: 'x' } }).code).toBe('x');
});
