import React from 'react';
import Navbar from '../../components/layout/Navbar';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function AboutUs() {
  useDocumentTitle('About Us');
  return (
    <>
      <Navbar />
      <div className="about-container">
        <h1>About Us</h1>
        <p>Welcome to <strong>Intelligent Programming Learning Assistant</strong>, an innovative educational platform designed to help aspiring programmers build strong coding skills through an adaptive learning experience.</p>
        <h2>Our Mission</h2>
        <p>Our goal is to make programming education accessible and efficient by providing a structured, personalized learning system that adapts to each student's skill level. Whether you're a beginner learning the basics or an advanced learner tackling complex algorithms, our platform ensures an engaging and effective learning journey.</p>
        <h2>What We Offer</h2>
        <h3>Structured Courses</h3>
        <p>Our platform provides predefined courses, each containing chapters organized in a logical order.</p>
        <h3>Interactive Learning</h3>
        <ul>
          <li><strong>Concept Explanations & Examples:</strong> Clear and concise lessons to help users understand programming concepts.</li>
          <li><strong>Hands-on Exercises:</strong> Nine exercise types with different difficulty levels, allowing users to practice and test their skills.</li>
          <li><strong>AI Tutor:</strong> Ask questions about any chapter and get explanations and hints in real time.</li>
        </ul>
        <h3>Intelligent Exercise System</h3>
        <ul>
          <li>Exercises are categorized by difficulty (stars) and progress tracking is available.</li>
          <li>Users receive instant feedback on their code: unit tests, static analysis and AI review.</li>
          <li>A built-in code editor helps users solve problems directly on the platform.</li>
        </ul>
        <h3>Adaptive Learning</h3>
        <ul>
          <li>A quiz at the start of each chapter assesses the student’s level.</li>
          <li>Personalized exercises and daily/weekly challenges are recommended based on progress and weak spots.</li>
          <li>A learning path adapts to your goal: web development, data science, interviews and more.</li>
        </ul>
        <h3>Practice Tools</h3>
        <ul>
          <li>Coding playground, error debugger, code optimizer, pair programming, timed interview tests and an API/SQL lab.</li>
        </ul>
        <h3>Dashboard & Progress Tracking</h3>
        <ul>
          <li>Students can monitor their performance across different programming languages.</li>
          <li>Progress visualization with detailed analytics, streaks, badges, leaderboards and certificates.</li>
        </ul>
        <h2>Why Choose Us?</h2>
        <p>Unlike other learning platforms, our system dynamically adapts to each student’s learning pace, providing:</p>
        <ul>
          <li><strong>Automatic Exercise Evaluation:</strong> Immediate feedback and suggested improvements.</li>
          <li><strong>Personalized Learning Paths:</strong> Exercises and content tailored to skill level.</li>
          <li><strong>Interactive & Engaging Challenges:</strong> Hands-on practice with real-world coding problems.</li>
        </ul>
        <h2>Meet the Team</h2>
        <p>Our project is led by <strong>Dr. HADJ AMEUR</strong>, with a dedicated team (Safia Bokreta, Chahinez Khaled and Meriem Djidjeli) working to bridge the gap between AI and education by making programming more intuitive and accessible.</p>
        <h2>Get in Touch</h2>
        <p>For inquiries, collaborations, or feedback, contact us at <strong> codemaster@gmail.com</strong>.</p>
      </div>
    </>
  );
}
