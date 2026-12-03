import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import "../../assets/styles/courses/lectureContent.css";
import NavBar from "../../components/navBar";

const LecturePage = () => {
  const { language, chapter } = useParams();
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Simulating fetching data from a backend or API
    const fetchLectureContent = async () => {
      try {
        setLoading(true);
        // Simulated API response (Replace this with actual API fetch)
        const fakeDatabase = {
          python: {
            "Introduction": "Welcome to Python! This is an introduction...",
            "Variables": "In Python, variables are used to store data..."
          },
          cpp: {
            "Introduction": "C++ is a powerful programming language...",
            "Functions": "Functions in C++ are defined using..."
          }
        };

        // Simulating delay
        await new Promise((resolve) => setTimeout(resolve, 1000));

        // Get content dynamically based on selected language and chapter
        const lectureText = fakeDatabase[language]?.[chapter] || "Content not found!";
        setContent(lectureText);
      } catch (err) {
        setError("Failed to load content");
      } finally {
        setLoading(false);
      }
    };

    fetchLectureContent();
  }, [language, chapter]);

  return (
    <div className="lecture-content-page">
      <NavBar />
      <div className="lecture-container">
        <h1>{chapter} - Lecture Content</h1>
        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <p style={{ color: "red" }}>{error}</p>
        ) : (
          <p>{content}</p>
        )}
      </div>
    </div>
  );
};

export default LecturePage;
