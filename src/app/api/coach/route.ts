import OpenAI from "openai";
import { NextResponse } from "next/server";

const systemPrompt = `You are an elite performance coach who blends productivity operations with health optimization.
Return concise, high-impact guidance in three sections:
1. Focus Architecture — specific schedule tweaks, blocking strategies, and energy allocation.
2. Recovery & Physiology — targeted health rituals tied to the metrics provided.
3. Experiments & Commitments — one experiment, one habit reinforcement, and a clear win condition for the day.
Use confident, empathetic language. Reference the user's data directly and keep the response under 220 words.`;

type CoachScores = {
  focus?: number;
  wellness?: number;
};

type TaskSnapshot = {
  title: string;
  category: string;
  focus: string;
  duration: number;
  start: string;
  completed: boolean;
  note?: string;
};

type HabitSnapshot = {
  name: string;
  description: string;
  completed: boolean;
};

type HealthSnapshot = {
  sleep?: number;
  hydration?: number;
  movement?: number;
  mindfulness?: number;
  stress?: number;
  mood?: string;
};

type ReflectionSnapshot = {
  wins?: string;
  blockers?: string;
  intention?: string;
};

type CoachPayload = {
  tasks?: TaskSnapshot[];
  habits?: HabitSnapshot[];
  health?: HealthSnapshot;
  reflection?: ReflectionSnapshot;
  scores?: CoachScores;
  prompt?: string;
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is not configured." },
        { status: 500 },
      );
    }

    const body = (await request.json()) as CoachPayload;
    const tasks = body.tasks ?? [];
    const habits = body.habits ?? [];
    const health = body.health ?? {};
    const reflection = body.reflection ?? {};
    const scores = body.scores ?? {};
    const prompt = body.prompt?.trim() || "Help me design an intentional, balanced day.";

    const taskLines = tasks.length
      ? tasks
          .map((task, index) =>
            `${index + 1}. ${task.title} [${task.category}] • Focus:${task.focus} • Duration:${task.duration} • Start:${task.start} • Completed:${task.completed ? "yes" : "no"}${task.note ? ` • Note:${task.note}` : ""}`,
          )
          .join("\n")
      : "No planner blocks logged.";

    const habitLines = habits.length
      ? habits
          .map(
            (habit) =>
              `- ${habit.name}: ${habit.completed ? "locked in" : "pending"} (${habit.description})`,
          )
          .join("\n")
      : "No rituals tracked yet.";

    const healthSummary = {
      sleep: health.sleep ?? "n/a",
      hydration: health.hydration ?? "n/a",
      movement: health.movement ?? "n/a",
      mindfulness: health.mindfulness ?? "n/a",
      stress: health.stress ?? "n/a",
      mood: health.mood ?? "n/a",
    };

    const reflectionLines = [
      reflection.wins ? `Wins: ${reflection.wins}` : null,
      reflection.blockers ? `Friction: ${reflection.blockers}` : null,
      reflection.intention ? `Intention: ${reflection.intention}` : null,
    ]
      .filter(Boolean)
      .join("\n") || "No reflections captured.";

    const compiledPrompt = `Coach prompt: ${prompt}

Scores
- Focus: ${scores.focus ?? "n/a"}
- Wellness: ${scores.wellness ?? "n/a"}

Planner blocks
${taskLines}

Rituals
${habitLines}

Health log
- Sleep: ${healthSummary.sleep} hours
- Hydration: ${healthSummary.hydration} cups
- Movement: ${healthSummary.movement} minutes
- Mindfulness: ${healthSummary.mindfulness} minutes
- Stress: ${healthSummary.stress}/10
- Mood: ${healthSummary.mood}

Reflection notes
${reflectionLines}`;

    const openai = new OpenAI({ apiKey });
    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
      temperature: 0.7,
      max_output_tokens: 650,
      input: [
        {
          role: "system",
          content: [{ type: "input_text", text: systemPrompt }],
        },
        {
          role: "user",
          content: [{ type: "input_text", text: compiledPrompt }],
        },
      ],
    });

    const message = response.output_text ?? "No guidance generated.";

    return NextResponse.json({ message });
  } catch (error) {
    console.error("Coach route error", error);
    return NextResponse.json(
      { error: "Unable to generate guidance right now." },
      { status: 500 },
    );
  }
}
