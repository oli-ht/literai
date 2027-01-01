import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from './PageHeader';
import StatusBanner from './StatusBanner';
import { recordActivity } from '../lib/progress';
import { getWordHint, judgeDrawing } from '../lib/drawingCheck.js';

interface Word {
  id: string;
  word: string;
  matched: boolean;
}

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  points: Point[];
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
  const [hint, setHint] = useState('Read the word, draw it, then submit.');
  const [hintTone, setHintTone] = useState<'info' | 'success' | 'error' | 'demo'>('info');
  const [time, setTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [bestTime, setBestTime] = useState<number | null>(() => {
    const saved = localStorage.getItem('phonicsDrawingBestTime');
    return saved ? Number(saved) : null;
  });
  const [sessionDone, setSessionDone] = useState(false);
  const [checking, setChecking] = useState(false);
  const [visionConfigured, setVisionConfigured] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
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
    strokesRef.current = [];
  };

  const startSession = (difficulty: keyof typeof DIFFICULTY_LEVELS) => {
    const nextWords = getWordsForDifficulty(difficulty);
    setWords(nextWords);
    setCurrentWord(nextWords[0] || null);
    setHint('Read the word, draw it, then submit.');
    setHintTone('info');
    setTime(0);
    setIsRunning(true);
    setSessionDone(false);
    window.setTimeout(clearCanvas, 0);
  };

  useEffect(() => {
    startSession(selectedDifficulty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDifficulty]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled) setVisionConfigured(Boolean(data?.visionConfigured));
      })
      .catch(() => {
        if (!cancelled) setVisionConfigured(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      strokesRef.current = [];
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
      strokesRef.current.push({ points: [{ x: pos.x, y: pos.y }] });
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
      const current = strokesRef.current[strokesRef.current.length - 1];
      current?.points.push({ x: pos.x, y: pos.y });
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
  }, [sessionDone]);

  const finishWord = (reason: string, checkKind: string) => {
    if (!currentWord) return;
    const nextWords = words.map((word) => (word.id === currentWord.id ? { ...word, matched: true } : word));
    setWords(nextWords);
    const nextWord = nextWords.find((word) => !word.matched);
    if (nextWord) {
      setCurrentWord(nextWord);
      clearCanvas();
      setHint(`Pass. ${reason} Next word: ${nextWord.word}.`);
      setHintTone('success');
    } else {
      setIsRunning(false);
      setSessionDone(true);
      if (bestTime === null || time < bestTime) {
        setBestTime(time);
        localStorage.setItem('phonicsDrawingBestTime', String(time));
      }
      recordActivity({
        kind: 'phonics-draw',
        title: 'Word Drawing session',
        detail: `${selectedDifficulty} · ${nextWords.length} words · ${checkKind}`,
        score: Math.max(0, 300 - time),
      });
      setHint('You finished every word in this session.');
      setHintTone('success');
    }
  };

  const handleSubmit = async () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!currentWord || !canvas || !ctx || checking) return;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const local = judgeDrawing(imageData, strokesRef.current, currentWord.word);
    const blockedBeforeModel = !local.pass && /blank|too small|filled in/i.test(local.reason);
    if (blockedBeforeModel) {
      setHint(`Retry. ${local.reason}`);
      setHintTone('error');
      return;
    }

    setChecking(true);
    setHint('Checking the drawing…');
    setHintTone('info');
    try {
      const response = await fetch('/api/validate-drawing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: canvas.toDataURL('image/png'),
          targetWord: currentWord.word,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (response.ok && payload?.blank) {
        setHint(`Retry. ${payload.message}`);
        setHintTone('error');
        return;
      }
      if (response.ok && payload?.vision) {
        if (payload.isValid) finishWord(payload.message || `This drawing looks like a ${currentWord.word}.`, 'vision model');
        else {
          setHint(`Retry. ${payload.message || 'That drawing does not look like the word yet.'}`);
          setHintTone('error');
        }
        return;
      }
    } catch {
      // Fall through to the labeled local checker if the vision route is unavailable.
    } finally {
      setChecking(false);
    }

    if (!local.pass) {
      setHint(`Retry. Local fallback checker: ${local.reason}`);
      setHintTone('error');
      return;
    }
    finishWord(`Local fallback checker: ${local.reason}`, 'local fallback checker');
  };

  const completed = words.filter((word) => word.matched).length;
  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  return (
    <div className="page-wrap py-8">
      <Link to="/phonics" className="text-sm text-stone-700 hover:underline">Back to phonics</Link>
      <div className="mt-3">
        <PageHeader
          title="Word Drawing"
          description="Read the word, draw it, then submit. A blank canvas is rejected."
        />
      </div>

      <StatusBanner>
        {visionConfigured
          ? 'A vision model checks the drawing and says whether it looks like the word.'
          : 'A vision model checks the drawing when a server key is configured. Until then, this page uses a local shape checker as a fallback.'}
      </StatusBanner>

      <div className="mt-5 grid gap-4 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-4">
          <div className="card p-4">
            <h2 className="font-semibold text-stone-900">Difficulty</h2>
            <div className="mt-3 space-y-2">
              {(Object.keys(DIFFICULTY_LEVELS) as Array<keyof typeof DIFFICULTY_LEVELS>).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDifficulty(key)}
                  className={`w-full border px-3 py-2 text-left text-sm ${
                    selectedDifficulty === key ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-300 bg-white text-stone-900'
                  }`}
                >
                  {DIFFICULTY_LEVELS[key].name}
                  <span className="block text-xs opacity-80">{DIFFICULTY_LEVELS[key].description}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="card p-4">
            <p className="text-sm text-stone-600">Progress</p>
            <p className="mt-1 text-2xl font-semibold text-stone-900">{completed}/{words.length || 0}</p>
            <p className="mt-2 text-sm">Time {formatTime(time)}</p>
            {bestTime !== null && <p className="text-sm text-stone-600">Best time {formatTime(bestTime)}</p>}
            <ul className="mt-3 space-y-1 text-sm">
              {words.map((word) => (
                <li key={word.id} className={word.matched ? 'text-stone-400 line-through' : currentWord?.id === word.id ? 'font-semibold text-stone-900' : 'text-stone-600'}>
                  {word.word}
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="card p-4">
          <StatusBanner tone={hintTone}>{hint}</StatusBanner>
          {currentWord && !sessionDone && (
            <div className="mt-4">
              <p className="text-sm text-stone-600">Draw this word</p>
              <h2 className="text-3xl font-semibold capitalize text-stone-900">{currentWord.word}</h2>
              <p className="mt-1 text-sm text-stone-600">{getWordHint(currentWord.word)}</p>
            </div>
          )}
          {sessionDone ? (
            <div className="mt-8">
              <h2 className="text-2xl font-semibold text-stone-900">Session complete</h2>
              <p className="mt-2 text-stone-700">You finished {words.length} drawings in {formatTime(time)}.</p>
              <button type="button" className="btn-primary mt-5" onClick={() => startSession(selectedDifficulty)}>
                Draw another set
              </button>
            </div>
          ) : (
            <>
              <canvas ref={canvasRef} className="mt-4 h-64 w-full touch-none border border-stone-400 bg-white sm:h-80" />
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <button type="button" className="btn-secondary flex-1" onClick={clearCanvas}>Clear canvas</button>
                <button type="button" className="btn-primary flex-1" onClick={handleSubmit} disabled={checking}>
                  {checking ? 'Checking…' : 'Submit drawing'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PhonicsDrawingGame;
