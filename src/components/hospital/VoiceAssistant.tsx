'use client';

import React, { useState, useEffect } from 'react';
import { MicrophoneIcon, StopIcon } from '@heroicons/react/24/outline';

interface VoiceCommand {
  command: string;
  action: string;
  confidence: number;
}

export default function VoiceAssistant() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lastCommand, setLastCommand] = useState<VoiceCommand | null>(null);

  const startListening = () => {
    setIsListening(true);
    // Voice recognition logic would go here
    console.log('🎤 Voice Assistant activated');
  };

  const stopListening = () => {
    setIsListening(false);
    console.log('🔇 Voice Assistant deactivated');
  };

  const mockCommands = [
    "Show dengue fever protocols",
    "Alert ICU about incoming patient",
    "Order 50 units of platelets",
    "Schedule emergency meeting",
    "Generate outbreak report"
  ];

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-blue-500">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          🎤 AI Voice Assistant
        </h3>
        <button
          onClick={isListening ? stopListening : startListening}
          className={`p-3 rounded-full ${
            isListening 
              ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
              : 'bg-blue-500 hover:bg-blue-600'
          } text-white transition-all duration-200`}
        >
          {isListening ? (
            <StopIcon className="h-6 w-6" />
          ) : (
            <MicrophoneIcon className="h-6 w-6" />
          )}
        </button>
      </div>

      {isListening && (
        <div className="mb-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-700">
            🎯 Listening... Say commands like:
          </p>
          <ul className="mt-2 text-xs text-blue-600">
            {mockCommands.slice(0, 3).map((cmd, idx) => (
              <li key={idx} className="flex items-center">
                <span className="w-2 h-2 bg-blue-400 rounded-full mr-2"></span>
                "{cmd}"
              </li>
            ))}
          </ul>
        </div>
      )}

      {lastCommand && (
        <div className="p-3 bg-green-50 rounded-lg border border-green-200">
          <p className="text-sm font-medium text-green-800">
            ✅ Command Executed: {lastCommand.action}
          </p>
          <p className="text-xs text-green-600">
            Confidence: {lastCommand.confidence}%
          </p>
        </div>
      )}

      <div className="mt-4 text-xs text-gray-500">
        💡 Try: "Show me dengue protocols" or "Alert emergency team"
      </div>
    </div>
  );
}