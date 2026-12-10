import React from 'react';
import { useNavigate } from 'react-router-dom';
import robotImage from '../../assets/images/Robot1.png';
import goalsImage from '../../assets/images/Master.jpg';
import girl from '../../assets/images/girl1.jpg';
import Footer from '../../components/layout/Footer';
import { useAuth } from '../../context/AuthContext';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const GOALS = [
  ['Python - Power & Simplicity', 'Python dominates AI, machine learning, and web development. Its clean syntax and vast ecosystem (Django, Flask, TensorFlow) make it the ultimate language for beginners and experts alike. Write less, do more.'],
  ["JavaScript – The Web's Universal Language", 'From frontend (React, Vue) to backend (Node.js), JavaScript powers the modern web. Build interactive websites, mobile apps, and even servers—all with one versatile language.'],
  ['Java – Enterprise-Grade Reliability', 'Trusted by Fortune 500 companies, Java runs Android, big data systems, and high-performance backends (Spring). Write once, run anywhere—with rock-solid stability.'],
  ['C++ – Raw Power & Precision', 'The backbone of game engines, operating systems, and high-frequency trading. If speed and low-level control matter, C++ is your weapon of choice.'],
];
const FEEDBACK = [
  ['Brandon Vega', 'As a new computer science student, I struggled to grasp the concepts of programming until I discovered Code Master...'],
  ['Chris Wei', 'The instant feedback on my code significantly boosted my confidence and skills...'],
  ['Karen Weiss', 'Code Master transformed how I learn programming...'],
];

export default function Home() {
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();
  useDocumentTitle('Home');
  return (
    <div className="home-page">
      <div className="home-container">
        <div className="top-bar">
          <div className="nav-logo">Code Master</div>
          <div className="auth-buttons">
            {isAuthenticated ? (
              <>
                <button className="login-btn" onClick={() => navigate('/dashboard')}>Dashboard</button>
                <button className="signup-btn" onClick={async () => { await logout(); }}>Log out</button>
              </>
            ) : (
              <>
                <button className="login-btn" onClick={() => navigate('/login')}>Login</button>
                <button className="signup-btn" onClick={() => navigate('/signup')}>SignUp</button>
              </>
            )}
          </div>
        </div>
        <nav className="Navbar">
          <div className="nav-links">
            {[['Home', '/home'], ['Courses', '/courses'], ['Profile', '/profile'], ['Tools', '/tools'], ['About Us', '/about-us']].map(([label, path]) => (
              <a key={path} href={path} onClick={(e) => { e.preventDefault(); navigate(path); }}>{label}</a>
            ))}
          </div>
        </nav>
        <section className="hero-section">
          <div className="hero-content">
            <h1>Getting Quality Education Is Now More Easy</h1>
            <div className="cta-buttons">
              <button className="primary-btn" onClick={() => navigate(isAuthenticated ? '/dashboard' : '/signup')}>Get Started →</button>
              <button className="secondary-btn" onClick={() => navigate('/about-us')}>Learn more</button>
            </div>
          </div>
          <div className="hero-image"><img src={robotImage} alt="Learning Robot" /></div>
        </section>
      </div>

      <section className="goals-section">
        <div className="section-container">
          <h2>Reach Your Goals & Achieve Success</h2>
          <div className="goals-content">
            <div className="goals-cards">
              {GOALS.map(([t, d]) => <div className="goal-card" key={t}><h3>{t}</h3><p>{d}</p></div>)}
            </div>
            <div className="goals-visual"><img src={goalsImage} alt="Achieving success with Code Master" /></div>
          </div>
        </div>
      </section>

      <section className="testimonials-section">
        <h2 className="section-title">Best Feedback From Our Clients</h2>
        <div className="testimonials-grid">
          {FEEDBACK.map(([name, quote]) => (
            <div className="testimonial-card" key={name}>
              <div className="client-image"><img src={girl} alt={name} /></div>
              <div className="client-info"><h3>{name}</h3><p className="role">Computer Science Student</p></div>
              <p className="quote">{quote}</p>
            </div>
          ))}
        </div>
        <p className="testimonial-cta"><a href="/signup" className="testimonial-link" onClick={(e) => { e.preventDefault(); navigate('/signup'); }}>Let's see yours here!</a></p>
      </section>
      <Footer />
    </div>
  );
}
