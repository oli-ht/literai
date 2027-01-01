import { AnalysisResult } from '../types/textAnalysis';

const COMMON_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'to', 'of', 'in', 'on', 'for', 'with', 'is', 'are',
  'was', 'were', 'be', 'been', 'this', 'that', 'it', 'as', 'at', 'by', 'from', 'they',
  'their', 'them', 'you', 'your', 'we', 'our', 'he', 'she', 'his', 'her', 'i', 'not',
]);

const countSyllables = (word: string): number => {
  const cleaned = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!cleaned) return 0;
  if (cleaned.length <= 3) return 1;
  const withoutSilentE = cleaned.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/g, '');
  const groups = withoutSilentE.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
};

const getWords = (text: string): string[] => text.toLowerCase().match(/\b[a-z']+\b/g) || [];

const getSentences = (text: string): string[] =>
  text.split(/[.!?]+/).map((sentence) => sentence.trim()).filter(Boolean);

const calculateFleschKincaid = (text: string): number => {
  const words = getWords(text);
  const sentences = getSentences(text);
  const wordCount = Math.max(words.length, 1);
  const sentenceCount = Math.max(sentences.length, 1);
  const syllables = words.reduce((sum, word) => sum + countSyllables(word), 0);

  return 0.39 * (wordCount / sentenceCount) + 11.8 * (syllables / wordCount) - 15.59;
};

const calculateColemanLiau = (text: string): number => {
  const words = getWords(text);
  const sentences = getSentences(text);
  const wordCount = Math.max(words.length, 1);
  const sentenceCount = Math.max(sentences.length, 1);
  const characters = words.join('').length;

  return 0.0588 * ((characters / wordCount) * 100) - 0.296 * ((sentenceCount / wordCount) * 100) - 15.8;
};

const calculateAutomatedReadability = (text: string): number => {
  const words = getWords(text);
  const sentences = getSentences(text);
  const wordCount = Math.max(words.length, 1);
  const sentenceCount = Math.max(sentences.length, 1);
  const characters = words.join('').length;

  return 4.71 * (characters / wordCount) + 0.5 * (wordCount / sentenceCount) - 21.43;
};

const localHardWords = (text: string) => {
  const words = getWords(text);
  const wordFrequency: { [key: string]: number } = {};

  words.forEach((word) => {
    if (word.length >= 7 && !COMMON_WORDS.has(word)) {
      wordFrequency[word] = (wordFrequency[word] || 0) + 1;
    }
  });

  return Object.entries(wordFrequency)
    .sort((a, b) => b[0].length - a[0].length || b[1] - a[1])
    .slice(0, 8)
    .map(([word, frequency]) => ({
      word,
      frequency,
      suggestions: [`Try a shorter word for "${word}"`],
    }));
};

const identifyHardWords = async (text: string): Promise<Array<{ word: string; frequency: number; suggestions: string[] }>> => {
  const apiKey = import.meta.env.VITE_HUGGINGFACE_API_KEY;
  if (!apiKey) {
    return localHardWords(text);
  }

  try {
    const response = await fetch('https://api-inference.huggingface.co/models/facebook/bart-large-cnn', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: text,
        parameters: {
          max_length: 100,
          min_length: 30,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    await response.json();
    return localHardWords(text);
  } catch (error) {
    console.error('Error identifying hard words:', error);
    return localHardWords(text);
  }
};

const calculateLexileScore = (fleschKincaid: number): number => {
  const grade = Math.max(0, fleschKincaid);
  return Math.round(Math.min(1400, grade * 70 + 180));
};

export const analyzeText = async (text: string): Promise<AnalysisResult> => {
  const fleschKincaid = calculateFleschKincaid(text);
  const colemanLiau = calculateColemanLiau(text);
  const automatedReadability = calculateAutomatedReadability(text);
  const hardWords = await identifyHardWords(text);
  const lexileScore = calculateLexileScore(fleschKincaid);

  const gradeLevel = (() => {
    if (lexileScore < 300) return 'K-1';
    if (lexileScore < 500) return '2-3';
    if (lexileScore < 800) return '4-5';
    if (lexileScore < 1000) return '6-8';
    if (lexileScore < 1200) return '9-10';
    return '11-12';
  })();

  return {
    lexileScore,
    gradeLevel,
    hardWords,
    readabilityMetrics: {
      fleschKincaid,
      colemanLiau,
      automatedReadability,
    },
  };
};
