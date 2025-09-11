'use client';

import { useRecorderStore } from '../lib/store';

export default function TestControlPanel() {
  const {
    isRecording,
    isReplaying,
    steps,
    currentUrl,
    setRecording,
    setReplaying,
    clearSteps,
    setCurrentUrl,
  } = useRecorderStore();

  const handleStartRecording = () => {
    setRecording(true);
    // Send message to iframe to start recording
    const iframe = document.getElementById('target-iframe') as HTMLIFrameElement;
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage({ type: 'START_RECORDING' }, '*');
    }
  };

  const handleStopRecording = () => {
    setRecording(false);
    // Send message to iframe to stop recording
    const iframe = document.getElementById('target-iframe') as HTMLIFrameElement;
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage({ type: 'STOP_RECORDING' }, '*');
    }
  };

  const handleRunTest = async () => {
    if (steps.length === 0) return;
    
    setReplaying(true);
    const iframe = document.getElementById('target-iframe') as HTMLIFrameElement;
    
    if (iframe?.contentWindow) {
      for (const step of steps) {
        iframe.contentWindow.postMessage({ 
          type: 'REPLAY_STEP', 
          step 
        }, '*');
        
        // Wait between steps
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    setReplaying(false);
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentUrl(e.target.value);
  };

  const handleLoadUrl = () => {
    const iframe = document.getElementById('target-iframe') as HTMLIFrameElement;
    if (iframe) {
      iframe.src = `/api/proxy?url=${encodeURIComponent(currentUrl)}`;
    }
  };

  return (
    <div className="h-full bg-gray-50 p-4 border-r border-gray-200">
      <h2 className="text-xl font-bold text-gray-800 mb-4">Test Control & Monitor</h2>
      
      {/* URL Input */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Target URL
        </label>
        <div className="flex gap-2">
          <input
            type="url"
            value={currentUrl}
            onChange={handleUrlChange}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            placeholder="https://example.com"
          />
          <button
            onClick={handleLoadUrl}
            className="px-3 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm"
          >
            Load
          </button>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="space-y-2 mb-6">
        <button
          onClick={isRecording ? handleStopRecording : handleStartRecording}
          className={`w-full px-4 py-2 rounded-md font-medium ${
            isRecording
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-green-600 hover:bg-green-700 text-white'
          }`}
        >
          {isRecording ? 'Stop Recording' : 'Start Recording'}
        </button>
        
        <button
          onClick={clearSteps}
          className="w-full px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 font-medium"
        >
          Create New Test
        </button>
        
        <button
          onClick={handleRunTest}
          disabled={steps.length === 0 || isReplaying}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {isReplaying ? 'Running Test...' : 'Run Test'}
        </button>
      </div>

      {/* Recording Status */}
      <div className="mb-4">
        <div className={`inline-flex items-center px-2 py-1 rounded text-sm font-medium ${
          isRecording 
            ? 'bg-red-100 text-red-800' 
            : 'bg-gray-100 text-gray-800'
        }`}>
          <div className={`w-2 h-2 rounded-full mr-2 ${
            isRecording ? 'bg-red-500 animate-pulse' : 'bg-gray-400'
          }`}></div>
          {isRecording ? 'Recording' : 'Not Recording'}
        </div>
      </div>

      {/* Steps List */}
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-3">
          Recorded Steps ({steps.length})
        </h3>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {steps.length === 0 ? (
            <p className="text-gray-500 text-sm italic">No steps recorded yet</p>
          ) : (
            steps.map((step, index) => (
              <div
                key={step.id}
                className="p-3 bg-white rounded-md border border-gray-200 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">
                      {index + 1}. {step.description}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {step.type} • {new Date(step.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                  <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                    step.type === 'click' ? 'bg-blue-100 text-blue-800' :
                    step.type === 'input' ? 'bg-green-100 text-green-800' :
                    step.type === 'navigate' ? 'bg-purple-100 text-purple-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {step.type}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}