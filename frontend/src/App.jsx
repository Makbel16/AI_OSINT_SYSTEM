import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useTheme } from './context/ThemeContext'

// Layout Components
import Navbar from './components/Layout/Navbar'
import Sidebar from './components/Layout/Sidebar'
import Footer from './components/Layout/Footer'

// Pages
import Dashboard from './pages/Dashboard'
import NewsFeed from './pages/NewsFeed'
import SentimentAnalysis from './pages/SentimentAnalysis'
import RAGSearch from './pages/RAGSearch'
import Analytics from './pages/Analytics'
import Settings from './pages/Settings'

// Styles
import './App.css'

function App() {
  const { darkMode } = useTheme()

  return (
    <div className={`app ${darkMode ? 'dark' : 'light'}`}>
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: darkMode ? '#333' : '#fff',
            color: darkMode ? '#fff' : '#333',
          },
        }}
      />
      
      <Navbar />
      
      <div className="main-container">
        <Sidebar />
        
        <main className="content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/news" element={<NewsFeed />} />
            <Route path="/sentiment" element={<SentimentAnalysis />} />
            <Route path="/sentiment/articles" element={<SentimentAnalysis />} />
            <Route path="/sentiment/sources" element={<SentimentAnalysis />} />
            {/* RAG Search routes */}
            <Route path="/search" element={<RAGSearch />} />
            <Route path="/search/similar" element={<RAGSearch />} />
            <Route path="/search/generate" element={<RAGSearch />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
      
      <Footer />
    </div>
  )
}

export default App