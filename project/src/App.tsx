import React, { useState } from 'react';
import HealthRemediesPage from './components/HealthRemediesPage';
import FeedbackPage from './components/FeedbackPage';
import HealthQuiz from './components/HealthQuiz';
import { Brain, Stethoscope, Home } from 'lucide-react';

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [feedbackDisease, setFeedbackDisease] = useState('');

  const renderPage = () => {
    switch (currentPage) {
      case 'quiz':
        return <HealthQuiz />;
      case 'feedback':
        return (
          <FeedbackPage
            initialDisease={feedbackDisease}
            onBack={() => setCurrentPage('home')}
          />
        );
      case 'home':
      default:
        return (
          <HealthRemediesPage
            onFeedbackRequest={(diseaseName) => {
              setFeedbackDisease(diseaseName);
              setCurrentPage('feedback');
            }}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Header */}
      <nav className="bg-white shadow-md border-b-4 border-green-500">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Stethoscope className="w-8 h-8 text-green-600" />
              <h1 className="text-2xl font-bold text-gray-800">
                கிராமப்புற சுகாதார வழிகாட்டி
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setCurrentPage('home')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                  currentPage === 'home'
                    ? 'bg-green-600 text-white'
                    : 'text-gray-600 hover:bg-green-50 hover:text-green-600'
                }`}
              >
                <Home className="w-5 h-5" />
                <span>முகப்பு</span>
              </button>
              
              <button
                onClick={() => setCurrentPage('quiz')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                  currentPage === 'quiz'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-blue-50 hover:text-blue-600'
                }`}
              >
                <Brain className="w-5 h-5" />
                <span>விழிப்புணர்வு வினாடி வினா</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main>
        {renderPage()}
      </main>
    </div>
  );
}

export default App;