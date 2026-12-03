import React from "react";
import { Link } from "react-router-dom"; 
import Language from "../../components/courses/language.js"; 
import Navbar from "../../components/navBar.js";
import "../../assets/styles/courses/courses_languages.css";

const courses = [
  { title: "Python", description: "Learn Python programming.", progress: 75 },
  { title: "JavaScript", description: "Master JavaScript.", progress: 50 },
  { title: "C++", description: "C++ for beginners.", progress: 30 },
  { title: "Java", description: "Java programming basics.", progress: 90 },
  { title: "Python", description: "Learn Python programming.", progress: 75 },
  { title: "JavaScript", description: "Master JavaScript.", progress: 50 },
  { title: "C++", description: "C++ for beginners.", progress: 30 },
  { title: "Java", description: "Java programming basics.", progress: 90 },
  { title: "Python", description: "Learn Python programming.", progress: 75 },
  { title: "JavaScript", description: "Master JavaScript.", progress: 50 },
  { title: "C++", description: "C++ for beginners.", progress: 30 },
  { title: "Java", description: "Java programming basics.", progress: 90 },
];

function CoursesPage() {
  return (
    <div className="app">
      <Navbar />
      <div className="courses-container">
        <div className="courses-page">
          {courses.map((course, index) => (
            <Link 
              to={`/courses/${course.title}`} 
              key={index} 
              className="course-link"
            >
              <Language title={course.title} description={course.description} progress={course.progress} />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CoursesPage;
