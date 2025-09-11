'use client';

import { useEffect } from 'react';
import { useRecorderStore } from '../lib/store';

export default function InteractionRecorder() {
  const { addStep, currentUrl } = useRecorderStore();

  useEffect(() => {
    // Listen for messages from iframe
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'INTERACTION_RECORDED') {
        const { interactionType, details } = event.data;
        
        let description = '';
        switch (interactionType) {
          case 'click':
            description = `Clicked ${details.tagName}${details.text ? ` with text "${details.text}"` : ''}`;
            break;
          case 'input':
            description = `Typed "${details.value}" into ${details.tagName}`;
            break;
          case 'navigate':
            description = `Navigated to ${details.url}`;
            break;
          default:
            description = `${interactionType} interaction`;
        }

        addStep({
          type: interactionType,
          selector: details.selector,
          text: details.text,
          value: details.value,
          url: details.url,
          x: details.x,
          y: details.y,
          description,
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [addStep]);

  return (
    <div className="h-full bg-white">
      <iframe
        id="target-iframe"
        src={`/api/proxy?url=${encodeURIComponent(currentUrl)}`}
        className="w-full h-full border-0"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-navigation"
      />
    </div>
  );
}