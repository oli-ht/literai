import React, { useMemo, useState } from 'react';
import PageHeader from './PageHeader';
import StatusBanner from './StatusBanner';
import { analyzeText } from '../utils/textAnalysis';
import { AnalysisResult } from '../types/textAnalysis';
import { useApiMode } from '../hooks/useApiMode';
import { recordActivity } from '../lib/progress';

interface Question {
  id: number;
  text: string;
  options: string[];
  correctAnswer: string;
}

interface Passage {
  id: number;
  title: string;
  text: string;
  lexileLevel: number;
  questions: Question[];
  source: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

const SAMPLE_PASSAGES: Passage[] = [
  {
    id: 1,
    title: 'The Water Cycle',
    text: 'Water is essential for all life on Earth. It moves in a continuous cycle between the air, ground, and living things. When the sun heats water in oceans, lakes, and rivers, it turns into water vapor. This process is called evaporation. The water vapor rises into the air and forms clouds. When the clouds become heavy with water, the water falls back to Earth as rain or snow. This is called precipitation. Some of this water soaks into the ground, where it is stored in underground reservoirs called aquifers. Plants absorb water from the soil through their roots. The cycle then begins again.',
    lexileLevel: 650,
    difficulty: 'beginner',
    questions: [
      { id: 1, text: 'What happens when the sun heats water in oceans, lakes, and rivers?', options: ['It forms clouds immediately', 'It turns into water vapor', 'It falls as rain', 'It creates aquifers'], correctAnswer: 'It turns into water vapor' },
      { id: 2, text: 'What are underground water reservoirs called?', options: ['Precipitation', 'Evaporation', 'Aquifers', 'Vapor chambers'], correctAnswer: 'Aquifers' },
      { id: 3, text: 'How do plants get water from the soil?', options: ['Through their leaves', 'Through evaporation', 'Through their roots', 'Through precipitation'], correctAnswer: 'Through their roots' },
    ],
    source: 'Adapted from Common Core Reading Passages',
  },
  {
    id: 2,
    title: 'The First Flight',
    text: 'On December 17, 1903, Orville and Wilbur Wright made history. Their powered aircraft, the Wright Flyer, successfully took off from the ground and flew for 12 seconds. This flight, covering 120 feet, was the first controlled, sustained flight of a powered aircraft. The Wright brothers chose Kitty Hawk, North Carolina, for their experiments because of its steady winds and soft, sandy landing surface. They had spent years studying birds and developing their aircraft design. Their success came from their systematic approach to solving the problems of flight: lift, power, and control. This achievement opened the door to modern aviation.',
    lexileLevel: 850,
    difficulty: 'intermediate',
    questions: [
      { id: 1, text: "How long was the Wright Flyer's first successful flight?", options: ['120 seconds', '12 seconds', '17 seconds', '1903 seconds'], correctAnswer: '12 seconds' },
      { id: 2, text: 'Why did the Wright brothers choose Kitty Hawk for their experiments?', options: ['Because it was close to their home', 'Because it had steady winds and soft, sandy landing surface', 'Because it was the only place they were allowed to fly', 'Because it was always sunny there'], correctAnswer: 'Because it had steady winds and soft, sandy landing surface' },
      { id: 3, text: 'What were the three problems of flight the Wright brothers needed to solve?', options: ['Speed, height, and distance', 'Lift, power, and control', 'Wind, weather, and terrain', 'Design, testing, and landing'], correctAnswer: 'Lift, power, and control' },
    ],
    source: 'Adapted from Historical Reading Comprehension Passages',
  },
  {
    id: 3,
    title: 'The Human Brain',
    text: "The human brain is an extraordinarily complex organ that serves as the control center for the entire body. Comprising approximately 86 billion neurons, it processes vast amounts of information simultaneously. The brain's cerebral cortex, its outermost layer, is responsible for higher-order thinking, including reasoning, language processing, and decision-making. Different regions of the brain specialize in specific functions: the frontal lobe manages executive functions and personality, the temporal lobe processes auditory information and memories, the parietal lobe integrates sensory information, and the occipital lobe handles visual processing. The brain's remarkable plasticity allows it to form new neural connections throughout life, enabling continuous learning and adaptation.",
    lexileLevel: 1050,
    difficulty: 'advanced',
    questions: [
      { id: 1, text: 'What is the primary function of the cerebral cortex?', options: ['Processing visual information', 'Managing personality traits', 'Higher-order thinking and reasoning', 'Storing memories'], correctAnswer: 'Higher-order thinking and reasoning' },
      { id: 2, text: 'Approximately how many neurons are in the human brain?', options: ['86 million', '86 billion', '860 million', '8.6 billion'], correctAnswer: '86 billion' },
      { id: 3, text: 'What characteristic of the brain enables continuous learning?', options: ['The number of neurons', 'The cerebral cortex', 'Neural plasticity', 'The frontal lobe'], correctAnswer: 'Neural plasticity' },
    ],
    source: 'Adapted from Scientific Reading Comprehension Passages',
  },
];

const DIFFICULTY_LEVELS = [
  { id: 'beginner', label: 'Beginner', description: 'Lexile 600-750' },
  { id: 'intermediate', label: 'Intermediate', description: 'Lexile 750-950' },
  { id: 'advanced', label: 'Advanced', description: 'Lexile 950+' },
] as const;

const ReadingLevelAnalyzer: React.FC = () => {
  const apiMode = useApiMode();
  const [selectedDifficulty, setSelectedDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [selectedPassage, setSelectedPassage] = useState<Passage | null>(null);
  const [userAnswers, setUserAnswers] = useState<{ [key: number]: string }>({});
  const [questionStatus, setQuestionStatus] = useState<{ [key: number]: boolean }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);
  const [customText, setCustomText] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [savedResult, setSavedResult] = useState(false);

  const filteredPassages = SAMPLE_PASSAGES.filter((passage) => passage.difficulty === selectedDifficulty);

  const answeredCount = selectedPassage
    ? selectedPassage.questions.filter((question) => questionStatus[question.id]).length
    : 0;
  const correctCount = selectedPassage
    ? selectedPassage.questions.filter((question) => questionStatus[question.id] && userAnswers[question.id] === question.correctAnswer).length
    : 0;
  const allAnswered = Boolean(selectedPassage && answeredCount === selectedPassage.questions.length);

  const resultScore = useMemo(() => {
    if (!selectedPassage || !allAnswered) return null;
    return Math.round((correctCount / selectedPassage.questions.length) * 100);
  }, [allAnswered, correctCount, selectedPassage]);

  const openPassage = (passage: Passage, demo = false) => {
    setSelectedPassage(passage);
    setUserAnswers({});
    setQuestionStatus({});
    setSavedResult(false);
    setDemoNotice(demo ? 'Demo mode: this passage is a sample because no OpenAI API key is configured.' : null);
  };

  const generatePassage = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/generate-passage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ difficulty: selectedDifficulty }),
      });
      if (!response.ok) throw new Error('Could not generate a passage');
      const data = await response.json();
      if (!data.success || !data.passage) throw new Error(data.error || 'No passage returned');
      openPassage({
        ...data.passage,
        id: Date.now(),
        lexileLevel: selectedDifficulty === 'beginner' ? 650 : selectedDifficulty === 'intermediate' ? 850 : 1050,
        difficulty: selectedDifficulty,
      }, Boolean(data.demo));
    } catch {
      const fallback = filteredPassages[0] || SAMPLE_PASSAGES[0];
      openPassage(fallback, true);
      setError('Live generation is unavailable, so a sample passage is open instead.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyzeText = async () => {
    if (!customText.trim()) {
      setAnalysisError('Paste a paragraph before analyzing.');
      return;
    }
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const result = await analyzeText(customText);
      setAnalysis(result);
      recordActivity({
        kind: 'analyzer',
        title: 'Reading level check',
        detail: `Estimated grade ${result.gradeLevel}`,
        score: result.lexileScore,
      });
    } catch {
      setAnalysisError('Could not analyze that text. Try a longer paragraph.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const submitQuestion = (questionId: number) => {
    setQuestionStatus((prev) => ({ ...prev, [questionId]: true }));
  };

  React.useEffect(() => {
    if (allAnswered && selectedPassage && resultScore !== null && !savedResult) {
      recordActivity({
        kind: 'reading',
        title: selectedPassage.title,
        detail: `${correctCount}/${selectedPassage.questions.length} questions correct`,
        score: resultScore,
      });
      setSavedResult(true);
    }
  }, [allAnswered, selectedPassage, resultScore, savedResult, correctCount]);

  return (
    <div className="page-wrap py-8 sm:py-12">
      <PageHeader
        eyebrow="Reading studio"
        title="Reading level and comprehension"
        description="Paste a text to estimate its level, or open a leveled passage and answer the questions one at a time."
      />

      {apiMode.passages !== 'openai' && (
        <div className="mb-6">
          <StatusBanner tone="demo">
            Demo mode: generated passages use sample texts until an OpenAI API key is configured. Local reading-level checks still work.
          </StatusBanner>
        </div>
      )}

      <section className="card mb-8 p-5 sm:p-6">
        <h2 className="text-2xl font-bold text-ink">Analyze your own text</h2>
        <p className="mt-2 text-slate-600">Paste a paragraph from a book, article, or student writing sample.</p>
        <textarea
          value={customText}
          onChange={(event) => setCustomText(event.target.value)}
          rows={5}
          className="field mt-4"
          placeholder="Paste a paragraph or story here..."
        />
        <button type="button" onClick={handleAnalyzeText} disabled={isAnalyzing} className="btn-primary mt-3">
          {isAnalyzing ? 'Analyzing...' : 'Analyze Reading Level'}
        </button>
        {analysisError && <div className="mt-3"><StatusBanner tone="error">{analysisError}</StatusBanner></div>}
        {analysis && (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-paper p-4"><p className="text-sm text-slate-500">Estimated Lexile</p><p className="font-display text-3xl text-primary">{analysis.lexileScore}</p></div>
            <div className="rounded-xl bg-paper p-4"><p className="text-sm text-slate-500">Grade band</p><p className="font-display text-3xl text-primary">{analysis.gradeLevel}</p></div>
            <div className="rounded-xl bg-paper p-4"><p className="text-sm text-slate-500">Flesch-Kincaid</p><p className="font-display text-3xl text-primary">{analysis.readabilityMetrics.fleschKincaid.toFixed(1)}</p></div>
            {analysis.hardWords.length > 0 && (
              <div className="sm:col-span-3">
                <p className="font-bold text-ink">Words to preview</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {analysis.hardWords.map((item) => (
                    <span key={item.word} className="rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800">{item.word}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {!selectedPassage ? (
        <section>
          <h2 className="text-2xl font-bold text-ink">Choose a passage level</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {DIFFICULTY_LEVELS.map((level) => (
              <button
                key={level.id}
                type="button"
                onClick={() => setSelectedDifficulty(level.id)}
                className={`card p-4 text-left ${selectedDifficulty === level.id ? 'ring-2 ring-primary' : ''}`}
              >
                <p className="font-bold text-ink">{level.label}</p>
                <p className="text-sm text-slate-600">{level.description}</p>
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={generatePassage} disabled={isLoading} className="btn-primary">
              {isLoading ? 'Preparing passage...' : 'Generate Passage'}
            </button>
          </div>
          {error && <div className="mt-3"><StatusBanner tone="error">{error}</StatusBanner></div>}
          <div className="mt-6 grid gap-3">
            {filteredPassages.map((passage) => (
              <button key={passage.id} type="button" onClick={() => openPassage(passage)} className="card p-4 text-left hover:shadow-card">
                <p className="font-bold text-ink">{passage.title}</p>
                <p className="text-sm text-slate-500">Sample passage · Lexile {passage.lexileLevel}</p>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section>
          <button type="button" className="mb-4 text-sm font-bold text-primary" onClick={() => setSelectedPassage(null)}>
            ← Choose another passage
          </button>
          {demoNotice && <div className="mb-4"><StatusBanner tone="demo">{demoNotice}</StatusBanner></div>}
          {error && <div className="mb-4"><StatusBanner tone="error">{error}</StatusBanner></div>}
          <article className="card p-5 sm:p-6">
            <p className="text-sm font-bold text-primary">Lexile {selectedPassage.lexileLevel}</p>
            <h2 className="mt-1 text-3xl font-bold text-ink">{selectedPassage.title}</h2>
            <p className="mt-4 text-lg leading-8 text-slate-700">{selectedPassage.text}</p>
            <p className="mt-4 text-sm text-slate-500">{selectedPassage.source}</p>
          </article>

          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-bold text-ink">Questions</h3>
              <p className="text-sm font-bold text-slate-500">{answeredCount}/{selectedPassage.questions.length} checked</p>
            </div>
            {selectedPassage.questions.map((question, index) => {
              const submitted = questionStatus[question.id];
              const selected = userAnswers[question.id];
              const correct = selected === question.correctAnswer;
              return (
                <div key={question.id} className="card p-5">
                  <p className="text-sm font-bold text-secondary">Question {index + 1}</p>
                  <p className="mt-1 text-lg font-bold text-ink">{question.text}</p>
                  <div className="mt-4 space-y-2">
                    {question.options.map((option) => {
                      const isSelected = selected === option;
                      const showCorrect = submitted && option === question.correctAnswer;
                      const showWrong = submitted && isSelected && !correct;
                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={submitted}
                          onClick={() => setUserAnswers((prev) => ({ ...prev, [question.id]: option }))}
                          className={`w-full rounded-xl border px-4 py-3 text-left font-semibold ${
                            showCorrect ? 'border-emerald-400 bg-emerald-50' :
                            showWrong ? 'border-red-300 bg-red-50' :
                            isSelected ? 'border-primary bg-indigo-50' : 'border-slate-200 bg-white'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    {!submitted && (
                      <button type="button" disabled={!selected} onClick={() => submitQuestion(question.id)} className="btn-primary">
                        Check answer
                      </button>
                    )}
                    {submitted && (
                      <StatusBanner tone={correct ? 'success' : 'error'}>
                        {correct ? 'Correct. That detail is in the passage.' : `Not quite. The answer is “${question.correctAnswer}”.`}
                      </StatusBanner>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {allAnswered && resultScore !== null && (
            <div className="card mt-6 p-6 text-center">
              <p className="text-sm font-extrabold uppercase tracking-wider text-secondary">Results</p>
              <h3 className="mt-2 text-3xl font-bold text-ink">{correctCount} of {selectedPassage.questions.length} correct</h3>
              <p className="mt-2 text-slate-600">Score {resultScore}. Review any missed questions, then try another passage.</p>
              <button type="button" className="btn-primary mt-5" onClick={() => setSelectedPassage(null)}>Practice another passage</button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default ReadingLevelAnalyzer;
