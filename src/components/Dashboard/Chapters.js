import React, { useEffect, useRef } from 'react';
import '../../assets/styles/Dashboard/Chapters.css';

const Chapters = () => {
  const chapters = [
    { number: 1, progress: 100, completed: true, color: '#B75CFF' },
    { number: 2, progress: 75, completed: false, color: '#4CAF50' },
    { number: 3, progress: 30, completed: false, color: '#2196F3' },
    { number: 4, progress: 0, completed: false, color: '#FF9800' }
  ];

  const circleRefs = useRef([]);

  useEffect(() => {
    circleRefs.current.forEach((circle, index) => {
      if (circle) {
        // Set initial state
        circle.style.background = `conic-gradient(${chapters[index].color} 0%, transparent 0%)`;
        
        // Animate to actual progress
        setTimeout(() => {
          circle.style.background = `conic-gradient(
            ${chapters[index].color} ${chapters[index].progress}%, 
            transparent ${chapters[index].progress}%
          )`;
        }, 100 * index);
      }
    });
  }, []);

  return (
    <div className="chapters-outer-container">
      <div className="chapters-container">
        {chapters.map((chapter, index) => (
          <div 
            key={index}
            className="chapter-circle-container"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="chapter-circle-wrapper">
              <div
                ref={el => circleRefs.current[index] = el}
                className="chapter-circle"
                style={{ borderColor: chapter.color }}
              >
                {chapter.completed ? (
                  <span className="checkmark">✓</span>
                ) : (
                  <span className="progress-percent">{chapter.progress}%</span>
                )}
              </div>
            </div>
            <div className="chapter-label">Chapter {chapter.number}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Chapters;