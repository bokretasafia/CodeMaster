import React from 'react';

const Footer = () => (
  <footer className="footer">
    <div className="footer-container">
      <div className="footer-brand">
        <h2 className="footer-logo">Code Master</h2>
        <p className="footer-description">
          The ultimate platform for learning programming languages with intelligence and precision.
          Our goal is to make coding accessible, engaging, and efficient for learners of all levels.
        </p>
      </div>
      <div className="footer-contact">
        <h3 className="footer-heading">Get in Touch</h3>
        <div className="contact-info">
          <p className="contact-item"><i className="fas fa-map-marker-alt"></i>ENSIA Sidi Abdellah, Algiers, Algeria</p>
          <p className="contact-item"><i className="fas fa-envelope"></i>CodeMaster@hello.com</p>
          <p className="contact-item"><i className="fas fa-phone"></i>+1 386-688-3295</p>
        </div>
      </div>
      <div className="footer-social">
        <h3 className="footer-heading">Join us on:</h3>
        <div className="social-links">
          <a href="https://instagram.com" className="social-link" target="_blank" rel="noreferrer"><i className="fab fa-instagram"></i> Code_Master</a>
          <a href="https://twitter.com" className="social-link" target="_blank" rel="noreferrer"><i className="fab fa-twitter"></i> Code Master</a>
          <a href="https://facebook.com" className="social-link" target="_blank" rel="noreferrer"><i className="fab fa-facebook"></i> Code Master Platform</a>
        </div>
      </div>
    </div>
    <div className="footer-bottom">
      <p>&copy; {new Date().getFullYear()} Code Master. All rights reserved.</p>
    </div>
  </footer>
);
export default Footer;
