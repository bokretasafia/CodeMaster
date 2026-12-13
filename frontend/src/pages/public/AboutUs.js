import React from 'react';
import PublicLayout from '../../components/layout/PublicLayout';

export default function AboutUs() {
  return (
    <PublicLayout title="About us">
      <div className="section"><div className="section-inner about">
        <h1>About CodeMaster</h1>
        <p className="hero-lead">The Intelligent Programming Learning Assistant helps aspiring programmers build strong coding skills through a learning experience that adapts to each student.</p>
        <div className="prose about-prose">
          <h2>Our mission</h2>
          <p>Make programming education accessible and efficient with a structured, personalised system. Whether you are learning the basics or tackling complex algorithms, the platform adjusts to your level so each session is challenging but not overwhelming.</p>
          <h2>What you get</h2>
          <ul>
            <li><strong>Structured courses.</strong> Six languages, nine chapters each, in a logical order.</li>
            <li><strong>Interactive lessons.</strong> Clear explanations and runnable examples, with an AI tutor next to the text.</li>
            <li><strong>Nine exercise types.</strong> From multiple choice to writing complete programs, graded by unit tests, static analysis and an AI review.</li>
            <li><strong>Adaptive difficulty.</strong> A quiz at the start of each chapter assesses your level, and exercises and daily challenges follow your results.</li>
            <li><strong>Practice tools.</strong> Playground, error debugger, code optimizer, pair programming, timed interview tests and an API and SQL lab.</li>
            <li><strong>Progress you can see.</strong> Dashboards, streaks, badges, leaderboards and certificates.</li>
          </ul>
          <h2>Why it is different</h2>
          <p>Feedback is immediate and specific: you see which tests failed, what your code does instead, and a hint before the answer. Content and difficulty follow your pace instead of a fixed script.</p>
          <h2>The team</h2>
          <p>A project led by Dr. Hadj Ameur and built by Safia Bokreta, Chahinez Khaled and Meriem Djidjeli, bringing AI and education together.</p>
          <h2>Contact</h2>
          <p>Questions or feedback? Write to <strong>codemaster@gmail.com</strong>.</p>
        </div>
      </div></div>
    </PublicLayout>
  );
}
