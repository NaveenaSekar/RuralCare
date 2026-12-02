import React, { useEffect, useCallback } from 'react';

interface ChatBotButtonProps {
  chatbotUrl?: string;
}

const ChatBotButton: React.FC<ChatBotButtonProps> = ({ 
  chatbotUrl = import.meta.env.VITE_CHATBOT_URL || 'http://localhost:8501' 
}) => {
  const handleChatBotClick = useCallback(() => {
    window.open(chatbotUrl, '_blank', 'noopener,noreferrer');
  }, [chatbotUrl]);

  // Auto-open chatbot if URL parameter is present
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const shouldOpenChatbot = urlParams.get('openChatbot') === 'true';
    
    if (shouldOpenChatbot) {
      // Small delay to ensure page is loaded
      const timer = setTimeout(() => {
        handleChatBotClick();
        // Remove the parameter from URL after opening
        const newUrl = window.location.pathname;
        window.history.replaceState({}, '', newUrl);
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [handleChatBotClick]);

  return (
    <button
      onClick={handleChatBotClick}
      className="fixed bottom-6 right-6 z-50 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 font-medium text-sm md:text-base flex items-center space-x-2 group"
      aria-label="Open chatbot in new tab"
    >
      <span className="text-lg">💬</span>
      <span className="hidden sm:inline">பாட்டுடன் உரையாட</span>
      <span className="sm:hidden">💬</span>
      <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
    </button>
  );
};

export default ChatBotButton;


