import React from 'react';
import './../assets/styles/Dashboard/Dashboard.css';
import Sidebar from '../components/sidebar';
import Languages from '../components/Dashboard/Languages';
import Progress from '../components/Dashboard/Progress';
import Chapters from '../components/Dashboard/Chapters';
import Navbar from '../components/navBar'; // Make sure this path is correct

const Dashboard = () => {
  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="main-content">
        <div className="content-container">
          <div className="rounded-white-container">
            {/* Navbar Section */}
            <div className="dashboard-navbar">
              <div className="nav-menu">
                <div className="nav-links">
                  <a href="/">Home</a>
                  <a href="/courses">Courses</a>
                  <a href="/profile">Profile</a>
                  <a href="/about">About Us</a>
                </div>
              </div>
            </div>

            {/* Languages Section - Now aligned left */}
            <div className="languages-left-container">
              <Languages />
            </div>
            
            {/* Divider */}
            <div className="divider"></div>
            
            {/* Chapters and Progress Section */}
            <div className="bottom-row">
              <Chapters />
              <Progress />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;