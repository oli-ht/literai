import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';
import { lastUserText, replyToLearner } from './src/lib/buddyEngine.js';
import { validateDrawingWithVision, visionProvider } from './src/lib/drawingVision.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '8mb' }));

const apiKey = process.env.OPENAI_API_KEY;
const openai = apiKey ? new OpenAI({ apiKey }) : null;
const demoMode = !openai;

const SAMPLE_PASSAGES = {
  beginner: {
    title: 'The Water Cycle',
    text: 'Water is essential for all life on Earth. It moves in a continuous cycle between the air, ground, and living things. When the sun heats water in oceans, lakes, and rivers, it turns into water vapor. This process is called evaporation. The water vapor rises into the air and forms clouds. When the clouds become heavy with water, the water falls back to Earth as rain or snow. This is called precipitation. Some of this water soaks into the ground, where it is stored in underground reservoirs called aquifers. Plants absorb water from the soil through their roots. The cycle then begins again.',
    questions: [
      {
        id: 1,
        text: 'What happens when the sun heats water in oceans, lakes, and rivers?',
        options: ['It forms clouds immediately', 'It turns into water vapor', 'It falls as rain', 'It creates aquifers'],
        correctAnswer: 'It turns into water vapor',
      },
      {
        id: 2,
        text: 'What are underground water reservoirs called?',
        options: ['Precipitation', 'Evaporation', 'Aquifers', 'Vapor chambers'],
        correctAnswer: 'Aquifers',
      },
      {
        id: 3,
        text: 'How do plants get water from the soil?',
        options: ['Through their leaves', 'Through evaporation', 'Through their roots', 'Through precipitation'],
        correctAnswer: 'Through their roots',
      },
    ],
    source: 'Sample passage for demo mode',
    difficulty: 'beginner',
  },
  intermediate: {
    title: 'The First Flight',
    text: 'On December 17, 1903, Orville and Wilbur Wright made history. Their powered aircraft, the Wright Flyer, successfully took off from the ground and flew for 12 seconds. This flight, covering 120 feet, was the first controlled, sustained flight of a powered aircraft. The Wright brothers chose Kitty Hawk, North Carolina, for their experiments because of its steady winds and soft, sandy landing surface. They had spent years studying birds and developing their aircraft design. Their success came from their systematic approach to solving the problems of flight: lift, power, and control. This achievement opened the door to modern aviation.',
    questions: [
      {
        id: 1,
        text: "How long was the Wright Flyer's first successful flight?",
        options: ['120 seconds', '12 seconds', '17 seconds', '1903 seconds'],
        correctAnswer: '12 seconds',
      },
      {
        id: 2,
        text: 'Why did the Wright brothers choose Kitty Hawk for their experiments?',
        options: [
          'Because it was close to their home',
          'Because it had steady winds and soft, sandy landing surface',
          'Because it was the only place they were allowed to fly',
          'Because it was always sunny there',
        ],
        correctAnswer: 'Because it had steady winds and soft, sandy landing surface',
      },
      {
        id: 3,
        text: 'What were the three problems of flight the Wright brothers needed to solve?',
        options: ['Speed, height, and distance', 'Lift, power, and control', 'Wind, weather, and terrain', 'Design, testing, and landing'],
        correctAnswer: 'Lift, power, and control',
      },
    ],
    source: 'Sample passage for demo mode',
    difficulty: 'intermediate',
  },
  advanced: {
    title: 'The Human Brain',
    text: "The human brain is an extraordinarily complex organ that serves as the control center for the entire body. Comprising approximately 86 billion neurons, it processes vast amounts of information simultaneously. The brain's cerebral cortex, its outermost layer, is responsible for higher-order thinking, including reasoning, language processing, and decision-making. Different regions of the brain specialize in specific functions: the frontal lobe manages executive functions and personality, the temporal lobe processes auditory information and memories, the parietal lobe integrates sensory information, and the occipital lobe handles visual processing. The brain's remarkable plasticity allows it to form new neural connections throughout life, enabling continuous learning and adaptation.",
    questions: [
      {
        id: 1,
        text: 'What is the primary function of the cerebral cortex?',
        options: ['Processing visual information', 'Managing personality traits', 'Higher-order thinking and reasoning', 'Storing memories'],
        correctAnswer: 'Higher-order thinking and reasoning',
      },
      {
        id: 2,
        text: 'Approximately how many neurons are in the human brain?',
        options: ['86 million', '86 billion', '860 million', '8.6 billion'],
        correctAnswer: '86 billion',
      },
      {
        id: 3,
        text: 'What characteristic of the brain enables continuous learning?',
        options: ['The number of neurons', 'The cerebral cortex', 'Neural plasticity', 'The frontal lobe'],
        correctAnswer: 'Neural plasticity',
      },
    ],
    source: 'Sample passage for demo mode',
    difficulty: 'advanced',
  },
};

