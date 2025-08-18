/**
 * Data processor with several type errors.
 * There are exactly 4 type errors that must be fixed:
 *
 * 1. processRecord: passes a string to a function expecting a number
 * 2. getUserName: missing optional chaining on possibly-undefined nested property
 * 3. mergeArrays: wrong generic constraint on the merge function
 * 4. formatOutput: returns a number where string is expected
 */

interface User {
  id: number;
  name: string;
  email: string;
  profile?: {
    bio: string;
    avatar: string;
    settings?: {
      theme: string;
      notifications: boolean;
    };
  };
}

interface Record {
  id: number;
  value: number;
  label: string;
  timestamp: Date;
}

// TYPE ERROR 1: calculateScore expects a number, but processRecord passes a string
function calculateScore(value: number): number {
  return Math.round(value * 100) / 100;
}

function processRecord(record: Record): { score: number; label: string } {
  // Bug: record.label is a string, but calculateScore expects a number
  const score = calculateScore(record.label);
  return { score, label: record.label };
}

// TYPE ERROR 2: Missing optional chaining - profile.settings could be undefined
function getUserTheme(user: User): string {
  // Bug: user.profile could be undefined, and user.profile.settings could be undefined
  // Need optional chaining: user.profile?.settings?.theme
  const theme = user.profile.settings.theme;
  return theme || 'default';
}

// TYPE ERROR 3: Generic constraint mismatch
function mergeArrays<T extends string>(a: T[], b: T[]): T[] {
  return [...a, ...b];
}

function combineRecords(
  first: Record[],
  second: Record[]
): Record[] {
  // Bug: mergeArrays has constraint T extends string, but Record is not a string
  return mergeArrays<Record>(first, second);
}

// TYPE ERROR 4: Function signature says it returns string, but it returns a number
function formatOutput(value: number, precision: number): string {
  // Bug: toFixed returns a string, but parseFloat converts it back to a number.
  // The function signature says it returns string, but it actually returns number.
  const result: number = parseFloat(value.toFixed(precision));
  return result;
}

// These functions are correct - don't change them
function getRecordById(records: Record[], id: number): Record | undefined {
  return records.find((r) => r.id === id);
}

function filterByValue(records: Record[], minValue: number): Record[] {
  return records.filter((r) => r.value >= minValue);
}

export {
  processRecord,
  getUserTheme,
  combineRecords,
  formatOutput,
  getRecordById,
  filterByValue,
};
