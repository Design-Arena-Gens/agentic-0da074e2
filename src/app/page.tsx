"use client";

import { FormEvent, useMemo, useState } from "react";

type FocusLevel = "High" | "Medium" | "Low";
type TaskCategory = "Deep Work" | "Admin" | "Collaboration" | "Recovery";

type PlannerTask = {
  id: string;
  title: string;
  category: TaskCategory;
  focus: FocusLevel;
  duration: number;
  start: string;
  completed: boolean;
  note?: string;
};

type Habit = {
  id: string;
  name: string;
  description: string;
  completed: boolean;
  category: "Body" | "Mind" | "Recovery";
};

type HealthProfile = {
  sleep: number;
  hydration: number;
  movement: number;
  mindfulness: number;
  stress: number;
  mood: string;
};

type Reflection = {
  wins: string;
  blockers: string;
  intention: string;
};

const defaultTasks: PlannerTask[] = [
  {
    id: "1",
    title: "Deep work: flagship initiative",
    category: "Deep Work",
    focus: "High",
    duration: 90,
    start: "08:30",
    completed: false,
    note: "Ship the core milestone before noon while energy is highest.",
  },
  {
    id: "2",
    title: "1:1 coaching session",
    category: "Collaboration",
    focus: "Medium",
    duration: 45,
    start: "11:30",
    completed: false,
  },
  {
    id: "3",
    title: "Movement break + sunlight walk",
    category: "Recovery",
    focus: "Low",
    duration: 20,
    start: "15:00",
    completed: true,
  },
];

const defaultHabits: Habit[] = [
  {
    id: "movement",
    name: "Movement",
    description: "30+ mins of intentional movement",
    completed: true,
    category: "Body",
  },
  {
    id: "hydration",
    name: "Hydration",
    description: "8 glasses of water target",
    completed: false,
    category: "Body",
  },
  {
    id: "reflection",
    name: "Reflection",
    description: "5 minute evening journaling",
    completed: false,
    category: "Mind",
  },
  {
    id: "recovery",
    name: "Recovery",
    description: "Protect wind-down window pre-sleep",
    completed: false,
    category: "Recovery",
  },
];

const defaultHealth: HealthProfile = {
  sleep: 7.2,
  hydration: 5,
  movement: 38,
  mindfulness: 12,
  stress: 4,
  mood: "Grounded + focused",
};

const defaultReflection: Reflection = {
  wins: "Momentum on the flagship initiative and consistent energy after the walk.",
  blockers: "Dopamine hits from context switching during deep work block.",
  intention: "Design an afternoon plan that keeps energy steady without screen fatigue.",
};

