import React, { useState, useEffect } from "react";
import "../../assets/styles/courses/exerciseContent.css"; // Adjust the path as necessary
import Navbar from "../../components/navBar";

const ExercisePage = ({ description }) => {
  const [exerciseDescription, setExerciseDescription] = useState(description || "Loading exercise...");
  const [userInput, setUserInput] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!description) {
      const fetchDescription = async () => {
        try {
          const response = await fetch("https://your-llm-api.com/generate-description");
          const data = await response.json();
          setExerciseDescription(data.description);
        } catch (error) {
          setExerciseDescription("Failed to load exercise. Please try again.");
        }
      };

      fetchDescription();
    }
  }, [description]);

  const handleSubmit = async () => {
    const response = await fetch("https://your-llm-api.com/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer: userInput }),
    });
    const data = await response.json();
    setFeedback(data.feedback);
  };

  return (
    <>
      <Navbar />
      <div className="exercise-container">
        <div className="exercise_description">
          <p>{exerciseDescription}</p>
        </div>
        <div className="terminal">
          <textarea
            className="terminal-input"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Enter your answer..."
          />
          <button className="submit-btn" onClick={handleSubmit}>
            Submit
          </button>
        </div>
        {feedback && <div className="feedback">{feedback}</div>}
      </div>
    </>
  );
};

export default ExercisePage;
