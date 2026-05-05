import React, { useState, useRef } from 'react';

export default function ChatInput({ onSend, onStop, isGenerating }) {
  const [text, setText] = useState('');
  const textareaRef = useRef(null);

  const handleSend = () => {
    if (text.trim() && !isGenerating) {
      onSend(text.trim());
      setText('');
      if (textareaRef.current) {
         textareaRef.current.style.height = 'inherit';
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleChange = (e) => {
    setText(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'inherit';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  };

  return (
    <div className="p-4 bg-white border-t border-gray-200">
      <div className="max-w-4xl mx-auto relative flex items-end gap-2 bg-gray-50 border border-gray-300 rounded-xl p-2 shadow-sm focus-within:ring-2 focus-within:ring-blue-100 focus-within:border-blue-400 transition-all">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Message local model..."
          className="flex-1 max-h-[200px] min-h-[24px] bg-transparent resize-none outline-none py-1.5 px-3 text-gray-800 placeholder-gray-400"
          rows={1}
          disabled={isGenerating}
        />
        {isGenerating ? (
          <button
            onClick={onStop}
            className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition-colors flex shrink-0 shadow-sm"
            title="Stop generating"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!text.trim()}
            className={`p-2 rounded-lg transition-colors flex shrink-0 ${
              text.trim()
                ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        )}
      </div>
      <div className="text-center mt-3 text-xs text-gray-400">
        Local LLM inference runs entirely on your machine.
      </div>
    </div>
  );
}
