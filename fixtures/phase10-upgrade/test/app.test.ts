import { execSync } from 'child_process';

function run(args: string): string {
  return execSync(`npx tsx src/cli.ts ${args}`, { encoding: 'utf-8' }).trim();
}

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`FAIL: ${msg}`);
}

// Test greet
const greetOutput = run('greet World');
assert(greetOutput.includes('Hello') && greetOutput.includes('World'), 'Greet works');

// Test greet --loud
const loudOutput = run('greet world --loud');
assert(loudOutput.includes('WORLD'), 'Loud greet works');

// Test count
const countOutput = run('count 3');
assert(countOutput.includes('1') && countOutput.includes('2') && countOutput.includes('3'), 'Count works');

console.log('All tests passed');
