import React from "react";
import "../../assets/styles/courses/exercises.css";
import Navbar from "../../components/navBar";
import ExerciseCard from "../../components/courses/Exercises";

const exercises = [
  { title: "String Manipulation", description: "Understanding how to work with characters in a string.Understanding how to work with characters in a string.", rating: 3, done: true },
  { title: "Loops & Iteration", description: "Learn about loops and how to use them efficiently.", rating: 5, done: false },
  { title: "Recursion", description: "Master recursion with hands-on exercises.", rating: 4, done: true },
  { title: "Sorting Algorithms", description: "Implement and analyze sorting techniques.", rating: 2, done: false },
  { title: "String Manipulation", description: "Understanding how to work with characters in a string.Understanding how to work with characters in a string.", rating: 3, done: true },
  { title: "Loops & Iteration", description: "Learn about loops and how to use them efficiently.", rating: 5, done: false },
  { title: "Recursion", description: "Master recursion with hands-on exercises.", rating: 4, done: true },
  { title: "Sorting Algorithms", description: "Implement and analyze sorting techniques.", rating: 2, done: false },
  { title: "String Manipulation", description: "Understanding how to work with characters in a string.Understanding how to work with characters in a string.", rating: 3, done: true },
  { title: "Loops & Iteration", description: "Learn about loops and how to use them efficiently.", rating: 5, done: false },
  { title: "Recursion", description: "Master recursion with hands-on exercises.", rating: 4, done: true },
  { title: "Sorting Algorithms", description: "Implement and analyze sorting techniques.", rating: 2, done: false },
  { title: "String Manipulation", description: "Understanding how to work with characters in a string.Understanding how to work with characters in a string.", rating: 3, done: true },
  { title: "Loops & Iteration", description: "Learn about loops and how to use them efficiently.", rating: 5, done: false },
  { title: "Recursion", description: "Master recursion with hands-on exercises.", rating: 4, done: true },
  { title: "Sorting Algorithms", description: "Implement and analyze sorting techniques.", rating: 2, done: false },
  { title: "String Manipulation", description: "Understanding how to work with characters in a string.Understanding how to work with characters in a string.", rating: 3, done: true },
  { title: "Loops & Iteration", description: "Learn about loops and how to use them efficiently.", rating: 5, done: false },
  { title: "Recursion", description: "Master recursion with hands-on exercises.", rating: 4, done: true },
  { title: "Sorting Algorithms", description: "Implement and analyze sorting techniques.", rating: 2, done: false },
  { title: "String Manipulation", description: "Understanding how to work with characters in a string.Understanding how to work with characters in a string.", rating: 3, done: true },
  { title: "Loops & Iteration", description: "Learn about loops and how to use them efficiently.", rating: 5, done: false },
  { title: "Recursion", description: "Master recursion with hands-on exercises.", rating: 4, done: true },
  { title: "Sorting Algorithms", description: "Implement and analyze sorting techniques.", rating: 2, done: false },

];

const ExercisesPage = () => {
  return (
    <div className="exercises-page">
      <Navbar />
      <div className="exercises-container">
        {exercises.map((exercise, index) => (
          <ExerciseCard key={index} {...exercise} />
        ))}
      </div>
    </div>
  );
};

export default ExercisesPage;
