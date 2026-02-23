import React from 'react';
import ReactDOM from 'react-dom/client';
// import MobileApp from './MobileApp'; // 📱 VERSION MOBILE (aperçu)
import App from './App'; // 🖥️ VERSION WEB DESKTOP
import './index.css';
import './styles/globals.css';

// 🖥️ AFFICHAGE WEB DESKTOP : Version normale de l'application
// Pour voir l'aperçu mobile, décommentez MobileApp et commentez App

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
