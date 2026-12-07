import { exists, readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import { habitsFile } from "./habitsPaths";

export type TaskType =
  | "Exercise"
  | "Work/Study"
  | "Reading"
  | "Meditation"
  | "Healthy Habit"
  | "Creative Work"
  | "Custom";

export type TaskEntry = {
  id: string;
  taskType: TaskType;
  tokens: number;
  description: string;
  timestamp: string;
};

const TASK_LOG_FILE = "task_log.json";
export const HABITS_LOG_UPDATED_EVENT = "triptych:habits-log-updated";

export function createTaskEntryId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function readTaskLog(): Promise<TaskEntry[]> {
  const path = await habitsFile(TASK_LOG_FILE);
  if (!(await exists(path))) return [];
  try {
    const raw = await readTextFile(path);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TaskEntry[]) : [];
  } catch {
    return [];
  }
}

export async function writeTaskLog(entries: TaskEntry[]): Promise<void> {
  const path = await habitsFile(TASK_LOG_FILE);
  await writeTextFile(path, JSON.stringify(entries, null, 2));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(HABITS_LOG_UPDATED_EVENT));
  }
}

export async function prependTaskLog(entry: TaskEntry): Promise<TaskEntry[]> {
  const next = [entry, ...(await readTaskLog())];
  await writeTaskLog(next);
  return next;
}
