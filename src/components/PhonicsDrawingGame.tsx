import React, { useEffect, useRef, useState } from 'react';
import Confetti from 'react-confetti';
import { Link } from 'react-router-dom';
import PageHeader from './PageHeader';
import StatusBanner from './StatusBanner';
import { recordActivity } from '../lib/progress';

interface Word {
  id: string;
  word: string;
  matched: boolean;
}

const WORDS: Word[] = [
  { id: 'cat', word: 'cat', matched: false },
  { id: 'dog', word: 'dog', matched: false },
  { id: 'sun', word: 'sun', matched: false },
  { id: 'hat', word: 'hat', matched: false },
  { id: 'fish', word: 'fish', matched: false },
  { id: 'book', word: 'book', matched: false },
  { id: 'ball', word: 'ball', matched: false },
  { id: 'tree', word: 'tree', matched: false },
  { id: 'house', word: 'house', matched: false },
  { id: 'star', word: 'star', matched: false },
  { id: 'elephant', word: 'elephant', matched: false },
  { id: 'giraffe', word: 'giraffe', matched: false },
  { id: 'kangaroo', word: 'kangaroo', matched: false },
  { id: 'watermelon', word: 'watermelon', matched: false },
  { id: 'butterfly', word: 'butterfly', matched: false },
  { id: 'dinosaur', word: 'dinosaur', matched: false },
  { id: 'rainbow', word: 'rainbow', matched: false },
  { id: 'octopus', word: 'octopus', matched: false },
  { id: 'penguin', word: 'penguin', matched: false },
  { id: 'squirrel', word: 'squirrel', matched: false },
];

const DIFFICULTY_LEVELS = {
  easy: { name: 'Easy', description: '3-4 letter words', maxItems: 4 },
  medium: { name: 'Medium', description: '4-5 letter words', maxItems: 6 },
  hard: { name: 'Hard', description: 'Longer words', maxItems: 6 },
};

const shuffleArray = <T,>(array: T[]): T[] => {
  const next = [...array];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
};