const formatDuration = (minutes: number) => {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours} hr` : `${hours} hr ${remainder} min`;
};

const focusColor: Record<FocusLevel, string> = {
  High: "border-amber-400 text-amber-300 bg-amber-400/10",
  Medium: "border-sky-400 text-sky-300 bg-sky-400/10",
  Low: "border-emerald-400 text-emerald-300 bg-emerald-400/10",
};

export default function Home() {
  const [tasks, setTasks] = useState<PlannerTask[]>(defaultTasks);
  const [habits, setHabits] = useState<Habit[]>(defaultHabits);
  const [health, setHealth] = useState<HealthProfile>(defaultHealth);
  const [reflection, setReflection] = useState<Reflection>(defaultReflection);
  const [taskDraft, setTaskDraft] = useState({
    title: "",
    category: "Deep Work" as TaskCategory,
    focus: "High" as FocusLevel,
    duration: 60,
    start: "09:00",
    note: "",
  });
  const [coachPrompt, setCoachPrompt] = useState(
    "Design a flow for the afternoon that protects energy and keeps the flagship initiative moving.",
  );
  const [coachResponse, setCoachResponse] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const focusScore = useMemo(() => {
    const completionScore =
      tasks.reduce((score, task) => score + (task.completed ? 18 : 0), 12) /
      Math.max(tasks.length, 1);
    const deepWorkWeight = tasks.filter((task) => task.category === "Deep Work")
      .length;
    const focusIntensity = tasks.reduce((score, task) => {
      const base = task.completed ? 1.2 : 1;
      if (task.focus === "High") return score + base * 16;
      if (task.focus === "Medium") return score + base * 11;
      return score + base * 7;
    }, 0);
    return Math.max(
      35,
      Math.min(100, Math.round(completionScore + focusIntensity + deepWorkWeight * 6)),
    );
  }, [tasks]);

  const wellnessScore = useMemo(() => {
    const sleepScore = Math.min(35, Math.max(0, health.sleep * 5));
    const hydrationScore = Math.min(15, (health.hydration / 8) * 15);
    const movementScore = Math.min(20, (health.movement / 45) * 20);
    const calmScore = Math.max(0, 18 - health.stress * 2);
    const mindfulnessScore = Math.min(10, (health.mindfulness / 15) * 10);
    return Math.max(
      30,
      Math.min(100, Math.round(sleepScore + hydrationScore + movementScore + calmScore + mindfulnessScore)),
    );
  }, [health]);

  const primaryFocus = useMemo(() => {
    const nextTask = tasks.find((task) => !task.completed);
    return nextTask
      ? `${nextTask.title} • ${formatDuration(nextTask.duration)} starting ${nextTask.start}`
      : "You cleared the runway — celebrate and set tomorrow up for momentum.";
  }, [tasks]);

  const progressLabel = useMemo(() => {
    if (focusScore > 80 && wellnessScore > 80) return "Operating in High Performance";
    if (focusScore > 70) return "Focus dialed in — double-check recovery plans.";
    if (wellnessScore > 70) return "Great recovery foundation — build structure for deep work.";
    return "Anchor the basics: sleep, hydration, and one high-impact block.";
  }, [focusScore, wellnessScore]);

  const handleTaskCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!taskDraft.title.trim()) return;
    const payload: PlannerTask = {
      id: crypto.randomUUID(),
      ...taskDraft,
      duration: Number(taskDraft.duration),
      completed: false,
      note: taskDraft.note.trim() ? taskDraft.note : undefined,
    };
    setTasks((current) => [...current, payload]);
    setTaskDraft({
      title: "",
      category: "Deep Work",
      focus: "High",
      duration: 60,
      start: "09:00",
      note: "",
    });
  };

  const toggleTask = (id: string) => {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  };

  const toggleHabit = (id: string) => {
    setHabits((current) =>
      current.map((habit) =>
        habit.id === id ? { ...habit, completed: !habit.completed } : habit,
      ),
    );
  };

  const handleCoachRequest = async () => {
    setAiError("");
    setAiLoading(true);
    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tasks,
          habits,
          health,
          reflection,
          scores: { focus: focusScore, wellness: wellnessScore },
          prompt: coachPrompt,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error ?? "The coach is offline — retry shortly.");
      }

      const data = (await response.json()) as { message: string };
      setCoachResponse(data.message);
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "Unexpected error.");
    } finally {
      setAiLoading(false);
    }
  };

  const completionRate = useMemo(() => {
    if (!tasks.length) return 0;
    const done = tasks.filter((task) => task.completed).length;
    return Math.round((done / tasks.length) * 100);
  }, [tasks]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="pointer-events-none fixed inset-0 -z-10 blur-[120px]">
        <div className="absolute left-[10%] top-10 h-64 w-64 rounded-full bg-amber-500/20" />
        <div className="absolute right-20 top-40 h-72 w-72 rounded-full bg-sky-500/10" />
        <div className="absolute bottom-10 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-500/10" />
      </div>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12">
        <header className="overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-950 p-10 shadow-[0_20px_60px_-30px_rgba(15,118,110,0.35)]">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-4">
              <span className="inline-flex items-center rounded-full border border-slate-700 px-4 py-1 text-xs uppercase tracking-[0.3em] text-slate-300">
                Agentic Control Room
              </span>
              <h1 className="max-w-2xl text-4xl font-semibold leading-tight text-white md:text-5xl">
                Design your day, protect your energy, execute with clarity.
              </h1>
              <p className="max-w-2xl text-lg text-slate-300">
                This adaptive dashboard fuses productivity systems with recovery rituals so you can
                run high-leverage experiments, monitor your health inputs, and stay accountable to the future you.
              </p>
            </div>
            <div className="grid w-full max-w-sm gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
              <div className="flex items-center justify-between">
                <span className="uppercase tracking-widest text-slate-400">Focus</span>
                <span className="text-2xl font-semibold text-amber-300">{focusScore}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="uppercase tracking-widest text-slate-400">Wellness</span>
                <span className="text-2xl font-semibold text-emerald-300">{wellnessScore}</span>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <p className="text-sm text-slate-400">Operating Note</p>
                <p className="mt-1 text-base text-white">{progressLabel}</p>
              </div>
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="space-y-6 rounded-3xl border border-slate-800 bg-slate-950/60 p-8 lg:col-span-2">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <h2 className="text-2xl font-semibold text-white">Momentum Planner</h2>
              <span className="text-sm text-slate-400">
                Completion rate <span className="font-medium text-emerald-300">{completionRate}%</span>
              </span>
            </div>

            <p className="text-sm text-slate-400">
              Next leverage point: <span className="text-slate-200">{primaryFocus}</span>
            </p>

            <div className="space-y-4">
              {tasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => toggleTask(task.id)}
                  className={`group w-full rounded-2xl border border-slate-800 bg-slate-900/60 p-5 text-left transition hover:border-slate-600 hover:bg-slate-900 ${
                    task.completed ? "opacity-70" : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${focusColor[task.focus]}`}
                    >
                      {task.focus} focus
                    </span>
                    <span className="rounded-full border border-slate-800 bg-slate-950 px-3 py-1 text-xs text-slate-300">
                      {task.category}
                    </span>
                    <span className="rounded-full border border-slate-800 bg-slate-950 px-3 py-1 text-xs text-slate-300">
                      {formatDuration(task.duration)} • {task.start}
                    </span>
                    {task.completed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                        <span>✓</span> Logged
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-lg font-medium text-white">{task.title}</p>
                  {task.note && <p className="mt-2 text-sm text-slate-400">{task.note}</p>}
                </button>
              ))}
            </div>

            <form onSubmit={handleTaskCreate} className="grid gap-4 rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-6">
              <h3 className="text-base font-semibold text-slate-200">
                Inject a new leverage block
              </h3>
              <div className="grid gap-3 md:grid-cols-3">
                <label className="block text-sm text-slate-400">
                  Block title
                  <input
                    value={taskDraft.title}
                    onChange={(event) =>
                      setTaskDraft((state) => ({ ...state, title: event.target.value }))
                    }
                    placeholder="What deserves your best energy?"
                    className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
                  />
                </label>
                <label className="block text-sm text-slate-400">
                  Category
                  <select
                    value={taskDraft.category}
                    onChange={(event) =>
                      setTaskDraft((state) => ({
                        ...state,
                        category: event.target.value as TaskCategory,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
                  >
                    <option value="Deep Work">Deep Work</option>
                    <option value="Collaboration">Collaboration</option>
                    <option value="Admin">Admin</option>
                    <option value="Recovery">Recovery</option>
                  </select>
                </label>
                <label className="block text-sm text-slate-400">
                  Focus intensity
                  <select
                    value={taskDraft.focus}
                    onChange={(event) =>
                      setTaskDraft((state) => ({
                        ...state,
                        focus: event.target.value as FocusLevel,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </label>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <label className="block text-sm text-slate-400">
                  Duration (minutes)
                  <input
                    type="number"
                    min={15}
                    max={240}
                    step={15}
                    value={taskDraft.duration}
                    onChange={(event) =>
                      setTaskDraft((state) => ({
                        ...state,
                        duration: Number(event.target.value),
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
                  />
                </label>
                <label className="block text-sm text-slate-400">
                  Start time
                  <input
                    type="time"
                    value={taskDraft.start}
                    onChange={(event) =>
                      setTaskDraft((state) => ({ ...state, start: event.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
                  />
                </label>
                <label className="block text-sm text-slate-400 md:col-span-1 md:row-span-2">
                  Leverage note
                  <textarea
                    rows={2}
                    value={taskDraft.note}
                    onChange={(event) =>
                      setTaskDraft((state) => ({ ...state, note: event.target.value }))
                    }
                    placeholder="Define success criteria or energy guardrails."
                    className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40 md:h-[96px]"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400"
              >
                Add leverage block
              </button>
            </form>
          </section>

          <aside className="space-y-6 rounded-3xl border border-slate-800 bg-slate-950/60 p-8">
            <div>
              <h2 className="text-2xl font-semibold text-white">Body Battery</h2>
              <p className="mt-2 text-sm text-slate-400">
                Recalibrate your physiology inputs so your mind can push harder without crashing.
              </p>
            </div>

            <div className="grid gap-4">
              <label className="group block rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="flex items-center justify-between text-sm text-slate-400">
                  <span>Sleep quality</span>
                  <span className="font-medium text-emerald-300">{health.sleep.toFixed(1)} hrs</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={9}
                  step={0.1}
                  value={health.sleep}
                  onChange={(event) =>
                    setHealth((state) => ({
                      ...state,
                      sleep: Number(event.target.value),
                    }))
                  }
                  className="mt-4 w-full accent-emerald-400"
                />
              </label>

              <label className="group block rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="flex items-center justify-between text-sm text-slate-400">
                  <span>Hydration</span>
                  <span className="font-medium text-sky-300">
                    {health.hydration} / 8 cups
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={health.hydration}
                  onChange={(event) =>
                    setHealth((state) => ({
                      ...state,
                      hydration: Number(event.target.value),
                    }))
                  }
                  className="mt-4 w-full accent-sky-400"
                />
              </label>

              <label className="group block rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="flex items-center justify-between text-sm text-slate-400">
                  <span>Movement minutes</span>
                  <span className="font-medium text-amber-300">{health.movement} min</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={120}
                  step={5}
                  value={health.movement}
                  onChange={(event) =>
                    setHealth((state) => ({
                      ...state,
                      movement: Number(event.target.value),
                    }))
                  }
                  className="mt-4 w-full accent-amber-400"
                />
              </label>

              <label className="group block rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="flex items-center justify-between text-sm text-slate-400">
                  <span>Mindfulness</span>
                  <span className="font-medium text-purple-300">{health.mindfulness} min</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  step={2}
                  value={health.mindfulness}
                  onChange={(event) =>
                    setHealth((state) => ({
                      ...state,
                      mindfulness: Number(event.target.value),
                    }))
                  }
                  className="mt-4 w-full accent-purple-400"
                />
              </label>

              <label className="group block rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="flex items-center justify-between text-sm text-slate-400">
                  <span>Stress load</span>
                  <span className="font-medium text-rose-300">{health.stress}/10</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={health.stress}
                  onChange={(event) =>
                    setHealth((state) => ({
                      ...state,
                      stress: Number(event.target.value),
                    }))
                  }
                  className="mt-4 w-full accent-rose-400"
                />
              </label>

              <label className="block rounded-2xl border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400">
                Mood headline
                <input
                  value={health.mood}
                  onChange={(event) =>
                    setHealth((state) => ({
                      ...state,
                      mood: event.target.value,
                    }))
                  }
                  className="mt-2 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2 text-sm text-slate-200 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
                />
              </label>
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
              <h3 className="text-base font-semibold text-white">Daily rituals</h3>
              <div className="grid gap-3">
                {habits.map((habit) => (
                  <button
                    key={habit.id}
                    onClick={() => toggleHabit(habit.id)}
                    className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                      habit.completed
                        ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-100"
                        : "border-slate-800 bg-slate-950 hover:border-slate-600"
                    }`}
                  >
                    <span className="mt-1 h-5 w-5 rounded-full border border-current">
                      {habit.completed && <span className="flex h-full w-full items-center justify-center text-xs">✓</span>}
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{habit.name}</p>
                      <p className="text-xs text-slate-400">{habit.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>

        <section className="grid gap-6 rounded-3xl border border-slate-800 bg-slate-950/60 p-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-white">Reflection loop</h2>
                <p className="text-sm text-slate-400">
                  Capture the narrative behind the metrics — the coach will weave these into your action plan.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-2 text-sm text-slate-300">
                {coachResponse
                  ? "Coach synced with your latest reflection."
                  : "Hit sync to brief the coach once ready."}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="block rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Win signal</p>
                <textarea
                  rows={4}
                  value={reflection.wins}
                  onChange={(event) =>
                    setReflection((state) => ({ ...state, wins: event.target.value }))
                  }
                  className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-200 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
                />
              </label>
              <label className="block rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Friction</p>
                <textarea
                  rows={4}
                  value={reflection.blockers}
                  onChange={(event) =>
                    setReflection((state) => ({
                      ...state,
                      blockers: event.target.value,
                    }))
                  }
                  className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-200 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
                />
              </label>
              <label className="block rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Intention</p>
                <textarea
                  rows={4}
                  value={reflection.intention}
                  onChange={(event) =>
                    setReflection((state) => ({
                      ...state,
                      intention: event.target.value,
                    }))
                  }
                  className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-200 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-950/60 p-6">
            <div>
              <h3 className="text-xl font-semibold text-white">AI Performance Coach</h3>
              <p className="mt-2 text-sm text-slate-400">
                Combine your data, narrative, and custom prompt. The coach returns a condensed plan with next experiments.
              </p>
            </div>

            <label className="text-sm text-slate-300">
              Coach briefing
              <textarea
                rows={4}
                value={coachPrompt}
                onChange={(event) => setCoachPrompt(event.target.value)}
                placeholder="What do you want the coach to solve or optimize?"
                className="mt-2 w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-200 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
              />
            </label>

            <button
              onClick={handleCoachRequest}
              disabled={aiLoading}
              className="inline-flex items-center justify-center rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-500/50"
            >
              {aiLoading ? "Calibrating..." : "Sync with coach"}
            </button>

            {aiError && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                {aiError}
              </p>
            )}

            {coachResponse && (
              <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm text-emerald-100">
                <p className="font-semibold uppercase tracking-[0.2em] text-emerald-300">
                  Coach directives
                </p>
                <p className="whitespace-pre-line leading-6">{coachResponse}</p>
              </div>
            )}

            {!coachResponse && !aiLoading && !aiError && (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-5 text-sm text-slate-400">
                The coach uses GPT-4.1-mini. Add your current edge or constraint, sync, and you will get a 3-part plan covering focus, health, and experiments.
              </div>
            )}
          </div>
        </section>

        <footer className="mb-6 flex flex-col items-center justify-between gap-3 rounded-3xl border border-slate-800 bg-slate-950/60 px-6 py-5 text-sm text-slate-400 md:flex-row">
          <p>
            Momentum is custom — run experiments, review the data nightly, and let the coach iterate your playbook.
          </p>
          <p className="text-slate-500">
            Agentic Operating System · Crafted for high-output humans
          </p>
        </footer>
      </main>
    </div>
  );
}
