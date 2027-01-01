import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Confetti from 'react-confetti';
import { Link } from 'react-router-dom';
import PageHeader from './PageHeader';
import StatusBanner from './StatusBanner';
import { recordActivity } from '../lib/progress';

interface Pair {
  id: string;
  word: string;
  emoji: string;
  difficulty: number;
}

const PAIRS: Pair[] = [
  { id: 'cat', word: 'Cat', emoji: '🐱', difficulty: 1 },
  { id: 'dog', word: 'Dog', emoji: '🐕', difficulty: 1 },
  { id: 'fish', word: 'Fish', emoji: '🐟', difficulty: 1 },
  { id: 'hat', word: 'Hat', emoji: '🧢', difficulty: 1 },
  { id: 'sun', word: 'Sun', emoji: '☀️', difficulty: 1 },
  { id: 'pig', word: 'Pig', emoji: '🐷', difficulty: 1 },
  { id: 'key', word: 'Key', emoji: '🔑', difficulty: 1 },
  { id: 'web', word: 'Web', emoji: '🕸️', difficulty: 1 },
  { id: 'apple', word: 'Apple', emoji: '🍎', difficulty: 2 },
  { id: 'house', word: 'House', emoji: '🏠', difficulty: 2 },
  { id: 'lemon', word: 'Lemon', emoji: '🍋', difficulty: 2 },
  { id: 'mouse', word: 'Mouse', emoji: '🐭', difficulty: 2 },
  { id: 'ocean', word: 'Ocean', emoji: '🌊', difficulty: 2 },
  { id: 'piano', word: 'Piano', emoji: '🎹', difficulty: 2 },
  { id: 'snake', word: 'Snake', emoji: '🐍', difficulty: 2 },
  { id: 'tiger', word: 'Tiger', emoji: '🐯', difficulty: 2 },
  { id: 'airplane', word: 'Airplane', emoji: '✈️', difficulty: 3 },
  { id: 'butterfly', word: 'Butterfly', emoji: '🦋', difficulty: 3 },
  { id: 'dinosaur', word: 'Dinosaur', emoji: '🦖', difficulty: 3 },
  { id: 'giraffe', word: 'Giraffe', emoji: '🦒', difficulty: 3 },
  { id: 'octopus', word: 'Octopus', emoji: '🐙', difficulty: 3 },
  { id: 'penguin', word: 'Penguin', emoji: '🐧', difficulty: 3 },
  { id: 'rainbow', word: 'Rainbow', emoji: '🌈', difficulty: 3 },
  { id: 'volcano', word: 'Volcano', emoji: '🌋', difficulty: 3 },
];

const shuffleArray = <T,>(array: T[]): T[] => {
  const next = [...array];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
};