const PhonicsDrawingGame: React.FC = () => {
  const [selectedDifficulty, setSelectedDifficulty] = useState<keyof typeof DIFFICULTY_LEVELS>('easy');
  const [words, setWords] = useState<Word[]>([]);
  const [currentWord, setCurrentWord] = useState<Word | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [hint, setHint] = useState('Read the word, draw it, then submit your picture.');
  const [hintTone, setHintTone] = useState<'info' | 'success' | 'error' | 'demo'>('info');
  const [time, setTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [bestTime, setBestTime] = useState<number | null>(() => {
    const saved = localStorage.getItem('phonicsDrawingBestTime');
    return saved ? Number(saved) : null;
  });
  const [sessionDone, setSessionDone] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const getWordsForDifficulty = (difficulty: keyof typeof DIFFICULTY_LEVELS) => {
    const level = DIFFICULTY_LEVELS[difficulty];
    let filtered = WORDS;
    if (difficulty === 'easy') filtered = WORDS.filter((word) => word.word.length <= 4);
    else if (difficulty === 'medium') filtered = WORDS.filter((word) => word.word.length <= 5);
    else filtered = WORDS.filter((word) => word.word.length > 5);
    return shuffleArray(filtered).slice(0, level.maxItems).map((word) => ({ ...word, matched: false }));
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const startSession = (difficulty: keyof typeof DIFFICULTY_LEVELS) => {
    const nextWords = getWordsForDifficulty(difficulty);
    setWords(nextWords);
    setCurrentWord(nextWords[0] || null);
    setHint('Read the word, draw it, then submit your picture.');
    setHintTone('info');
    setTime(0);
    setIsRunning(true);
    setSessionDone(false);
    setShowConfetti(false);
    window.setTimeout(clearCanvas, 0);
  };

  useEffect(() => {
    startSession(selectedDifficulty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDifficulty]);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => setTime((prev) => prev + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isRunning]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#1E1B4B';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
    };
    resize();

    let drawing = false;
    let lastX = 0;
    let lastY = 0;

    const point = (event: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      if (event instanceof MouseEvent) {
        return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
      }
      return {
        x: (event.touches[0].clientX - rect.left) * scaleX,
        y: (event.touches[0].clientY - rect.top) * scaleY,
      };
    };

    const start = (event: MouseEvent | TouchEvent) => {
      event.preventDefault();
      drawing = true;
      const pos = point(event);
      lastX = pos.x;
      lastY = pos.y;
    };
    const move = (event: MouseEvent | TouchEvent) => {
      if (!drawing) return;
      event.preventDefault();
      const pos = point(event);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      lastX = pos.x;
      lastY = pos.y;
    };
    const stop = () => {
      drawing = false;
    };

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', stop);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', stop);

    return () => {
      canvas.removeEventListener('mousedown', start);
      canvas.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', stop);
      canvas.removeEventListener('touchstart', start);
      canvas.removeEventListener('touchmove', move);
      canvas.removeEventListener('touchend', stop);
    };
  }, []);

  const canvasHasInk = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) return true;
    }
    return false;
  };

  const handleSubmit = async () => {
    if (!currentWord || !canvasRef.current) return;
    if (!canvasHasInk(canvasRef.current)) {
      setHint('Draw something before you submit.');
      setHintTone('error');
      return;
    }

    setHint('Checking your drawing...');
    setHintTone('info');

    try {
      const image = canvasRef.current.toDataURL('image/png').split(',')[1];
      const response = await fetch('/api/validate-drawing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image, targetWord: currentWord.word }),
      });
      const result = await response.json();
      if (!result.isValid) {
        setHint(result.message || 'Try again with a clearer drawing.');
        setHintTone('error');
        return;
      }

      const nextWords = words.map((word) => (word.id === currentWord.id ? { ...word, matched: true } : word));
      setWords(nextWords);
      const nextWord = nextWords.find((word) => !word.matched);
      if (nextWord) {
        setCurrentWord(nextWord);
        clearCanvas();
        setHint(result.demo ? `Demo check passed for “${currentWord.word}”. Draw the next word.` : `Great job! Draw “${nextWord.word}”.`);
        setHintTone(result.demo ? 'demo' : 'success');
      } else {
        setIsRunning(false);
        setSessionDone(true);
        setShowConfetti(true);
        window.setTimeout(() => setShowConfetti(false), 2500);
        if (bestTime === null || time < bestTime) {
          setBestTime(time);
          localStorage.setItem('phonicsDrawingBestTime', String(time));
        }
        recordActivity({
          kind: 'phonics-draw',
          title: 'Word Drawing session',
          detail: `${selectedDifficulty} · ${nextWords.length} words`,
          score: Math.max(0, 300 - time),
        });
        setHint('You finished every word in this session.');
        setHintTone('success');
      }
    } catch {
      setHint('The drawing checker is unavailable. Try submitting again.');
      setHintTone('error');
    }
  };

  const completed = words.filter((word) => word.matched).length;
  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  return (
    <div className="page-wrap py-8 sm:py-12">
      <Link to="/phonics" className="text-sm font-bold text-primary hover:underline">← Back to phonics games</Link>
      <div className="mt-4">
        <PageHeader
          eyebrow="Phonics · Word Drawing"
          title="Draw the word you read"
          description="Look at the word, picture its meaning, and draw it on the canvas. Submit when the drawing is ready."
        />
      </div>

      <StatusBanner tone="demo">
        Demo mode: drawings are accepted when they contain enough ink, because no Vision API key is configured.
      </StatusBanner>

      <div className="mt-6 grid gap-5 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-lg font-bold text-ink">Difficulty</h2>
            <div className="mt-3 space-y-2">
              {(Object.keys(DIFFICULTY_LEVELS) as Array<keyof typeof DIFFICULTY_LEVELS>).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDifficulty(key)}
                  className={`w-full rounded-xl px-3 py-2 text-left font-bold ${
                    selectedDifficulty === key ? 'bg-primary text-white' : 'bg-paper text-ink'
                  }`}
                >
                  {DIFFICULTY_LEVELS[key].name}
                  <span className="block text-xs font-semibold opacity-80">{DIFFICULTY_LEVELS[key].description}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <p className="text-sm font-bold text-slate-500">Progress</p>
            <p className="mt-1 font-display text-3xl text-primary">{completed}/{words.length || 0}</p>
            <p className="mt-3 text-sm">Time {formatTime(time)}</p>
            {bestTime !== null && <p className="text-sm text-secondary">Best time {formatTime(bestTime)}</p>}
            <ul className="mt-4 space-y-1 text-sm">
              {words.map((word) => (
                <li key={word.id} className={word.matched ? 'text-secondary line-through' : currentWord?.id === word.id ? 'font-bold text-ink' : 'text-slate-600'}>
                  {word.word}
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="card p-5 sm:p-6">
          <StatusBanner tone={hintTone}>{hint}</StatusBanner>
          {currentWord && !sessionDone && (
            <div className="mt-5 text-center">
              <p className="text-sm font-bold uppercase tracking-wider text-slate-500">Draw this word</p>
              <h2 className="mt-1 text-4xl font-bold capitalize text-ink">{currentWord.word}</h2>
            </div>
          )}
          {sessionDone ? (
            <div className="mt-8 text-center">
              <h2 className="text-3xl font-bold text-ink">Session complete</h2>
              <p className="mt-2 text-slate-600">You finished {words.length} drawings in {formatTime(time)}.</p>
              <button type="button" className="btn-primary mt-6" onClick={() => startSession(selectedDifficulty)}>
                Draw another set
              </button>
            </div>
          ) : (
            <>
              <canvas ref={canvasRef} className="mt-5 h-64 w-full touch-none rounded-2xl border border-indigo-100 bg-white sm:h-80" />
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <button type="button" className="btn-secondary flex-1" onClick={clearCanvas}>Clear canvas</button>
                <button type="button" className="btn-primary flex-1" onClick={handleSubmit}>Submit Drawing</button>
              </div>
            </>
          )}
        </div>
      </div>

      {showConfetti && <Confetti width={window.innerWidth} height={window.innerHeight} recycle={false} numberOfPieces={180} />}
    </div>
  );
};

export default PhonicsDrawingGame;
