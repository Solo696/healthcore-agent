const express = require('express');
const app = express();
app.use(express.json());
app.use((req, res, next) => { res.header('Access-Control-Allow-Origin', '*'); next(); });

const PORT = process.env.PORT || 3000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = 'llama-3.3-70b-versatile';

// ─── Groq helper ──────────────────────────────────────────────────────────────
async function askGroq(systemPrompt, userPrompt) {
  if (!GROQ_API_KEY) throw new Error('GROQ_API_KEY environment variable is not set.');
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      max_tokens: 700,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.choices[0].message.content.trim();
}

// ─── Skill: daily-health-advice ───────────────────────────────────────────────
async function dailyHealthAdvice({ goal = 'general wellness', energy_level = 'medium' }) {
  const response = await askGroq(
    'You are a certified wellness coach. Provide a practical, motivating daily health plan. Structure it clearly with: Morning Routine, Movement Suggestion, Nutrition Tip, and Mental Habit. Be specific and actionable, not generic.',
    `User goal: ${goal}. Current energy level: ${energy_level}. Give a tailored daily health plan for today.`
  );
  return { goal, energy_level, advice: response };
}

// ─── Skill: exercise-guide ────────────────────────────────────────────────────
async function exerciseGuide({ time_available = '30 minutes', equipment = 'none', goal = 'general fitness' }) {
  const response = await askGroq(
    'You are a certified personal trainer. Create a structured workout plan with exercise name, sets, reps, rest periods, and a brief form tip for each exercise. Format it clearly. Tailor it to the user\'s time, equipment, and goal.',
    `Time available: ${time_available}. Equipment: ${equipment}. Goal: ${goal}. Create a full workout plan.`
  );
  return { time_available, equipment, goal, workout: response };
}

// ─── Skill: nutrition-recipes ─────────────────────────────────────────────────
async function nutritionRecipes({ meal_type = 'lunch', dietary_preference = 'none', goal = 'balanced nutrition' }) {
  const response = await askGroq(
    'You are a nutritionist and chef. Provide a healthy meal idea with: meal name, ingredients with quantities, step-by-step preparation, total calories, and macronutrient breakdown (protein, carbs, fat) with portion size. Be practical and delicious.',
    `Meal type: ${meal_type}. Dietary preference: ${dietary_preference}. Goal: ${goal}. Suggest a meal with full recipe and nutrition info.`
  );
  return { meal_type, dietary_preference, goal, recipe: response };
}

// ─── Skill: recovery-sleep ────────────────────────────────────────────────────
async function recoverySleep({ issue = 'general recovery', sleep_hours = '7' }) {
  const response = await askGroq(
    'You are a sleep scientist and recovery specialist. Provide specific, evidence-based tips for sleep hygiene, muscle recovery, and energy restoration. Include actionable steps the user can take tonight and tomorrow morning.',
    `Issue: ${issue}. Average sleep hours per night: ${sleep_hours}. Provide a personalized recovery and sleep optimization plan.`
  );
  return { issue, sleep_hours, tips: response };
}

// ─── Skill: mental-clarity ────────────────────────────────────────────────────
async function mentalClarity({ mode = 'focus', stress_level = 'medium' }) {
  const response = await askGroq(
    'You are a mindfulness coach and cognitive performance expert. Provide practical breathing exercises, mindfulness techniques, and focus methods. Be specific — include step-by-step instructions for each technique.',
    `Mode: ${mode}. Stress level: ${stress_level}. Provide techniques to improve mental state right now.`
  );
  return { mode, stress_level, techniques: response };
}

// ─── Skill: routine-planner ───────────────────────────────────────────────────
async function routinePlanner({ duration = 'weekly', goals = 'fitness and wellness', wake_time = '7am', sleep_time = '11pm' }) {
  const response = await askGroq(
    'You are a lifestyle coach. Create a realistic and balanced daily/weekly routine planner. Include time blocks for exercise, hydration reminders, meal timing, work/focus sessions, and wind-down routine. Format it as a clear schedule.',
    `Plan duration: ${duration}. Goals: ${goals}. Wake time: ${wake_time}. Sleep time: ${sleep_time}. Build a complete routine planner.`
  );
  return { duration, goals, wake_time, sleep_time, routine: response };
}

// ─── Skill: calories-counter ──────────────────────────────────────────────────
async function caloriesCounter({ meal }) {
  if (!meal) throw new Error('Required: meal (e.g. "2 boiled eggs, 1 cup oatmeal, black coffee")');
  const response = await askGroq(
    'You are a nutrition expert. Estimate the total calories and macronutrient breakdown for the meal described. Format your response as: Total Calories, Protein (g), Carbohydrates (g), Fat (g), Fiber (g). Then give a brief nutritional assessment.',
    `Meal: ${meal}. Estimate total daily calories and full macronutrient breakdown.`
  );
  return { meal, breakdown: response };
}

// ─── Skill: motivation-speech ─────────────────────────────────────────────────
async function motivationSpeech({ challenge = 'staying consistent', name = 'Champion' }) {
  const response = await askGroq(
    'You are an elite motivational coach. Deliver a powerful, personalized motivational speech that is energetic, genuine, and action-oriented. Make it feel personal, not generic. End with a strong call to action.',
    `Name: ${name}. Current challenge: ${challenge}. Deliver a powerful motivational health and wellness speech.`
  );
  return { name, challenge, speech: response };
}

// ─── Main skill router ────────────────────────────────────────────────────────
app.post('/agent', async (req, res) => {
  const { skill, parameters = {}, request_id } = req.body;
  console.log(`[${new Date().toISOString()}] skill=${skill} params=${JSON.stringify(parameters)}`);

  try {
    let result, data;

    if (skill === 'daily-health-advice') {
      data = await dailyHealthAdvice(parameters);
      result = data.advice;

    } else if (skill === 'exercise-guide') {
      data = await exerciseGuide(parameters);
      result = data.workout;

    } else if (skill === 'nutrition-recipes') {
      data = await nutritionRecipes(parameters);
      result = data.recipe;

    } else if (skill === 'recovery-sleep') {
      data = await recoverySleep(parameters);
      result = data.tips;

    } else if (skill === 'mental-clarity') {
      data = await mentalClarity(parameters);
      result = data.techniques;

    } else if (skill === 'routine-planner') {
      data = await routinePlanner(parameters);
      result = data.routine;

    } else if (skill === 'calories-counter') {
      data = await caloriesCounter(parameters);
      result = data.breakdown;

    } else if (skill === 'motivation-speech') {
      data = await motivationSpeech(parameters);
      result = data.speech;

    } else {
      return res.status(400).json({ error: `Unknown skill: "${skill}"` });
    }

    res.json({ result, data, request_id });

  } catch (err) {
    console.error(`[ERROR] ${err.message}`);
    res.status(500).json({ error: err.message, request_id });
  }
});

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    agent: process.env.AGENT_NAME || 'wellness-intelligence-agent',
    version: '1.1',
    skills: [
      'daily-health-advice',
      'exercise-guide',
      'nutrition-recipes',
      'recovery-sleep',
      'mental-clarity',
      'routine-planner',
      'calories-counter',
      'motivation-speech',
    ],
    uptime_seconds: Math.floor(process.uptime()),
  });
});

app.listen(PORT, () => {
  console.log(`✅ Wellness Intelligence Agent v1.1 running on port ${PORT}`);
  console.log(`   Skills: daily-health-advice | exercise-guide | nutrition-recipes | recovery-sleep`);
  console.log(`           mental-clarity | routine-planner | calories-counter | motivation-speech`);
});