const PhonicsGame: React.FC = () => {
  const [difficulty, setDifficulty] = useState(1);
  const [gameStarted, setGameStarted] = useState(false);
  const [currentRound, setCurrentRound] = useState(0);
  const roundsPerLevel = 3;
  const [roundPairs, setRoundPairs] = useState<Pair[]>([]);
  const [emojiOrder, setEmojiOrder] = useState<Pair[]>([]);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('Choose a level, then start the round.');
  const [feedbackTone, setFeedbackTone] = useState<'info' | 'success' | 'error'>('info');
  const [showConfetti, setShowConfetti] = useState(false);
  const [timeLeft, setTimeLeft] = useState(240);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [incorrectWords, setIncorrectWords] = useState<string[]>([]);
  const [showRoundComplete, setShowRoundComplete] = useState(false);
  const [levelComplete, setLevelComplete] = useState(false);
  const [savedSession, setSavedSession] = useState(false);

  const getTimerDuration = () => (difficulty === 1 ? 240 : difficulty === 2 ? 180 : 120);

  const startRound = (roundIndex: number, nextDifficulty = difficulty) => {
    const pool = PAIRS.filter((pair) => pair.difficulty === nextDifficulty);
    const selected = shuffleArray(pool).slice(0, 4);
    setRoundPairs(selected);
    setEmojiOrder(shuffleArray(selected));
    setMatchedIds([]);
    setSelectedWord(null);
    setFeedback('Read a word, then tap the matching picture.');
    setFeedbackTone('info');
    setShowRoundComplete(false);
    setTimeLeft(nextDifficulty === 1 ? 240 : nextDifficulty === 2 ? 180 : 120);
    setCurrentRound(roundIndex);
  };

  const startGame = () => {
    setGameStarted(true);
    setLevelComplete(false);
    setSavedSession(false);
    setScore(0);
    setStreak(0);
    setIncorrectWords([]);
    startRound(0);
  };

  const resetGame = () => {
    setGameStarted(false);
    setLevelComplete(false);
    setCurrentRound(0);
    setMatchedIds([]);
    setSelectedWord(null);
    setRoundPairs([]);
    setEmojiOrder([]);
    setFeedback('Choose a level, then start the round.');
    setFeedbackTone('info');
    setShowRoundComplete(false);
    setTimeLeft(getTimerDuration());
  };

  useEffect(() => {
    if (!gameStarted || showRoundComplete || levelComplete) return undefined;
    if (timeLeft <= 0) {
      setShowRoundComplete(true);
      setFeedback('Time is up for this round.');
      setFeedbackTone('error');
      return undefined;
    }
    const timer = window.setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => window.clearInterval(timer);
  }, [gameStarted, timeLeft, showRoundComplete, levelComplete]);

  const remainingWords = useMemo(
    () => roundPairs.filter((pair) => !matchedIds.includes(pair.id)),
    [roundPairs, matchedIds]
  );
  const remainingEmojis = useMemo(
    () => emojiOrder.filter((pair) => !matchedIds.includes(pair.id)),
    [emojiOrder, matchedIds]
  );

  const handleWordClick = (wordId: string) => {
    if (!gameStarted || showRoundComplete) return;
    const word = roundPairs.find((pair) => pair.id === wordId);
    setSelectedWord(wordId);
    setFeedback(word ? `Now find the picture for “${word.word}”.` : 'Choose a picture.');
    setFeedbackTone('info');
  };

  const handleEmojiClick = (emojiId: string) => {
    if (!gameStarted || !selectedWord || showRoundComplete) return;
    const word = roundPairs.find((pair) => pair.id === selectedWord);
    const emoji = roundPairs.find((pair) => pair.id === emojiId);
    if (!word || !emoji) return;

    if (emojiId === selectedWord) {
      const nextScore = score + (100 + Math.min(streak * 10, 50) + Math.floor(timeLeft / 10)) * difficulty;
      const nextMatched = [...matchedIds, selectedWord];
      setScore(nextScore);
      setStreak((prev) => prev + 1);
      setMatchedIds(nextMatched);
      setSelectedWord(null);
      setFeedback(`Yes! ${word.word} matches ${emoji.emoji}.`);
      setFeedbackTone('success');
      setShowConfetti(true);
      window.setTimeout(() => setShowConfetti(false), 1600);
      if (nextMatched.length === roundPairs.length) {
        setShowRoundComplete(true);
      }
    } else {
      setStreak(0);
      setIncorrectWords((prev) => (prev.includes(word.word) ? prev : [...prev, word.word]));
      setFeedback(`Not yet. “${word.word}” does not match ${emoji.emoji}. Try another picture.`);
      setFeedbackTone('error');
    }
  };

  const goNext = () => {
    if (currentRound < roundsPerLevel - 1) {
      startRound(currentRound + 1);
    } else {
      setShowRoundComplete(false);
      setLevelComplete(true);
      setGameStarted(false);
      if (!savedSession) {
        recordActivity({
          kind: 'phonics-match',
          title: 'Word Match session',
          detail: `Level ${difficulty} · ${incorrectWords.length} words to review`,
          score,
        });
        setSavedSession(true);
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(Math.max(seconds, 0) / 60);
    const secs = Math.max(seconds, 0) % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercent = roundPairs.length ? Math.round((matchedIds.length / roundPairs.length) * 100) : 0;

  return (
    <div className="page-wrap py-8 sm:py-12">
      <Link to="/phonics" className="text-sm font-bold text-primary hover:underline">← Back to phonics games</Link>
      <div className="mt-4">
        <PageHeader
          eyebrow="Phonics · Word Match"
          title="Match each word to its picture"
          description="Read the word first. Then choose the picture that means the same thing. Correct matches raise your score and streak."
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-lg font-bold text-ink">Session</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><dt>Score</dt><dd className="font-bold">{score}</dd></div>
              <div className="flex justify-between"><dt>Streak</dt><dd className="font-bold">{streak}</dd></div>
              <div className="flex justify-between"><dt>Round</dt><dd className="font-bold">{gameStarted || levelComplete ? `${Math.min(currentRound + 1, roundsPerLevel)}/${roundsPerLevel}` : '—'}</dd></div>
              <div className="flex justify-between"><dt>Time</dt><dd className="font-bold">{gameStarted ? formatTime(timeLeft) : 'Ready'}</dd></div>
            </dl>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-indigo-50">
              <div className="h-full bg-secondary transition-all" style={{ width: `${progressPercent}%` }} />
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-500">{matchedIds.length} of {roundPairs.length || 4} matches this round</p>
          </div>
          <div className="card p-5">
            {!gameStarted ? (
              <div className="space-y-3">
                <label className="block text-sm font-bold text-slate-700" htmlFor="match-level">Difficulty</label>
                <select
                  id="match-level"
                  value={difficulty}
                  onChange={(e) => setDifficulty(Number(e.target.value))}
                  className="field"
                >
                  <option value={1}>Easy · short words</option>
                  <option value={2}>Medium · longer words</option>
                  <option value={3}>Hard · bigger words</option>
                </select>
                <button type="button" onClick={startGame} className="btn-primary w-full">Start Game</button>
              </div>
            ) : (
              <button type="button" onClick={resetGame} className="btn-secondary w-full">Reset session</button>
            )}
          </div>
        </aside>

        <div className="space-y-4">
          <StatusBanner tone={feedbackTone === 'success' ? 'success' : feedbackTone === 'error' ? 'error' : 'info'}>
            {feedback}
          </StatusBanner>

          {!gameStarted && !levelComplete && (
            <div className="card p-8 text-center">
              <h2 className="text-2xl font-bold text-ink">Ready when you are</h2>
              <p className="mt-2 text-slate-600">Pick a difficulty, then start. You will get four word-picture pairs in each round.</p>
            </div>
          )}

          {(gameStarted || roundPairs.length > 0) && (
            <>
              <div className="card p-5">
                <h2 className="text-lg font-bold text-ink">Words</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {remainingWords.map((pair) => (
                    <motion.button
                      key={pair.id}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleWordClick(pair.id)}
                      className={`rounded-xl px-4 py-2 text-lg font-bold ${
                        selectedWord === pair.id ? 'bg-primary text-white' : 'bg-indigo-50 text-ink'
                      }`}
                    >
                      {pair.word}
                    </motion.button>
                  ))}
                  {gameStarted && remainingWords.length === 0 && (
                    <p className="text-slate-600">All words in this round are matched.</p>
                  )}
                </div>
              </div>
              <div className="card p-5">
                <h2 className="text-lg font-bold text-ink">Pictures</h2>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {remainingEmojis.map((pair) => (
                    <button
                      key={pair.id}
                      type="button"
                      onClick={() => handleEmojiClick(pair.id)}
                      disabled={!selectedWord}
                      className="rounded-2xl bg-paper p-5 text-4xl transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {pair.emoji}
                    </button>
                  ))}
                </div>
                {gameStarted && !selectedWord && remainingWords.length > 0 && (
                  <p className="mt-3 text-sm text-slate-500">Select a word before choosing a picture.</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showConfetti && (
          <Confetti width={window.innerWidth} height={window.innerHeight} recycle={false} numberOfPieces={180} />
        )}
      </AnimatePresence>

      {(showRoundComplete || levelComplete) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="card w-full max-w-md p-8 text-center">
            <div className="text-5xl">{levelComplete ? '🎉' : timeLeft === 0 ? '⏰' : '✅'}</div>
            <h2 className="mt-3 text-3xl font-bold text-ink">
              {levelComplete ? 'Session complete' : timeLeft === 0 ? "Time's up" : 'Round complete'}
            </h2>
            <p className="mt-2 text-slate-600">Score: {score}</p>
            {levelComplete && (
              <div className="mt-4 text-left">
                <p className="font-bold text-ink">Words to practice</p>
                {incorrectWords.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-600">No missed matches this session. Nice reading.</p>
                ) : (
                  <ul className="mt-2 list-disc pl-5 text-slate-700">
                    {incorrectWords.map((word) => <li key={word}>{word}</li>)}
                  </ul>
                )}
              </div>
            )}
            <button type="button" onClick={levelComplete ? startGame : goNext} className="btn-primary mt-6">
              {levelComplete ? 'Play again' : 'Next round'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhonicsGame;
