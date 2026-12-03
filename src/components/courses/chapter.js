import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import "../../assets/styles/courses/chapter.css"; 
import { FaLock } from "react-icons/fa"; 

const ChapterCard = ({ title, locked }) => {
  const navigate = useNavigate();
  const { language } = useParams();

  const handleClick = () => {
    if (!locked) {
      navigate(`/courses/${language}/${title}`);
    }
  };

  return (
    <div className={`chapter-card ${locked ? "locked" : ""}`} onClick={handleClick}>
      <span>{title}</span>
      {locked && <FaLock size={18} className="lock-icon" />}
    </div>
  );
};

export default ChapterCard;
