const LEVELS = {
  beginner: {
    id: 'beginner',
    maxSentenceWords: 12,
    maxSentences: 3,
    followUps: {
      greeting: ['How are you today?', 'What do you want to talk about?'],
      farewell: ['See you next time.'],
      book: ['What was the story about?', 'Who was in the story?'],
      word: ['Can you use that word in a sentence?', 'What does the word mean to you?'],
      day: ['What did you do first?', 'Who was with you?'],
      feeling: ['Why do you feel that way?', 'What happened today?'],
      question: ['What do you think?', 'Can you tell me more?'],
      short: ['Can you say a bit more?', 'What happened next?'],
      statement: ['What happened next?', 'How did that make you feel?'],
    },
  },
  intermediate: {
    id: 'intermediate',
    maxSentenceWords: 16,
    maxSentences: 3,
    followUps: {
      greeting: ['What would you like to practice today?', 'How has your day been so far?'],
      farewell: ['Come back when you want more practice.'],
      book: ['Which part of the story stayed with you?', 'Would you recommend that book? Why?'],
      word: ['Can you use the word in a full sentence?', 'What is a similar word you already know?'],
      day: ['What was the most interesting part of your day?', 'What will you do next?'],
      feeling: ['What caused that feeling?', 'What could help next time?'],
      question: ['What is your own answer first?', 'Why does that question matter to you?'],
      short: ['Can you add one more detail?', 'Why do you think that happened?'],
      statement: ['Why do you think that?', 'What would you do next?'],
    },
  },
  advanced: {
    id: 'advanced',
    maxSentenceWords: 22,
    maxSentences: 4,
    followUps: {
      greeting: ['What topic would you like to explore in more detail?', 'How are you feeling about your reading lately?'],
      farewell: ['Good work today. Keep noticing the sentences you build.'],
      book: ['What theme or lesson did you notice in that story?', 'How did the characters change from beginning to end?'],
      word: ['How would you explain that word to a younger student?', 'Can you use it in a sentence about school or home?'],
      day: ['Which moment from today would you write about, and why?', 'What did you learn from that experience?'],
      feeling: ['What evidence or event led to that feeling?', 'How might someone else see the same situation?'],
      question: ['What reasons support your view?', 'How would you answer a classmate who disagrees?'],
      short: ['Could you expand that idea with a reason or example?', 'What detail would make that clearer?'],
      statement: ['What reason or example supports that idea?', 'How does this connect to something you have read?'],
    },
  },
};

const INTENT_RULES = [
  { intent: 'farewell', pattern: /\b(bye|goodbye|see you|good night|gotta go)\b/i },
  { intent: 'greeting', pattern: /\b(hi|hello|hey|good morning|good afternoon)\b/i },
  { intent: 'word', pattern: /\b(word|spell|meaning|mean|vocabulary|define)\b/i },
  { intent: 'book', pattern: /\b(book|story|read|reading|chapter|character|novel|poem)\b/i },
  { intent: 'feeling', pattern: /\b(happy|sad|tired|angry|excited|scared|proud|nervous|feel|feeling)\b/i },
  { intent: 'day', pattern: /\b(day|today|yesterday|school|morning|recess|home|weekend)\b/i },
  { intent: 'question', pattern: /^(what|why|how|when|where|who|can|do|does|is|are|will)\b|\?$/i },
];

