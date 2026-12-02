import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, RotateCcw, Trophy, Star, Heart, Brain, Zap } from 'lucide-react';
import quizData from '../data/quizData.json';

const HealthQuiz = () => {
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showExplanation, setShowExplanation] = useState(false);

  useEffect(() => {
    loadQuizData();
  }, []);

  const loadQuizData = async () => {
    try {
      // Load from imported JSON file (bundled with app)
      setQuestions(quizData);
    } catch (error) {
      console.error('Error loading quiz data:', error);
      // Fallback data if JSON file is not accessible
      const fallbackData = [
        {
          id: 1,
          question: "மலேரியாவைத் தடுப்பதற்கான சிறந்த வழி எது?",
          options: ["கொசு வலை பயன்படுத்துதல்", "அதிக தண்ணீர் குடித்தல்", "தொடர்ந்து பால் குடித்தல்"],
          answer: "கொசு வலை பயன்படுத்துதல்",
          explanation: "மலேரியா கொசுவால் பரவுகிறது, எனவே கொசு வலை பயன்படுத்துவது சிறந்த தடுப்பு முறை."
        }
      ];
      setQuestions(fallbackData);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerSelect = (answer) => {
    if (showResult) return;
    
    setSelectedAnswer(answer);
    const correct = answer === questions[currentQuestionIndex].answer;
    setIsCorrect(correct);
    setShowResult(true);
    setShowExplanation(true);
    
    if (correct) {
      setScore(prev => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer('');
      setShowResult(false);
      setIsCorrect(false);
      setShowExplanation(false);
    } else {
      setQuizCompleted(true);
    }
  };

  const handlePlayAgain = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswer('');
    setShowResult(false);
    setIsCorrect(false);
    setScore(0);
    setQuizCompleted(false);
    setShowExplanation(false);
  };

  const getMotivationalMessage = () => {
    const percentage = (score / questions.length) * 100;
    if (percentage >= 80) {
      return {
        message: "அருமையான அறிவு! நீங்கள் ஆரோக்கிய முன்னோடி 🚀",
        icon: <Trophy className="w-8 h-8 text-yellow-500" />,
        color: "text-green-600"
      };
    } else if (percentage >= 60) {
      return {
        message: "நல்ல முயற்சி! இன்னும் சிறிது கற்றுக்கொள்ளுங்கள் 💪",
        icon: <Star className="w-8 h-8 text-blue-500" />,
        color: "text-blue-600"
      };
    } else {
      return {
        message: "கவலைப்பட வேண்டாம், தொடர்ந்து கற்றுக்கொள்ளுங்கள் 🌱",
        icon: <Heart className="w-8 h-8 text-pink-500" />,
        color: "text-pink-600"
      };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">வினாடி வினா தயாராகிறது...</p>
        </div>
      </div>
    );
  }

  if (quizCompleted) {
    const motivation = getMotivationalMessage();
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <Brain className="w-8 h-8 text-blue-600 mr-3" />
              <h1 className="text-3xl md:text-4xl font-bold text-gray-800">
                விளையாட்டு வடிவ ஆரோக்கிய விழிப்புணர்வு
              </h1>
            </div>
            <p className="text-gray-600 text-lg">Gamified Health Awareness Quiz</p>
          </div>

          {/* Results Card */}
          <div className="bg-white rounded-xl shadow-lg p-8 text-center">
            <div className="mb-6">
              {motivation.icon}
            </div>
            
            <h2 className="text-2xl font-bold text-gray-800 mb-4">வினாடி வினா முடிந்தது!</h2>
            
            <div className="bg-blue-50 rounded-lg p-6 mb-6">
              <p className="text-xl font-semibold text-gray-700 mb-2">
                நீங்கள் {questions.length} இல் {score} சரியான பதில்கள் அளித்துள்ளீர்கள்!
              </p>
              <div className="w-full bg-gray-200 rounded-full h-4 mb-2">
                <div 
                  className="bg-gradient-to-r from-green-400 to-blue-500 h-4 rounded-full transition-all duration-500"
                  style={{ width: `${(score / questions.length) * 100}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-600">
                {Math.round((score / questions.length) * 100)}% சரியான பதில்கள்
              </p>
            </div>

            <p className={`text-lg font-medium mb-6 ${motivation.color}`}>
              {motivation.message}
            </p>

            <button
              onClick={handlePlayAgain}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 rounded-lg font-medium transition-all duration-200 flex items-center space-x-2 mx-auto"
            >
              <RotateCcw className="w-5 h-5" />
              <span>மீண்டும் விளையாடு</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Brain className="w-8 h-8 text-blue-600 mr-3" />
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800">
              விளையாட்டு வடிவ ஆரோக்கிய விழிப்புணர்வு
            </h1>
          </div>
          <p className="text-gray-600 text-lg">Gamified Health Awareness Quiz</p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-600">
              வினா {currentQuestionIndex + 1} / {questions.length}
            </span>
            <span className="text-sm font-medium text-gray-600">
              {score} சரியான பதில்கள்
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div 
              className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="mb-6">
            <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-4">
              {currentQuestion.question}
            </h2>
          </div>

          {/* Options */}
          <div className="space-y-3 mb-6">
            {currentQuestion.options.map((option, index) => {
              let buttonClass = "w-full p-4 text-left rounded-lg border-2 transition-all duration-200 ";
              
              if (showResult) {
                if (option === currentQuestion.answer) {
                  buttonClass += "border-green-500 bg-green-50 text-green-800";
                } else if (option === selectedAnswer && !isCorrect) {
                  buttonClass += "border-red-500 bg-red-50 text-red-800";
                } else {
                  buttonClass += "border-gray-200 bg-gray-50 text-gray-600";
                }
              } else {
                buttonClass += "border-gray-300 hover:border-blue-400 hover:bg-blue-50 text-gray-700";
              }

              return (
                <button
                  key={index}
                  onClick={() => handleAnswerSelect(option)}
                  className={buttonClass}
                  disabled={showResult}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{option}</span>
                    {showResult && option === currentQuestion.answer && (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    )}
                    {showResult && option === selectedAnswer && !isCorrect && (
                      <XCircle className="w-5 h-5 text-red-600" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Result Message */}
          {showResult && (
            <div className={`p-4 rounded-lg mb-6 ${
              isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
            }`}>
              <div className="flex items-center space-x-2">
                {isCorrect ? (
                  <CheckCircle className="w-6 h-6 text-green-600" />
                ) : (
                  <XCircle className="w-6 h-6 text-red-600" />
                )}
                <p className={`font-medium ${
                  isCorrect ? 'text-green-800' : 'text-red-800'
                }`}>
                  {isCorrect ? 'சரியான பதில்! அருமை 👏' : 'தவறான பதில். மீண்டும் முயற்சிக்கவும்.'}
                </p>
              </div>
            </div>
          )}

          {/* Explanation */}
          {showExplanation && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-start space-x-2">
                <Zap className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-blue-800 mb-1">விளக்கம்:</h4>
                  <p className="text-blue-700 text-sm">{currentQuestion.explanation}</p>
                </div>
              </div>
            </div>
          )}

          {/* Next Button */}
          {showResult && (
            <div className="text-center">
              <button
                onClick={handleNextQuestion}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 rounded-lg font-medium transition-all duration-200"
              >
                {currentQuestionIndex < questions.length - 1 ? 'அடுத்த வினா' : 'முடிவுகளை பார்க்க'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HealthQuiz;

