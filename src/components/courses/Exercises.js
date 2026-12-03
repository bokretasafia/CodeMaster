import React from "react";
import { FaStar, FaCheckCircle } from "react-icons/fa";
import "../../assets/styles/courses/exerciseCard.css"; // Ensure correct path
import { useNavigate } from "react-router-dom";

const ExerciseCard = ({ id, title, description, rating, done }) => {
  const navigate = useNavigate(); // Define navigate here

  return (
    <div className="exercise-card" onClick={() => navigate(`/exercise/${id}`)}>
      {/* First row: Title + Stars */}
      <div className="exercise-header">
        <div className="exercise-title">{title}</div>
        <div className="exercise-rating">
          {[...Array(5)].map((_, index) => (
            <FaStar key={index} className={index < rating ? "star filled" : "star"} />
          ))}
        </div>
      </div>

      {/* Second row: Description + Check Icon */}
      <div className="exercise-footer">
        <div className="exercise-description">{description}</div>
        {done && <FaCheckCircle className="exercise-done" />}
      </div>
    </div>
  );
};

export default ExerciseCard;
