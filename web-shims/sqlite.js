// WEB-ONLY in-memory mock of expo-sqlite, implementing just the async API that
// src/lib/store.ts uses (openDatabaseAsync -> execAsync / runAsync / getAllAsync).
let rows = [];
let autoId = 1;

async function openDatabaseAsync(_name) {
  return {
    execAsync: async (sql) => {
      if (/delete\s+from\s+attempts/i.test(sql)) {
        rows = [];
      }
      // CREATE TABLE / ALTER TABLE -> no-op in the in-memory store.
    },
    runAsync: async (sql, params = []) => {
      if (/insert\s+into\s+attempts/i.test(sql)) {
        const [cardId, topic, mode, transcript, verdict, grader, hint, timestamp, requeue] = params;
        rows.push({ id: autoId++, cardId, topic, mode, transcript, verdict, grader, hint, timestamp, requeue });
      }
      return { lastInsertRowId: autoId, changes: 1 };
    },
    getAllAsync: async (_sql) => {
      // store.ts queries: SELECT * FROM attempts ORDER BY timestamp ASC
      return [...rows].sort((a, b) => a.timestamp - b.timestamp);
    },
    closeAsync: async () => {},
  };
}

module.exports = { openDatabaseAsync };
