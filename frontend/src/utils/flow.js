import { LuBookOpen, LuClipboardCheck, LuCodeXml, LuNotebookPen, LuArrowRight } from 'react-icons/lu';

/** The four stops of a chapter, in order. */
export const JOURNEY = [
  { key: 'learn', label: 'Learn', suffix: '/content', icon: LuBookOpen },
  { key: 'practice', label: 'Practice', suffix: '/exercises', icon: LuCodeXml },
  { key: 'quiz', label: 'Quiz', suffix: '/quiz', icon: LuClipboardCheck },
  { key: 'revise', label: 'Revise', suffix: '/revision', icon: LuNotebookPen },
];

export function journeyState(ch) {
  const p = ch.progress;
  return {
    learn: p.lecture_done,
    practice: p.total > 0 && p.completed >= p.total,
    quiz: ch.quiz_taken || p.quiz_best != null,
    revise: false,
  };
}

/**
 * Suggest what the learner should do next in this chapter.
 * Order: exercises -> quiz -> (next chapter | revision). Returns {primary, others[]}.
 */
export function recommendNext(ch, courseId, chapterId) {
  const base = `/courses/${courseId}/${chapterId}`;
  const done = journeyState(ch);
  const p = ch.progress;
  const items = {
    practice: { key: 'practice', label: done.practice ? 'Review the exercises' : 'Start the exercises', hint: `${p.completed} of ${p.total} passed`, to: `${base}/exercises`, icon: LuCodeXml },
    quiz: { key: 'quiz', label: 'Take the chapter quiz', hint: done.quiz ? `Best score ${p.quiz_best ?? ''}%` : '5 questions that tune your difficulty', to: `${base}/quiz`, icon: LuClipboardCheck },
    revise: { key: 'revise', label: 'Revise with notes and the AI', hint: 'Cheat-sheet, key concepts, questions', to: `${base}/revision`, icon: LuNotebookPen },
    next: ch.next_id ? { key: 'next', label: 'Next chapter', hint: 'Continue the course', to: `/courses/${courseId}/${ch.next_id}/content`, icon: LuArrowRight } : null,
  };
  const order = !done.practice ? ['practice', 'quiz', 'revise', 'next'] : !done.quiz ? ['quiz', 'practice', 'revise', 'next'] : ch.next_id ? ['next', 'revise', 'practice', 'quiz'] : ['revise', 'practice', 'quiz'];
  const list = order.map((k) => items[k]).filter(Boolean);
  return { primary: list[0], others: list.slice(1) };
}
