import React, { useEffect, useRef, useState } from 'react';
import PageHeader from './PageHeader';
import StatusBanner from './StatusBanner';
import { recordActivity } from '../lib/progress';

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionError extends Event {
  error: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionError) => any) | null;
  onend: ((this: SpeechRecognition, ev: Event) => any) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

interface StoryPrompt {
  id: string;
  prompt: string;
  readingLevel: string;
  topic: string;
  goal: string;
}

const READING_LEVELS = [
  { id: 'beginner', label: 'Beginner', description: 'Short sentences and familiar words' },
  { id: 'intermediate', label: 'Intermediate', description: 'A paragraph with a clear beginning and end' },
  { id: 'advanced', label: 'Advanced', description: 'A longer piece with reasons or opinions' },
];

const TOPICS = ['animals', 'space', 'ocean', 'nature', 'sports', 'music', 'art', 'food', 'travel', 'weather', 'school', 'family'];

const PROMPTS: Record<string, Record<string, string[]>> = {
  animals: {
    beginner: ['Write about a pet that loses a toy and finds it again.', 'Tell how a bird builds a nest near your home.'],
    intermediate: ['Write a story about an animal that helps a lost traveler.', 'Describe a day in the life of a city dog and a farm dog.'],
    advanced: ['Argue whether wild animals should live in cities, using one example.', 'Write a scene where two animals must share a scarce resource.'],
  },
  space: {
    beginner: ['Write about a trip to the moon with a friend.', 'Describe what you would pack for a rocket ride.'],
    intermediate: ['Tell the story of a young astronaut’s first mission.', 'Write about a message found on a distant planet.'],
    advanced: ['Should people live on Mars? Give two reasons for your view.', 'Write a scene about a crew that must repair a ship far from Earth.'],
  },
  ocean: {
    beginner: ['Write about a fish that explores a coral reef.', 'Describe a day at the beach from start to finish.'],
    intermediate: ['Tell how a dolphin helps clean a polluted bay.', 'Write about a lighthouse keeper during a storm.'],
    advanced: ['Explain why ocean habitats need protection, with one example.', 'Write a scene about scientists discovering a new deep-sea animal.'],
  },
  nature: {
    beginner: ['Write about planting a seed and watching it grow.', 'Describe your favorite tree in each season.'],
    intermediate: ['Tell a story about hikers who get lost and find their way.', 'Write about a park after a big rainstorm.'],
    advanced: ['Should a town cut down a forest to build houses? Explain.', 'Write about how one community restored a damaged habitat.'],
  },
  sports: {
    beginner: ['Write about learning a new game with a friend.', 'Describe a race from the starting line to the finish.'],
    intermediate: ['Tell how a team practices after a tough loss.', 'Write about a coach who helps a nervous player.'],
    advanced: ['Is winning more important than fair play? Defend your view.', 'Write a scene about an athlete deciding whether to speak up for a teammate.'],
  },
  music: {
    beginner: ['Write about the first time you heard a favorite song.', 'Describe a classroom concert.'],
    intermediate: ['Tell how two friends start a small band.', 'Write about someone who practices until a hard song feels easy.'],
    advanced: ['How can music change a community? Use one example.', 'Write a review of a performance and explain what made it powerful.'],
  },
  art: {
    beginner: ['Write about drawing a picture for someone you care about.', 'Describe the colors in a painting you like.'],
    intermediate: ['Tell the story of a mural that changes a neighborhood.', 'Write about an art class where a mistake becomes useful.'],
    advanced: ['Should public art be chosen by artists or by the community?', 'Write about a piece of art that asks a hard question.'],
  },
  food: {
    beginner: ['Write about cooking a simple meal with family.', 'Describe your favorite snack and when you eat it.'],
    intermediate: ['Tell how a new student shares a family recipe.', 'Write about a garden that feeds a school lunch.'],
    advanced: ['Should schools change lunch menus to reduce waste? Explain.', 'Write about a chef who must cook for guests with different needs.'],
  },
  travel: {
    beginner: ['Write about a trip to a new place.', 'Describe packing a bag for a weekend visit.'],
    intermediate: ['Tell how a traveler gets lost and asks for help.', 'Write about visiting relatives in another city.'],
    advanced: ['What makes travel meaningful besides seeing sights?', 'Write a scene about two travelers who disagree on how to explore a town.'],
  },
  weather: {
    beginner: ['Write about a snow day or a rainy afternoon.', 'Describe what you do when the weather suddenly changes.'],
    intermediate: ['Tell how a town prepares for a big storm.', 'Write about a farmer watching the sky for rain.'],
    advanced: ['How should communities prepare for extreme weather?', 'Write about a weather reporter explaining a dangerous forecast.'],
  },
  school: {
    beginner: ['Write about the first day in a new class.', 'Describe a classroom job you like to do.'],
    intermediate: ['Tell how classmates solve a problem together.', 'Write about a project that does not go as planned.'],
    advanced: ['Should homework be shorter? Give reasons for your view.', 'Write about a student who helps change a school rule.'],
  },
  family: {
    beginner: ['Write about a family meal or celebration.', 'Describe a chore you do at home.'],
    intermediate: ['Tell how siblings solve a disagreement.', 'Write about visiting a grandparent or family friend.'],
    advanced: ['What makes a family tradition worth keeping?', 'Write a scene about a family making a hard decision together.'],
  },
};

