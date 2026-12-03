import React from "react";
import "../../assets/styles/courses/language.css"
import { FaLock,FaPercentage  } from "react-icons/fa";
import CircularProgress from "../../components/courses/CircularProgress.js";

const Language = ({ title, description, progress }) => {
  return (
    <div className="course-card">
      <div className="card-content">
        <div className="title">{title}</div>
        <p className="description">{description}</p>
      </div>
      <div className="progress-container">
      
        <CircularProgress percentage={progress} />
        <FaLock className="lock-icon" />
      </div>
    </div>
  );
};

export default Language;