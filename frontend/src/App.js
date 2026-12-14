import React, { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import ProtectedRoute from './components/layout/ProtectedRoute';
import { PageState } from './components/ui/PageState';
import { useAuth } from './context/AuthContext';
import { safeDestination } from './utils/redirect';
import Placement from './pages/assessment/Placement';
import ForgotPassword from './pages/auth/ForgotPassword';
import Login from './pages/auth/Login';
import { EmailVerified, PasswordResetDone } from './pages/auth/Result';
import ResetPassword from './pages/auth/ResetPassword';
import Signup from './pages/auth/Signup';
import VerifyEmail from './pages/auth/VerifyEmail';
import AccountSettings from './pages/account/Settings';
import EditProfile from './pages/account/EditProfile';
import Profile from './pages/account/Profile';
import { AccountDeleted, ChangeEmailProfile, ChangePasswordProfile, ConfirmEmailChange, DeleteAccount, EmailChanged, ForgotPasswordProfile, PasswordChanged, PasswordResetProfileDone, ResetPasswordProfile } from './pages/account/SettingsFlows';
import ChapterDetails from './pages/courses/ChapterDetails';
import ChapterQuiz from './pages/courses/ChapterQuiz';
import CourseDetail from './pages/courses/CourseDetail';
import CourseLibrary from './pages/courses/CourseLibrary';
import ExerciseList from './pages/courses/ExerciseList';
import ExercisePage from './pages/courses/ExercisePage';
import Lecture from './pages/courses/Lecture';
import Revision from './pages/courses/Revision';
import Dashboard from './pages/dashboard/Dashboard';
import Certificate from './pages/learn/Certificate';
import Challenges from './pages/learn/Challenges';
import Leaderboard from './pages/learn/Leaderboard';
import LearningPath from './pages/learn/LearningPath';
import ProgressReport from './pages/learn/ProgressReport';
import ProposeExercise from './pages/learn/ProposeExercise';
import { ResourceDetail, Resources } from './pages/learn/Resources';
import Tutor from './pages/learn/Tutor';
import MentorDashboard from './pages/mentor/MentorDashboard';
import NotFound from './pages/NotFound';
import AboutUs from './pages/public/AboutUs';
import Home from './pages/public/Home';
import ApiTools from './pages/tools/ApiTools';
import Debugger from './pages/tools/Debugger';
import Interview from './pages/tools/Interview';
import Optimizer from './pages/tools/Optimizer';
import { PairLobby, PairRoom } from './pages/tools/Pair';
import Playground from './pages/tools/Playground';
import ToolsHub from './pages/tools/ToolsHub';

/** Logged-in users skip the auth screens. */
function GuestOnly({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageState loading dark label="Checking your session…" />;
  // honour the page the visitor originally asked for (set by ProtectedRoute) instead of always using the dashboard
  if (isAuthenticated) return <Navigate to={safeDestination(location.state?.from)} replace />;
  return children;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* public */}
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
      <Route path="/about-us" element={<AboutUs />} />
      <Route path="/resources" element={<ProtectedRoute />}><Route index element={<Resources />} /><Route path=":slug" element={<ResourceDetail />} /></Route>
      <Route path="/certificate/:code" element={<Certificate />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/email-verified" element={<EmailVerified />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/success-password-reset" element={<PasswordResetDone />} />

      {/* authenticated */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/assessment" element={<Placement />} />
        <Route path="/courses" element={<CourseLibrary />} />
        <Route path="/courses/:courseId" element={<CourseDetail />} />
        <Route path="/courses/:courseId/:chapterId" element={<ChapterDetails />} />
        <Route path="/courses/:courseId/:chapterId/content" element={<Lecture />} />
        <Route path="/courses/:courseId/:chapterId/revision" element={<Revision />} />
        <Route path="/courses/:courseId/:chapterId/quiz" element={<ChapterQuiz />} />
        <Route path="/courses/:courseId/:chapterId/exercises" element={<ExerciseList />} />
        <Route path="/courses/:courseId/:chapterId/exercises/:exerciseId" element={<ExercisePage />} />
        <Route path="/challenge/:chapterId/:exerciseId" element={<ExercisePage />} />
        <Route path="/community/new" element={<ProposeExercise />} />
        <Route path="/learning-path" element={<LearningPath />} />
        <Route path="/tutor" element={<Tutor />} />
        <Route path="/challenges" element={<Challenges />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/progress" element={<ProgressReport />} />
        <Route path="/tools" element={<ToolsHub />} />
        <Route path="/playground" element={<Playground />} />
        <Route path="/debugger" element={<Debugger />} />
        <Route path="/optimizer" element={<Optimizer />} />
        <Route path="/pair" element={<PairLobby />} />
        <Route path="/pair/:code" element={<PairRoom />} />
        <Route path="/interview" element={<Interview />} />
        <Route path="/api-tools" element={<ApiTools />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/editprofile" element={<EditProfile />} />
        <Route path="/settings" element={<AccountSettings />} />
        <Route path="/forgot-password-profile" element={<ForgotPasswordProfile />} />
        <Route path="/reset-password-profile" element={<ResetPasswordProfile />} />
        <Route path="/successful-reset-password-profile" element={<PasswordResetProfileDone />} />
        <Route path="/change-password-profile" element={<ChangePasswordProfile />} />
        <Route path="/successful-password-change-profile" element={<PasswordChanged />} />
        <Route path="/change-email-profile" element={<ChangeEmailProfile />} />
        <Route path="/confirm-email-change" element={<ConfirmEmailChange />} />
        <Route path="/successful-email-change-profile" element={<EmailChanged />} />
        <Route path="/delete-account" element={<DeleteAccount />} />
      </Route>
      <Route element={<ProtectedRoute mentorOnly />}><Route path="/mentor" element={<MentorDashboard />} /></Route>
      <Route path="/successful-delete-account" element={<AccountDeleted />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    </>
  );
}
