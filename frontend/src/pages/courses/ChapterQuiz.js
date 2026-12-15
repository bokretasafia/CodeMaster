import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { courses } from '../../api';
import AppLayout from '../../components/layout/AppLayout';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';
import QuizView from '../assessment/QuizView';

export default function ChapterQuiz() {
  const { courseId, chapterId } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => courses.quiz(chapterId), [chapterId]);
  const back = { to: `/courses/${courseId}/${chapterId}`, label: 'the chapter' };
  if (loading || error || !data) return <AppLayout title="Chapter quiz" back={back}><PageState loading={loading || !error} error={error} onRetry={reload} label="Preparing the quiz…" /></AppLayout>;
  return (
    <QuizView
      quiz={data} title={data.title} subtitle="Your score sets the difficulty of this chapter's exercises." doneLabel="Go to the exercises" back={back}
      crumbs={[{ label: 'Courses', to: '/courses' }, { label: data.chapter.title, to: `/courses/${courseId}/${chapterId}` }, { label: 'Quiz' }]}
      onDone={() => navigate(`/courses/${courseId}/${chapterId}/exercises`)}
    />
  );
}
