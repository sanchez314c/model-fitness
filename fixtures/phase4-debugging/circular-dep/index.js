/**
 * Entry point for the circular dependency test project.
 *
 * This project has a circular dependency between moduleA and moduleB:
 *   moduleA imports from moduleB
 *   moduleB imports from moduleA
 *
 * This causes "Cannot access 'X' before initialization" at runtime.
 *
 * The fix: extract shared constants/types into moduleC to break the cycle.
 * The public API (what this file imports and uses) must NOT change.
 */

const { createUser, formatUserSummary } = require('./moduleA');
const { createOrder, calculateOrderTotal } = require('./moduleB');

// Create a user
const user = createUser('Alice', 'alice@example.com');
console.log('User:', user.name, '- Role:', user.role);

// Create an order for the user
const order = createOrder(user.id, [
  { name: 'Widget', price: 9.99, quantity: 2 },
  { name: 'Gadget', price: 24.99, quantity: 1 },
]);

// Calculate total (should apply user discount based on role)
const total = calculateOrderTotal(order, user);
console.log('Order total:', total);

// Format summary (uses both user and order data)
const summary = formatUserSummary(user, [order]);
console.log('Summary:', summary);

console.log('ok');
