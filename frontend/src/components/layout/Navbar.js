import React from 'react';
import { useNavigate } from 'react-router-dom';

/** Pill navigation used on the robot-background pages (same markup/classes as the original design). */
const Navbar = () => {
  const navigate = useNavigate();
  return (
    <nav className="navbar">
      <ul className="nav-list">
        <li className="nav-item" onClick={() => navigate('/home')}>Home</li>
        <li className="nav-item" onClick={() => navigate('/courses')}>Courses</li>
        <li className="nav-item" onClick={() => navigate('/dashboard')}>Profile</li>
        <li className="nav-item" onClick={() => navigate('/tools')}>Tools</li>
        <li className="nav-item" onClick={() => navigate('/about-us')}>About Us</li>
      </ul>
    </nav>
  );
};
export default Navbar;
