import TestControlPanel from './components/TestControlPanel';
import InteractionRecorder from './components/InteractionRecorder';

export default function Home() {
  return (
    <div className="h-screen flex bg-gray-100">
      <div className="w-[30%] h-full">
        <TestControlPanel />
      </div>
      <div className="w-[70%] h-full">
        <InteractionRecorder />
      </div>
    </div>
  );
}