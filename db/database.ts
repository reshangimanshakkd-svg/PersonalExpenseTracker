
import { SQLiteDatabase } from 'expo-sqlite';

export async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL
    );
  `);
}

export async function addExpense(
  db: SQLiteDatabase,
  title: string,
  amount: number,
  category: string
) {
  const date = new Date().toISOString().split('T')[0];

  const result = await db.runAsync(
    'INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)',
    [title, amount, category, date]
  );

  return result.lastInsertRowId;
}

export async function getFilteredExpenses(
  db: SQLiteDatabase,
  category: string,
  searchQuery: string
) {
  const search = `%${searchQuery}%`;

  if (category === 'All') {
    return await db.getAllAsync(
      'SELECT * FROM expenses WHERE title LIKE ? ORDER BY id DESC',
      [search]
    );
  }

  return await db.getAllAsync(
    'SELECT * FROM expenses WHERE category = ? AND title LIKE ? ORDER BY id DESC',
    [category, search]
  );
}

export async function getFilteredTotal(
  db: SQLiteDatabase,
  category: string,
  searchQuery: string
) {
  const search = `%${searchQuery}%`;

  let result;

  if (category === 'All') {
    result = await db.getFirstAsync<{ total: number }>(
      'SELECT SUM(amount) as total FROM expenses WHERE title LIKE ?',
      [search]
    );
  } else {
    result = await db.getFirstAsync<{ total: number }>(
      'SELECT SUM(amount) as total FROM expenses WHERE category = ? AND title LIKE ?',
      [category, search]
    );
  }

  return result?.total || 0;
}

export async function updateExpense(
  db: SQLiteDatabase,
  id: number,
  title: string,
  amount: number,
  category: string
) {
  await db.runAsync(
    'UPDATE expenses SET title = ?, amount = ?, category = ? WHERE id = ?',
    [title, amount, category, id]
  );
}

export async function deleteExpense(
  db: SQLiteDatabase,
  id: number
) {
  await db.runAsync(
    'DELETE FROM expenses WHERE id = ?',
    [id]
  );
}