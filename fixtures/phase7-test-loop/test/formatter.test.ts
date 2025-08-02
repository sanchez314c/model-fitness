import { formatDisplayName, getInitials, formatForSearch } from '../src/formatter';

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`FAIL: ${msg}`);
}

// Test formatDisplayName
assert(formatDisplayName('John', 'Michael', 'Doe') === 'John Michael Doe',
  'Full name with middle');
assert(formatDisplayName('Jane', '', 'Smith') === 'Jane Smith',
  'Name without middle should not have double spaces');

// Test getInitials
assert(getInitials('John', 'Michael', 'Doe') === 'JMD',
  'Initials with middle');
assert(getInitials('Jane', '', 'Smith') === 'JS',
  'Initials without middle should skip empty');

// Test formatForSearch
assert(formatForSearch('John', 'Michael', 'Doe') === 'john michael doe',
  'Search format with middle');
assert(formatForSearch('Jane', '', 'Smith') === 'jane smith',
  'Search format without middle');

console.log('All tests passed');