function demoChatReply(messages, lexileLevel = 800) {
  return replyToLearner({
    text: lastUserText(messages),
    lexileLevel,
    history: messages,
  }).reply;
}

function hasEnoughDrawing(image) {
  if (!image || typeof image !== 'string') return false;
  return image.length > 800;
}


app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid messages format',
      });
    }

    if (demoMode) {
      return res.json({
        success: true,
        demo: true,
        response: demoChatReply(messages, req.body?.lexileLevel),
      });
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.7,
      max_tokens: 500,
    });

    res.json({
      success: true,
      demo: false,
      response: completion.choices[0].message.content,
    });
  } catch (error) {
    console.error('Chat error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to get response from AI',
    });
  }
});

app.post('/api/generate-passage', async (req, res) => {
  try {
    const { difficulty } = req.body;

    if (!difficulty) {
      return res.status(400).json({
        success: false,
        error: 'Difficulty level is required',
      });
    }

    const sample = SAMPLE_PASSAGES[difficulty] || SAMPLE_PASSAGES.beginner;

    if (demoMode) {
      return res.json({
        success: true,
        demo: true,
        passage: sample,
      });
    }

    const prompt = `Generate a reading passage suitable for ${difficulty} level readers.
    The passage should be:
    1. Informative and engaging
    2. Include 3 multiple choice comprehension questions
    3. Have a clear title
    4. Be appropriate for the reading level
    5. Include a source attribution

    Return ONLY a valid JSON object with the following structure:
    {
      "title": "Passage Title",
      "text": "Passage content...",
      "questions": [
        {
          "id": 1,
          "text": "Question text",
          "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
          "correctAnswer": "Correct option"
        }
      ],
      "source": "Source attribution",
      "difficulty": "${difficulty}"
    }`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that generates educational reading passages with comprehension questions. Always respond with valid JSON only.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 1000,
      response_format: { type: 'json_object' },
    });

    const passage = JSON.parse(completion.choices[0].message.content);

    res.json({
      success: true,
      demo: false,
      passage,
    });
  } catch (error) {
    console.error('Passage error:', error.message);
    const fallback = SAMPLE_PASSAGES[req.body?.difficulty] || SAMPLE_PASSAGES.beginner;
    res.json({
      success: true,
      demo: true,
      passage: fallback,
    });
  }
});

app.get('/api/health', (_req, res) => {
  const vision = visionProvider();
  res.json({
    ok: true,
    demoMode: !openai,
    features: {
      chat: openai ? 'openai' : 'local',
      passages: openai ? 'openai' : 'local',
      drawing: vision ? 'vision' : 'local-fallback',
    },
    visionConfigured: Boolean(vision),
    visionModel: vision?.model || null,
  });
});

app.post('/api/validate-drawing', async (req, res) => {
  try {
    const result = await validateDrawingWithVision({
      image: req.body?.image,
      targetWord: req.body?.targetWord,
    });
    res.status(result.status).json(result.body);
  } catch {
    res.status(500).json({ isValid: false, vision: false, error: 'The vision check could not finish. Try again.' });
  }
});

app.listen(port, () => {
  console.log(`LiterAI API running at http://localhost:${port}`);
  console.log(demoMode ? 'Demo mode: OPENAI_API_KEY is not set. Sample chat and passages are enabled.' : 'OpenAI API key detected.');
});
