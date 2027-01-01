const SAMPLE_PASSAGES = {
  beginner: {
    title: 'The Water Cycle',
    text: 'Water moves in a cycle. The sun heats water and it turns into vapor. The vapor forms clouds. Rain or snow falls back to Earth.',
    questions: [
      { id: 1, text: 'What turns water into vapor?', options: ['The moon', 'The sun', 'The wind', 'The soil'], correctAnswer: 'The sun' },
      { id: 2, text: 'What do clouds form from?', options: ['Rocks', 'Water vapor', 'Sand', 'Leaves'], correctAnswer: 'Water vapor' },
      { id: 3, text: 'What falls from clouds?', options: ['Rain or snow', 'Only dust', 'Only sunlight', 'Only wind'], correctAnswer: 'Rain or snow' },
    ],
    source: 'Sample passage',
    difficulty: 'beginner',
  },
  intermediate: {
    title: 'The First Flight',
    text: 'On December 17, 1903, the Wright brothers flew a powered aircraft for 12 seconds at Kitty Hawk. They studied lift, power, and control.',
    questions: [
      { id: 1, text: 'How long was the first flight?', options: ['12 seconds', '12 minutes', '2 hours', '17 days'], correctAnswer: '12 seconds' },
      { id: 2, text: 'Where did the flight happen?', options: ['Kitty Hawk', 'New York', 'Ohio River', 'Paris'], correctAnswer: 'Kitty Hawk' },
      { id: 3, text: 'Which problem was not listed?', options: ['Lift', 'Power', 'Control', 'Paint color'], correctAnswer: 'Paint color' },
    ],
    source: 'Sample passage',
    difficulty: 'intermediate',
  },
  advanced: {
    title: 'The Human Brain',
    text: 'The brain contains about 86 billion neurons. The cerebral cortex supports higher-order thinking, and plasticity lets the brain form new connections.',
    questions: [
      { id: 1, text: 'About how many neurons are in the brain?', options: ['86 million', '86 billion', '8 billion', '860 million'], correctAnswer: '86 billion' },
      { id: 2, text: 'What does the cerebral cortex support?', options: ['Digestion', 'Higher-order thinking', 'Bone growth', 'Balance only'], correctAnswer: 'Higher-order thinking' },
      { id: 3, text: 'What lets the brain form new connections?', options: ['Plasticity', 'Evaporation', 'Friction', 'Hibernation'], correctAnswer: 'Plasticity' },
    ],
    source: 'Sample passage',
    difficulty: 'advanced',
  },
};

export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }
  const difficulty = req.body?.difficulty || 'beginner';
  res.status(200).json({
    success: true,
    demo: true,
    local: true,
    passage: SAMPLE_PASSAGES[difficulty] || SAMPLE_PASSAGES.beginner,
  });
}
