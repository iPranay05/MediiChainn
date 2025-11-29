// Hospital Portal - AI Agent Chat Component
'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  PaperAirplaneIcon,
  SparklesIcon,
  UserCircleIcon,
  ChartBarIcon,
  TableCellsIcon
} from '@heroicons/react/24/outline';
import { ChatMessage, DataVisualization } from '@/types/ai-agent';

interface AIAgentChatProps {
  hospitalId: string;
  conversationId?: string;
  className?: string;
}

export default function AIAgentChat({
  hospitalId,
  conversationId: initialConversationId,
  className = ''
}: AIAgentChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([
    'What are the current predictions for this week?',
    'Show me disease spike alerts',
    'What resource recommendations do you have?'
  ]);
  const [conversationId, setConversationId] = useState(initialConversationId || '');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle send message
  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: inputValue,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/hospital/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          conversationId,
          hospitalId
        })
      });

      const data = await response.json();

      if (data.success) {
        const assistantMessage: ChatMessage = {
          id: `msg-${Date.now()}-assistant`,
          role: 'assistant',
          content: data.response.content,
          timestamp: new Date(data.response.timestamp),
          attachments: data.response.attachments
        };

        setMessages(prev => [...prev, assistantMessage]);
        setSuggestedQuestions(data.response.suggestedQuestions || []);
        
        if (data.response.conversationId) {
          setConversationId(data.response.conversationId);
        }
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      const errorMessage: ChatMessage = {
        id: `msg-${Date.now()}-error`,
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  // Handle suggested question click
  const handleSuggestedQuestionClick = (question: string) => {
    setInputValue(question);
    inputRef.current?.focus();
  };

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Format timestamp
  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  // Render data visualization
  const renderVisualization = (viz: DataVisualization) => {
    switch (viz.type) {
      case 'chart':
        return (
          <div className="bg-white rounded-lg border border-gray-200 p-4 mt-2">
            <div className="flex items-center mb-2">
              <ChartBarIcon className="h-4 w-4 text-blue-600 mr-2" />
              <span className="text-sm font-medium text-gray-900">{viz.title}</span>
            </div>
            <div className="text-sm text-gray-600">
              [Chart visualization would render here]
            </div>
          </div>
        );
      case 'table':
        return (
          <div className="bg-white rounded-lg border border-gray-200 p-4 mt-2 overflow-x-auto">
            <div className="flex items-center mb-2">
              <TableCellsIcon className="h-4 w-4 text-blue-600 mr-2" />
              <span className="text-sm font-medium text-gray-900">{viz.title}</span>
            </div>
            <div className="text-sm text-gray-600">
              [Table visualization would render here]
            </div>
          </div>
        );
      case 'metric':
        return (
          <div className="bg-blue-50 rounded-lg border border-blue-200 p-3 mt-2">
            <div className="text-xs text-blue-600 font-medium">{viz.title}</div>
            <div className="text-2xl font-bold text-blue-900 mt-1">{viz.data}</div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col ${className}`}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
            <SparklesIcon className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">AI Health Assistant</h2>
            <p className="text-sm text-gray-600">
              Ask me about predictions, alerts, and recommendations
            </p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4" style={{ maxHeight: '500px' }}>
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <SparklesIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Start a Conversation</h3>
            <p className="text-gray-600 mb-4">
              Ask me anything about hospital predictions, disease alerts, or resource planning.
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`flex items-start space-x-2 max-w-3xl ${
                  message.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                }`}
              >
                {/* Avatar */}
                <div
                  className={`flex-shrink-0 ${
                    message.role === 'user'
                      ? 'bg-blue-100'
                      : 'bg-gradient-to-br from-blue-500 to-purple-600'
                  } rounded-full p-2`}
                >
                  {message.role === 'user' ? (
                    <UserCircleIcon className="h-5 w-5 text-blue-600" />
                  ) : (
                    <SparklesIcon className="h-5 w-5 text-white" />
                  )}
                </div>

                {/* Message Content */}
                <div className="flex-1">
                  <div
                    className={`rounded-lg px-4 py-3 ${
                      message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  </div>

                  {/* Attachments */}
                  {message.attachments && message.attachments.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {message.attachments.map((viz, index) => (
                        <div key={index}>{renderVisualization(viz)}</div>
                      ))}
                    </div>
                  )}

                  {/* Timestamp */}
                  <div
                    className={`text-xs text-gray-500 mt-1 ${
                      message.role === 'user' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {formatTime(message.timestamp)}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}

        {/* Typing Indicator */}
        {isTyping && (
          <div className="flex justify-start">
            <div className="flex items-start space-x-2 max-w-3xl">
              <div className="flex-shrink-0 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full p-2">
                <SparklesIcon className="h-5 w-5 text-white" />
              </div>
              <div className="bg-gray-100 rounded-lg px-4 py-3">
                <div className="flex space-x-2">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions */}
      {suggestedQuestions.length > 0 && (
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50">
          <div className="text-xs font-medium text-gray-600 mb-2">Suggested Questions:</div>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((question, index) => (
              <button
                key={index}
                onClick={() => handleSuggestedQuestionClick(question)}
                className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded-full text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="px-6 py-4 border-t border-gray-200">
        <div className="flex items-center space-x-2">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me anything about predictions, alerts, or recommendations..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isTyping}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isTyping}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <PaperAirplaneIcon className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
