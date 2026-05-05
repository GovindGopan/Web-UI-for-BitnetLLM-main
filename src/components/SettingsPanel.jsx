import React, { useState, useEffect } from 'react';
import { fetchModelInfo } from '../services/api';

function SliderRow({ label, value, min, max, step, settingKey, onUpdate, format }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</label>
        <span className="text-sm font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md min-w-[48px] text-center">
          {format ? format(value) : value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onUpdate(settingKey, parseFloat(e.target.value))}
        className="w-full h-1.5 appearance-none rounded-full cursor-pointer accent-indigo-600"
        style={{ background: `linear-gradient(to right, #4f46e5 ${((value - min) / (max - min)) * 100}%, #e5e7eb ${((value - min) / (max - min)) * 100}%)` }}
      />
    </div>
  );
}

export default function SettingsPanel({ settings, onUpdate, onReset, isOpen, onClose }) {
  const [modelInfo, setModelInfo] = useState(null);
  const [modelInfoError, setModelInfoError] = useState(null);
  const [loadingInfo, setLoadingInfo] = useState(false);

  const fetchInfo = async () => {
    setLoadingInfo(true);
    setModelInfoError(null);
    try {
      const info = await fetchModelInfo(settings.apiUrl);
      setModelInfo(info);
    } catch (e) {
      setModelInfoError(e.message);
    } finally {
      setLoadingInfo(false);
    }
  };

  // Fetch model info when panel opens
  useEffect(() => {
    if (isOpen) fetchInfo();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed top-0 right-0 h-full w-80 z-50 bg-white shadow-2xl flex flex-col border-l border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
            <span className="font-semibold tracking-tight">Inference Settings</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/20 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">

          {/* Server */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Server</h3>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">API URL</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={settings.apiUrl}
                  onChange={e => onUpdate('apiUrl', e.target.value)}
                  className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent bg-gray-50"
                  placeholder="http://localhost:8080"
                />
                <button
                  onClick={fetchInfo}
                  disabled={loadingInfo}
                  title="Test connection & fetch model info"
                  className="px-3 py-2 bg-indigo-600 text-white text-xs rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 shrink-0"
                >
                  {loadingInfo ? (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Model info card */}
            {modelInfoError && (
              <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                ⚠️ {modelInfoError}
              </div>
            )}
            {modelInfo && (
              <div className="text-xs bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 space-y-1">
                {modelInfo.model && <div><span className="font-semibold text-indigo-700">Model:</span> <span className="text-gray-600">{modelInfo.model}</span></div>}
                {modelInfo.n_ctx && <div><span className="font-semibold text-indigo-700">Context:</span> <span className="text-gray-600">{modelInfo.n_ctx} tokens</span></div>}
                {modelInfo.n_batch && <div><span className="font-semibold text-indigo-700">Batch:</span> <span className="text-gray-600">{modelInfo.n_batch}</span></div>}
              </div>
            )}
          </section>

          {/* System Prompt */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">System Prompt</h3>
            <textarea
              rows={4}
              value={settings.systemPrompt}
              onChange={e => onUpdate('systemPrompt', e.target.value)}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent bg-gray-50 resize-none leading-relaxed"
              placeholder="You are a helpful assistant..."
            />
          </section>

          {/* Generation params */}
          <section className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Generation</h3>
            <SliderRow
              label="Max Tokens"
              value={settings.n_predict}
              min={64}
              max={4096}
              step={64}
              settingKey="n_predict"
              onUpdate={onUpdate}
            />
            <SliderRow
              label="Temperature"
              value={settings.temperature}
              min={0}
              max={2}
              step={0.05}
              settingKey="temperature"
              onUpdate={onUpdate}
              format={v => v.toFixed(2)}
            />
            <SliderRow
              label="Top-P"
              value={settings.top_p}
              min={0}
              max={1}
              step={0.01}
              settingKey="top_p"
              onUpdate={onUpdate}
              format={v => v.toFixed(2)}
            />
            <SliderRow
              label="Top-K"
              value={settings.top_k}
              min={1}
              max={200}
              step={1}
              settingKey="top_k"
              onUpdate={onUpdate}
            />
            <SliderRow
              label="Min-P"
              value={settings.min_p}
              min={0}
              max={1}
              step={0.01}
              settingKey="min_p"
              onUpdate={onUpdate}
              format={v => v.toFixed(2)}
            />
            <SliderRow
              label="Repeat Penalty"
              value={settings.repeat_penalty}
              min={1}
              max={2}
              step={0.01}
              settingKey="repeat_penalty"
              onUpdate={onUpdate}
              format={v => v.toFixed(2)}
            />
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 shrink-0">
          <button
            onClick={onReset}
            className="w-full py-2 text-sm text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-gray-700 transition-colors"
          >
            Reset to Defaults
          </button>
        </div>
      </div>
    </>
  );
}
