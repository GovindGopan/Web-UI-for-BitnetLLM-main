import React, { useState, useRef, useCallback } from 'react';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import SettingsPanel from './SettingsPanel';
import { streamCompletion } from '../services/api';
import { useSettings } from '../hooks/useSettings';

export default function ChatArea({ session, onAddMessage, onUpdateLastMessage, onUpdateSession }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [tokenStats, setTokenStats] = useState(null); // { tps, tokens }
  const [settingsOpen, setSettingsOpen] = useState(false);
  const abortControllerRef = useRef(null);
  const { settings, updateSetting, resetSettings } = useSettings();

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  // Stop generation when switching sessions or unmounting
  React.useEffect(() => {
    return () => stopGeneration();
  }, [session?.id, stopGeneration]);

  if (!session) {
    return (
      <div className="flex-1 flex items-center justify-center bg-white text-gray-400">
        <div className="text-center">
          <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <div>Select or create a chat to start</div>
        </div>
      </div>
    );
  }

  const handleSend = async (text) => {
    const userMessage = { role: 'user', content: text, timestamp: Date.now() };
    onAddMessage(session.id, userMessage);

    // Build history including the new user message
    const history = [...session.messages, userMessage].map(m => ({ role: m.role, content: m.content }));

    setIsGenerating(true);
    setTokenStats(null);
    const startTime = Date.now();

    // Add an empty placeholder assistant message we'll stream into
    const assistantMsg = { role: 'assistant', content: '', timestamp: Date.now(), streaming: true };
    onAddMessage(session.id, assistantMsg);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let accumulated = '';
    let finalTimings = null;

    try {
      const genParams = {
        n_predict: settings.n_predict,
        temperature: settings.temperature,
        top_k: settings.top_k,
        top_p: settings.top_p,
        min_p: settings.min_p,
        repeat_penalty: settings.repeat_penalty,
        stop: settings.stop,
        id_slot: session.slot_id ?? -1,
        cache_prompt: true,
      };

      for await (const chunk of streamCompletion(history, genParams, {
        apiUrl: settings.apiUrl,
        systemPrompt: settings.systemPrompt,
        controller,
      })) {
        accumulated += chunk.content;

        if (chunk.slot_id !== undefined && chunk.slot_id !== -1 && chunk.slot_id !== session.slot_id) {
          onUpdateSession(session.id, { slot_id: chunk.slot_id });
        }

        // Live-update the streaming assistant message
        onUpdateLastMessage(session.id, {
          role: 'assistant',
          content: accumulated,
          timestamp: Date.now(),
          streaming: true,
        });

        // Update token stats if timings available
        if (chunk.timings) {
          finalTimings = chunk.timings;
          const tps = chunk.timings.predicted_per_second;
          if (tps && tps > 0) {
            setTokenStats({
              tps: tps.toFixed(1),
              tokens: chunk.timings.tokens_predicted ?? 0,
            });
          }
        }
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error(error);
        accumulated = accumulated || `⚠️ ${error.message}`;
      }
    } finally {
      const generationTimeMs = Date.now() - startTime;
      // Finalize the assistant message (remove streaming flag)
      onUpdateLastMessage(session.id, {
        role: 'assistant',
        content: accumulated || '(no response)',
        timestamp: Date.now(),
        streaming: false,
        generationTimeMs,
        timings: finalTimings,
      });
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-white relative overflow-hidden">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-100 shadow-sm z-10 sticky top-0">
        <h1 className="text-xl font-medium text-gray-800 tracking-tight">Quantchat</h1>

        <div className="flex items-center gap-3">
          {/* Token stats */}
          {tokenStats && (
            <div className="text-xs text-emerald-700 font-medium flex items-center gap-1.5 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              {tokenStats.tps} tok/s · {tokenStats.tokens} tokens
            </div>
          )}

          {/* Status pill */}
          <div className="text-xs text-indigo-700 font-medium flex items-center gap-2 bg-indigo-50 px-3 py-1.5 rounded-full border border-indigo-100">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
            Local Runtime
          </div>

          {/* Settings button */}
          <button
            onClick={() => setSettingsOpen(true)}
            title="Inference settings"
            className="p-2 rounded-xl text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors border border-transparent hover:border-indigo-100"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
          </button>
        </div>
      </div>

      <MessageList messages={session.messages} isGenerating={isGenerating} />
      <ChatInput onSend={handleSend} onStop={stopGeneration} isGenerating={isGenerating} />

      <SettingsPanel
        settings={settings}
        onUpdate={updateSetting}
        onReset={resetSettings}
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
