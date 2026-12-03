import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import CoursesPage from "./screens/courses/courses_languages"; 
import ChaptersPage from "./screens/courses/chapters"; 
import ChapterDetailsPage from "./screens/courses/ChapterDetailsPage"; 
import LecturePage from "./screens/courses/LecturePage"; 
import ExercisesPage from "./screens/courses/ExercisesPage";
import ExerciseTerminal from "./screens/courses/exerciseContent"; 
import AboutUs from "./screens/aboutUs.js";




function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<CoursesPage />} />
        <Route path="/courses/:language" element={<ChaptersPage />} />
        <Route path="/courses/:language/:chapter" element={<ChapterDetailsPage />} /> 
        <Route path="/courses/:language/:chapter/content" element={<LecturePage />} />
        <Route path="/courses/:language/:chapter/exercises" element={<ExercisesPage />} />
        <Route path="/exercise/:id" element={<ExerciseTerminal />} /> {/* New Route */}
        <Route path="/about-us" element={<AboutUs />} />
      </Routes>
    </Router>
  );
}


export default App;
