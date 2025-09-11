import { create } from 'zustand';

export interface InteractionStep {
  id: string;
  type: 'click' | 'input' | 'navigate' | 'scroll';
  timestamp: number;
  selector?: string;
  text?: string;
  value?: string;
  url?: string;
  x?: number;
  y?: number;
  description: string;
}

interface RecorderState {
  isRecording: boolean;
  isReplaying: boolean;
  steps: InteractionStep[];
  currentUrl: string;
  setRecording: (recording: boolean) => void;
  setReplaying: (replaying: boolean) => void;
  addStep: (step: Omit<InteractionStep, 'id' | 'timestamp'>) => void;
  clearSteps: () => void;
  setCurrentUrl: (url: string) => void;
}

export const useRecorderStore = create<RecorderState>((set, get) => ({
  isRecording: false,
  isReplaying: false,
  steps: [],
  currentUrl: 'https://example.com',
  
  setRecording: (recording) => set({ isRecording: recording }),
  setReplaying: (replaying) => set({ isReplaying: replaying }),
  
  addStep: (stepData) => {
    const step: InteractionStep = {
      ...stepData,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
    };
    set((state) => ({ steps: [...state.steps, step] }));
  },
  
  clearSteps: () => set({ steps: [] }),
  setCurrentUrl: (url) => set({ currentUrl: url }),
}));