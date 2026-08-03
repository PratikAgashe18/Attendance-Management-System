import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { ThemeProvider } from './context/ThemeContext'
import { CaptchaProvider } from './context/CaptchaContext'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <CaptchaProvider>
        <App />
      </CaptchaProvider>
    </ThemeProvider>
  </React.StrictMode>,
)