const SIMPLE_SWAPS = {
  utilize: 'use',
  commence: 'start',
  demonstrate: 'show',
  assist: 'help',
  obtain: 'get',
  purchase: 'buy',
  reside: 'live',
  approximately: 'about',
  therefore: 'so',
  however: 'but',
  individual: 'person',
  conversation: 'talk',
};

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function sentencesOf(text) {
  return String(text || '')
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function levelFromLexile(lexileLevel) {
  const value = Number(lexileLevel) || 800;
  if (value <= 650) return 'beginner';
  if (value >= 950) return 'advanced';
  return 'intermediate';
}

export function detectIntent(text) {
  const value = String(text || '').trim();
  for (const rule of INTENT_RULES) {
    if (rule.pattern.test(value)) return rule.intent;
  }
  const words = tokenize(value);
  if (words.length > 0 && words.length <= 3) return 'short';
  return 'statement';
}

export function analyzeLearnerSentence(text, levelId = 'intermediate') {
  const raw = String(text || '').trim();
  const words = tokenize(raw);
  const notes = [];
  const level = LEVELS[levelId] || LEVELS.intermediate;

  if (!raw) {
    notes.push('Type a sentence before you send.');
  }
  if (raw && !/^[A-Z]/.test(raw)) {
    notes.push('Start the sentence with a capital letter.');
  }
  if (raw && !/[.!?]$/.test(raw)) {
    notes.push('End the sentence with a period, question mark, or exclamation point.');
  }
  if (words.length > 0 && words.length < 3) {
    notes.push('Try a full sentence with who and what happened.');
  }
  if (words.length >= 3 && words.length < 5 && levelId !== 'beginner') {
    notes.push('Add one more detail so the idea is clearer.');
  }
  if (levelId === 'beginner' && words.length > 14) {
    notes.push('That is a long sentence. You can split it into two shorter ones.');
  }
  if (/\b(i)\b/.test(raw) && /\bi\b/.test(raw) && !/\bI\b/.test(raw)) {
    notes.push('Write the word I with a capital letter.');
  }

  const unique = new Set(words);
  const repeated = words.find((word, index) => words.indexOf(word) !== index && word.length > 3);
  if (repeated && unique.size < words.length - 1) {
    notes.push(`You used "${repeated}" more than once. A new word could make the sentence stronger.`);
  }

  const longWords = words.filter((word) => word.length >= 9);
  if (levelId === 'beginner' && longWords.length) {
    notes.push(`"${longWords[0]}" is a long word. A shorter word may be easier to say.`);
  }

  const positive = notes.length === 0;
  if (positive) {
    if (levelId === 'advanced') {
      notes.push('That sentence is clear and complete.');
    } else if (words.length >= level.maxSentenceWords) {
      notes.push('Good sentence. You included enough detail.');
    } else {
      notes.push('Good sentence. It is clear and complete.');
    }
  }

  return {
    wordCount: words.length,
    notes,
    positive,
  };
}

function pick(list, seed) {
  if (!list.length) return '';
  return list[Math.abs(seed) % list.length];
}

function topicReply(intent, text, levelId, turn) {
  const words = tokenize(text);
  const keyWord = words.find((word) => word.length > 3 && !['that', 'this', 'with', 'have', 'want', 'talk', 'about', 'just', 'what', 'your', 'help', 'need', 'please', 'word', 'story', 'read'].includes(word));

  if (levelId === 'beginner') {
    if (intent === 'greeting') return 'Hello. I am glad you are here to practice.';
    if (intent === 'farewell') return 'Bye. You practiced well.';
    if (intent === 'book') return 'Books help us learn new ideas. Tell me one thing you remember.';
    if (intent === 'word') return keyWord ? `Let's look at the word ${keyWord}. Say it slowly.` : 'Tell me the word. We can sound it out.';
    if (intent === 'day') return 'A day has many small parts. Pick one part to tell me.';
    if (intent === 'feeling') return 'Feelings are a good thing to talk about. Use a full sentence.';
    if (intent === 'question') return 'That is a good question. First, tell me what you already think.';
    if (intent === 'short') return 'I need a little more. Use who and what in your next sentence.';
    return 'Thank you for sharing that idea. Keep going with one more detail.';
  }

  if (levelId === 'advanced') {
    if (intent === 'greeting') return 'Hello. We can practice a clear conversation, one idea at a time.';
    if (intent === 'farewell') return 'Goodbye. Notice which sentences felt easiest to say.';
    if (intent === 'book') return 'A strong retelling names the problem, the turning point, and what changed.';
    if (intent === 'word') return keyWord ? `The word ${keyWord} is worth unpacking. Think about its meaning and a precise example.` : 'Choose one word and explain it in your own language first.';
    if (intent === 'day') return 'A useful account of the day includes the event and why it mattered.';
    if (intent === 'feeling') return 'Name the feeling, then give the reason that supports it.';
    if (intent === 'question') return 'Before I add to the question, state the answer you already believe.';
    if (intent === 'short') return 'That reply is brief. Expand it with a reason or an example.';
    return turn > 2
      ? 'You are building a longer conversation. Connect this idea to what you said earlier.'
      : 'That is a clear starting point. Add the reason behind the idea.';
  }

  if (intent === 'greeting') return 'Hello. We can talk about a book, a word, or your day.';
  if (intent === 'farewell') return 'Goodbye. Come back when you want another short practice talk.';
  if (intent === 'book') return 'When you talk about a book, name the people and the main event.';
  if (intent === 'word') return keyWord ? `Let's practice ${keyWord}. Tell me what it means in your own words.` : 'Pick one word and tell me what you think it means.';
  if (intent === 'day') return 'Start with the most important thing that happened, then add one detail.';
  if (intent === 'feeling') return 'Say the feeling and one reason for it.';
  if (intent === 'question') return 'Good question. Give your own idea first, then we can add to it.';
  if (intent === 'short') return 'That answer is short. Add who, what, or where.';
  return 'I understand the idea. Add a reason or an example so it is easier to follow.';
}

function simplifyForLevel(text, levelId) {
  if (levelId !== 'beginner') return text;
  return text.replace(/\b([A-Za-z]+)\b/g, (word) => SIMPLE_SWAPS[word.toLowerCase()] || word);
}

function clampReply(feedback, body, followUp, levelId) {
  const level = LEVELS[levelId] || LEVELS.intermediate;
  const parts = [feedback, body, followUp].filter(Boolean);
  return parts
    .slice(0, Math.max(level.maxSentences, 3))
    .map((sentence) => {
      const words = sentence.split(/\s+/);
      if (words.length <= level.maxSentenceWords + 6) return sentence;
      const trimmed = words.slice(0, level.maxSentenceWords).join(' ').replace(/[.,;:]$/, '');
      return /[?]$/.test(sentence) ? `${trimmed}?` : `${trimmed}.`;
    })
    .join(' ');
}

export function replyToLearner({ text, lexileLevel = 800, history = [] }) {
  const levelId = levelFromLexile(lexileLevel);
  const level = LEVELS[levelId];
  const intent = detectIntent(text);
  const analysis = analyzeLearnerSentence(text, levelId);
  const turn = history.filter((item) => item.role === 'user').length;
  const followUp = pick(level.followUps[intent] || level.followUps.statement, turn + tokenize(text).length);
  const feedback = analysis.notes[0];
  const body = topicReply(intent, text, levelId, turn);
  const reply = clampReply(
    simplifyForLevel(feedback, levelId),
    simplifyForLevel(body, levelId),
    intent === 'farewell' ? '' : simplifyForLevel(followUp, levelId),
    levelId,
  );

  return {
    reply,
    intent,
    level: levelId,
    feedback: analysis.notes,
    local: true,
  };
}

export function lastUserText(messages) {
  if (!Array.isArray(messages)) return '';
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role === 'user' && messages[i]?.content) {
      return String(messages[i].content);
    }
  }
  return '';
}