const StoryPromptGenerator: React.FC = () => {
  const [selectedLevel, setSelectedLevel] = useState('beginner');
  const [selectedTopic, setSelectedTopic] = useState('animals');
  const [currentPrompt, setCurrentPrompt] = useState<StoryPrompt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused' | 'review'>('idle');
  const [transcript, setTranscript] = useState('');
  const [speechScore, setSpeechScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const transcriptRef = useRef('');
  const recordingStateRef = useRef(recordingState);

  recordingStateRef.current = recordingState;

  const speechSupported = typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const stopRecognition = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Recognition may already be stopped.
    }
  };

  const setupRecognition = () => {
    if (!speechSupported) return;
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const pieces = Array.from(event.results).map((result) => result[0].transcript);
      const next = pieces.join(' ').trim();
      transcriptRef.current = next;
      setTranscript(next);
    };
    recognition.onerror = (event: SpeechRecognitionError) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      setError('Speech recognition had a problem. You can still type or try again.');
      setRecordingState('idle');
    };
    recognition.onend = () => {
      if (recordingStateRef.current === 'recording') {
        try {
          recognition.start();
        } catch {
          setRecordingState('paused');
        }
      }
    };
    recognitionRef.current = recognition;
  };

  useEffect(() => {
    setupRecognition();
    return () => {
      stopRecognition();
      window.speechSynthesis.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generatePrompt = () => {
    const options = PROMPTS[selectedTopic]?.[selectedLevel];
    if (!options?.length) {
      setError('Choose a level and topic first.');
      return;
    }
    const prompt = options[Math.floor(Math.random() * options.length)];
    const goal = selectedLevel === 'beginner'
      ? 'Write or say 3 to 5 short sentences.'
      : selectedLevel === 'intermediate'
        ? 'Write or say a short paragraph with a beginning, middle, and end.'
        : 'Write or say a developed response with reasons or details.';
    setCurrentPrompt({
      id: Date.now().toString(),
      prompt,
      readingLevel: selectedLevel,
      topic: selectedTopic,
      goal,
    });
    recordActivity({
      kind: 'story',
      title: 'Story prompt generated',
      detail: `${selectedLevel} · ${selectedTopic}`,
    });
    setError(null);
    setTranscript('');
    transcriptRef.current = '';
    setSpeechScore(null);
    setFeedback('');
    setRecordingState('idle');
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  const handleReadAloud = () => {
    if (!currentPrompt) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(currentPrompt.prompt);
    utterance.rate = 0.92;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => {
      setIsSpeaking(false);
      setError('This browser could not read the prompt aloud.');
    };
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const startRecording = () => {
    if (!speechSupported) {
      setError('Speech recognition is not supported in this browser. You can still read the prompt and write a response.');
      return;
    }
    if (!recognitionRef.current) setupRecognition();
    try {
      recognitionRef.current?.start();
      setRecordingState('recording');
      setError(null);
    } catch {
      setError('Could not start the microphone. Check browser permissions and try again.');
    }
  };

  const pauseRecording = () => {
    stopRecognition();
    setRecordingState('paused');
  };

  const finishRecording = () => {
    stopRecognition();
    const spoken = transcriptRef.current.trim();
    if (!spoken) {
      setError('No speech was captured. Try recording again.');
      setRecordingState('idle');
      return;
    }
    setRecordingState('review');
    const words = spoken.split(/\s+/).filter(Boolean);
    const score = Math.min(100, 40 + words.length * 6);
    setSpeechScore(score);
    setFeedback(words.length >= 8
      ? 'Good effort. You gave a complete spoken response.'
      : 'Try adding one more sentence so your idea feels finished.');
    if (currentPrompt) {
      recordActivity({
        kind: 'story',
        title: 'Story prompt practice',
        detail: `${currentPrompt.readingLevel} · ${currentPrompt.topic}`,
        score,
      });
    }
  };

  return (
    <div className="page-wrap py-8 sm:py-12">
      <PageHeader
        eyebrow="Writing and speaking"
        title="Story Prompt Generator"
        description="Choose a level and topic, hear the prompt, then practice saying or planning your response."
      />

      <div className="card p-5 sm:p-6">
        <h2 className="text-lg font-bold text-ink">1. Choose a reading level</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {READING_LEVELS.map((level) => (
            <button
              key={level.id}
              type="button"
              onClick={() => setSelectedLevel(level.id)}
              className={`rounded-xl border p-4 text-left ${selectedLevel === level.id ? 'border-primary bg-indigo-50' : 'border-slate-200'}`}
            >
              <p className="font-bold text-ink">{level.label}</p>
              <p className="text-sm text-slate-600">{level.description}</p>
            </button>
          ))}
        </div>

        <h2 className="mt-6 text-lg font-bold text-ink">2. Choose a topic</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setSelectedTopic(topic)}
              className={`rounded-xl border px-3 py-2 font-bold capitalize ${selectedTopic === topic ? 'border-primary bg-indigo-50 text-primary' : 'border-slate-200'}`}
            >
              {topic}
            </button>
          ))}
        </div>

        <button type="button" onClick={generatePrompt} className="btn-primary mt-6 w-full sm:w-auto">
          Generate New Prompt
        </button>
      </div>

      {error && <div className="mt-4"><StatusBanner tone="error">{error}</StatusBanner></div>}

      {!currentPrompt ? (
        <div className="card mt-6 p-8 text-center">
          <h2 className="text-2xl font-bold text-ink">No prompt yet</h2>
          <p className="mt-2 text-slate-600">Pick a level and topic, then generate a prompt to begin.</p>
        </div>
      ) : (
        <div className="card mt-6 p-5 sm:p-6">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-bold capitalize text-amber-800">{currentPrompt.readingLevel}</span>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-bold capitalize text-primary">{currentPrompt.topic}</span>
          </div>
          <p className="mt-4 text-2xl font-bold leading-9 text-ink">{currentPrompt.prompt}</p>
          <p className="mt-2 text-slate-600">{currentPrompt.goal}</p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={handleReadAloud} className="btn-secondary">
              {isSpeaking ? 'Stop reading' : 'Read Aloud'}
            </button>
            {recordingState === 'idle' && (
              <button type="button" onClick={startRecording} className="btn-primary">Start Recording</button>
            )}
            {recordingState === 'recording' && (
              <>
                <button type="button" onClick={pauseRecording} className="btn-secondary">Pause</button>
                <button type="button" onClick={finishRecording} className="btn-primary">Finish recording</button>
              </>
            )}
            {recordingState === 'paused' && (
              <>
                <button type="button" onClick={startRecording} className="btn-secondary">Resume</button>
                <button type="button" onClick={finishRecording} className="btn-primary">Finish recording</button>
              </>
            )}
          </div>

          {(recordingState === 'recording' || recordingState === 'paused' || transcript) && (
            <div className="mt-4 rounded-xl bg-paper p-4">
              <p className="text-sm font-bold text-slate-500">
                {recordingState === 'recording' ? 'Listening...' : 'Transcript'}
              </p>
              <p className="mt-2 text-ink">{transcript || 'Start speaking when you are ready.'}</p>
            </div>
          )}

          {speechScore !== null && (
            <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
              <p className="font-bold text-emerald-900">Speaking practice score: {speechScore}/100</p>
              <p className="mt-1 text-emerald-800">{feedback}</p>
              <button
                type="button"
                className="btn-secondary mt-4"
                onClick={() => {
                  setSpeechScore(null);
                  setTranscript('');
                  transcriptRef.current = '';
                  setRecordingState('idle');
                }}
              >
                Try speaking again
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StoryPromptGenerator;
