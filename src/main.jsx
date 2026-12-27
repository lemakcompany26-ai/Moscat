
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import AndroidBackButton from "./components/AndroidBackButton";
import App from './App';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <>
  <AndroidBackButton />

  {/* Keep all your existing routes here unchanged */}
</>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
