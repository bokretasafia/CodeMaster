import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { courses } from '../../api';
import Navbar from '../../components/layout/Navbar';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import QuizView from '../assessment/QuizView';

export default function ChapterQuiz() {
  const { courseId, chapterId } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => courses.quiz(chapterId), [chapterId]);
  useDocumentTitle('Chapter quiz');
  if (loading || error) return <div className="app"><Navbar /><PageState loading={loading} error={error} onRetry={reload} dark label="Preparing the quiz…" /></div>;
  return <QuizView quiz={data} title={data.title} doneLabel="Go to exercises" onDone={() => navigate(`/courses/${courseId}/${chapterId}/exercises`)} />;
}
