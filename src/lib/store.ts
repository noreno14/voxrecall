import type { Card } from "./cards";

export type VerdictValue = "correct" | "partial" | "incorrect";

export interface Attempt {
  cardId: number;
  topic: string;
  mode: string;
  transcript: string;
  verdict: VerdictValue | null;
  grader: "llm" | "self";
  hint: string;
  timestamp: number;
  requeue: boolean;
}

export interface SessionStats {
  total: number;
  correct: number;
  partial: number;
  incorrect: number;
  byTopic: Record<string, { total: number; correct: number }>;
}

import * as SQLite from "expo-sqlite";

let db: SQLite.SQLiteDatabase | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync("voxrecall.db");
    await db.execAsync(
      `CREATE TABLE IF NOT EXISTS attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cardId INTEGER NOT NULL,
        topic TEXT NOT NULL,
        mode TEXT NOT NULL,
        transcript TEXT NOT NULL,
        verdict TEXT,
        grader TEXT NOT NULL,
        hint TEXT DEFAULT '',
        timestamp INTEGER NOT NULL,
        requeue INTEGER NOT NULL DEFAULT 0
      )`
    );
    // Make sure requeue column exists (for upgrades)
    try {
      await db.execAsync("ALTER TABLE attempts ADD COLUMN requeue INTEGER NOT NULL DEFAULT 0");
    } catch {
      // column already exists
    }
  }
  return db;
}

export async function loadAttempts(): Promise<void> {
  // No-op: we read on-demand from SQLite
}

export async function saveAttempt(attempt: Attempt): Promise<void> {
  const database = await getDb();
  await database.runAsync(
    `INSERT INTO attempts (cardId, topic, mode, transcript, verdict, grader, hint, timestamp, requeue)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      attempt.cardId,
      attempt.topic,
      attempt.mode,
      attempt.transcript,
      attempt.verdict,
      attempt.grader,
      attempt.hint,
      attempt.timestamp,
      attempt.requeue ? 1 : 0,
    ]
  );
}

export async function getAttempts(): Promise<Attempt[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<{
    cardId: number;
    topic: string;
    mode: string;
    transcript: string;
    verdict: string | null;
    grader: string;
    hint: string;
    timestamp: number;
    requeue: number;
  }>("SELECT * FROM attempts ORDER BY timestamp ASC");
  return rows.map((r) => ({
    cardId: r.cardId,
    topic: r.topic,
    mode: r.mode,
    transcript: r.transcript,
    verdict: r.verdict as VerdictValue | null,
    grader: r.grader as "llm" | "self",
    hint: r.hint,
    timestamp: r.timestamp,
    requeue: r.requeue === 1,
  }));
}

export async function getStats(): Promise<SessionStats> {
  const all = await getAttempts();
  const stats: SessionStats = {
    total: 0,
    correct: 0,
    partial: 0,
    incorrect: 0,
    byTopic: {},
  };

  for (const a of all) {
    stats.total++;
    if (a.verdict === "correct") stats.correct++;
    else if (a.verdict === "partial") stats.partial++;
    else if (a.verdict === "incorrect") stats.incorrect++;

    if (a.topic) {
      if (!stats.byTopic[a.topic]) {
        stats.byTopic[a.topic] = { total: 0, correct: 0 };
      }
      stats.byTopic[a.topic].total++;
      if (a.verdict === "correct") stats.byTopic[a.topic].correct++;
    }
  }

  return stats;
}

export async function clearAttempts(): Promise<void> {
  const database = await getDb();
  await database.execAsync("DELETE FROM attempts");
}

export async function exportAttemptsJSON(): Promise<string> {
  const all = await getAttempts();
  return JSON.stringify(all, null, 2);
}