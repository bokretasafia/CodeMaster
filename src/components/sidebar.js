// import React from 'react';
// import '../assets/styles/sidebar.css';

// const Sidebar = () => {
//   return (
//     <div className="app-container">
//       {/* Sidebar Navigation - unchanged */}
//       <div className="sidebar">
//         <div className="sidebar-header">
//           <div className="user-profile">
//             <div className="avatar">MD</div>
//             <div className="user-info">
//               <h3>Meriem Djidjeli</h3>
//               <p>User Profile</p>
//             </div>
//             <span className="dropdown-arrow">▼</span>
//           </div>
//         </div>
        
//         <nav className="sidebar-menu">
//           <ul>
//             <li className="active">
//               <span className="icon">📊</span>
//               <span className="menu-text">Profile</span>
//             </li>
//             <li>
//               <span className="icon">📈</span>
//               <span className="menu-text">Dashboard</span>
//             </li>
//             <li>
//               <span className="icon">⚙️</span>
//               <span className="menu-text">Settings</span>
//             </li>
//           </ul>
          
//           <div className="menu-footer">
//             <li className="logout-item">
//               <span className="icon">🚪</span>
//               <span className="menu-text">Log out</span>
//             </li>
//           </div>
//         </nav>
//       </div>

//       {/* Empty white container ready for your content */}
//       <div className="main-content">
//         <div className="content-container">
//           <div className="rounded-white-container">
//             {/* Empty container - add your content here */}
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Sidebar;



import React from 'react';
import '../assets/styles/sidebar.css';

const Sidebar = () => {
  return (
    <div className="app-container">
      {/* Sidebar Navigation - unchanged */}
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="user-profile">
            <div className="avatar">MD</div>
            <div className="user-info">
              <h3>Meriem Djidjeli</h3>
              <p>User Profile</p>
            </div>
            <span className="dropdown-arrow">▼</span>
          </div>
        </div>
        
        <nav className="sidebar-menu">
          <ul>
            <li className="active">
              <span className="icon">📊</span>
              <span className="menu-text">Profile</span>
            </li>
            <li>
              <span className="icon">📈</span>
              <span className="menu-text">Dashboard</span>
            </li>
            <li>
              <span className="icon">⚙️</span>
              <span className="menu-text">Settings</span>
            </li>
          </ul>
          
          <div className="menu-footer">
            <li className="logout-item">
              <span className="icon">🚪</span>
              <span className="menu-text">Log out</span>
            </li>
          </div>
        </nav>
      </div>

      {/* Empty white container ready for your content */}
  
    </div>
  );
};

export default Sidebar;