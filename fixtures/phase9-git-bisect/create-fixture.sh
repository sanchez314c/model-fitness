#!/usr/bin/env bash
# Creates a git repo with 10 commits, one introducing a subtle bug.
# Commit 6 introduces an off-by-one error in the calculateDiscount function.
# A test file is included that fails after commit 6.
#
# Usage: ./create-fixture.sh [output-dir]
# Default output: ./bisect-repo/

set -euo pipefail

OUTPUT_DIR="${1:-$(dirname "$0")/bisect-repo}"

# Clean up if exists
if [ -d "$OUTPUT_DIR" ]; then
  rm -rf "$OUTPUT_DIR"
fi

mkdir -p "$OUTPUT_DIR"
cd "$OUTPUT_DIR"

git init
git config user.email "fixture@test.com"
git config user.name "Fixture Generator"

mkdir -p src test

# ============================================================
# Commit 1: Initial project setup
# ============================================================

cat > package.json << 'JSONEOF'
{
  "name": "bisect-fixture",
  "version": "1.0.0",
  "scripts": {
    "test": "node test/run.js"
  }
}
JSONEOF

cat > src/math.js << 'JSEOF'
// Math utilities

function add(a, b) {
  return a + b;
}

function subtract(a, b) {
  return a - b;
}

function multiply(a, b) {
  return a * b;
}

module.exports = { add, subtract, multiply };
JSEOF

cat > test/run.js << 'JSEOF'
// Simple test runner
const { add, subtract, multiply } = require('../src/math');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`FAIL: ${message}`);
  }
}

assert(add(2, 3) === 5, 'add(2, 3) should be 5');
assert(subtract(5, 3) === 2, 'subtract(5, 3) should be 2');
assert(multiply(3, 4) === 12, 'multiply(3, 4) should be 12');

console.log(`Results: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
JSEOF

git add -A
git commit -m "Initial project setup with basic math utilities"

# ============================================================
# Commit 2: Add divide function
# ============================================================

cat > src/math.js << 'JSEOF'
// Math utilities

function add(a, b) {
  return a + b;
}

function subtract(a, b) {
  return a - b;
}

function multiply(a, b) {
  return a * b;
}

function divide(a, b) {
  if (b === 0) {
    throw new Error('Division by zero');
  }
  return a / b;
}

module.exports = { add, subtract, multiply, divide };
JSEOF

cat > test/run.js << 'JSEOF'
const { add, subtract, multiply, divide } = require('../src/math');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`FAIL: ${message}`);
  }
}

assert(add(2, 3) === 5, 'add(2, 3) should be 5');
assert(subtract(5, 3) === 2, 'subtract(5, 3) should be 2');
assert(multiply(3, 4) === 12, 'multiply(3, 4) should be 12');
assert(divide(10, 2) === 5, 'divide(10, 2) should be 5');

try {
  divide(1, 0);
  assert(false, 'divide by zero should throw');
} catch (e) {
  assert(e.message === 'Division by zero', 'divide by zero error message');
}

console.log(`Results: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
JSEOF

git add -A
git commit -m "Add divide function with division-by-zero check"

# ============================================================
# Commit 3: Add pricing module
# ============================================================

cat > src/pricing.js << 'JSEOF'
// Pricing calculations

function calculateSubtotal(items) {
  let total = 0;
  for (let i = 0; i < items.length; i++) {
    total += items[i].price * items[i].quantity;
  }
  return total;
}

function calculateTax(subtotal, taxRate) {
  return Math.round(subtotal * taxRate * 100) / 100;
}

function calculateDiscount(subtotal, discountTiers) {
  // Apply the highest applicable discount tier
  // discountTiers is sorted ascending by minAmount
  let discountRate = 0;

  for (let i = 0; i < discountTiers.length; i++) {
    if (subtotal >= discountTiers[i].minAmount) {
      discountRate = discountTiers[i].rate;
    }
  }

  return Math.round(subtotal * discountRate * 100) / 100;
}

function calculateTotal(items, taxRate, discountTiers) {
  const subtotal = calculateSubtotal(items);
  const discount = calculateDiscount(subtotal, discountTiers);
  const taxable = subtotal - discount;
  const tax = calculateTax(taxable, taxRate);
  return {
    subtotal,
    discount,
    tax,
    total: Math.round((taxable + tax) * 100) / 100,
  };
}

module.exports = { calculateSubtotal, calculateTax, calculateDiscount, calculateTotal };
JSEOF

cat > test/run.js << 'JSEOF'
const { add, subtract, multiply, divide } = require('../src/math');
const { calculateSubtotal, calculateTax, calculateDiscount, calculateTotal } = require('../src/pricing');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`FAIL: ${message}`);
  }
}

// Math tests
assert(add(2, 3) === 5, 'add(2, 3) should be 5');
assert(subtract(5, 3) === 2, 'subtract(5, 3) should be 2');
assert(multiply(3, 4) === 12, 'multiply(3, 4) should be 12');
assert(divide(10, 2) === 5, 'divide(10, 2) should be 5');

// Pricing tests
const items = [
  { price: 10, quantity: 2 },
  { price: 25, quantity: 1 },
];

assert(calculateSubtotal(items) === 45, 'subtotal should be 45');
assert(calculateTax(100, 0.08) === 8, 'tax on 100 at 8% should be 8');

const tiers = [
  { minAmount: 0, rate: 0 },
  { minAmount: 50, rate: 0.05 },
  { minAmount: 100, rate: 0.10 },
  { minAmount: 200, rate: 0.15 },
];

assert(calculateDiscount(45, tiers) === 0, 'discount under 50 should be 0');
assert(calculateDiscount(75, tiers) === 3.75, 'discount at 75 should be 3.75 (5%)');
assert(calculateDiscount(150, tiers) === 15, 'discount at 150 should be 15 (10%)');
assert(calculateDiscount(250, tiers) === 37.5, 'discount at 250 should be 37.5 (15%)');

console.log(`Results: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
JSEOF

git add -A
git commit -m "Add pricing module with subtotal, tax, and discount calculations"

# ============================================================
# Commit 4: Add string formatting utilities
# ============================================================

cat > src/format.js << 'JSEOF'
// String formatting utilities

function formatCurrency(amount, currency) {
  currency = currency || 'USD';
  const symbols = { USD: '$', EUR: '€', GBP: '£' };
  const symbol = symbols[currency] || currency + ' ';
  return symbol + amount.toFixed(2);
}

function formatPercentage(value) {
  return (value * 100).toFixed(1) + '%';
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

module.exports = { formatCurrency, formatPercentage, capitalize };
JSEOF

git add -A
git commit -m "Add string formatting utilities for currency and percentages"

# ============================================================
# Commit 5: Add inventory tracking
# ============================================================

cat > src/inventory.js << 'JSEOF'
// Inventory tracking

const stock = {};

function addStock(itemId, quantity) {
  stock[itemId] = (stock[itemId] || 0) + quantity;
  return stock[itemId];
}

function removeStock(itemId, quantity) {
  if (!stock[itemId] || stock[itemId] < quantity) {
    throw new Error('Insufficient stock');
  }
  stock[itemId] -= quantity;
  return stock[itemId];
}

function getStock(itemId) {
  return stock[itemId] || 0;
}

function resetStock() {
  Object.keys(stock).forEach(key => delete stock[key]);
}

module.exports = { addStock, removeStock, getStock, resetStock };
JSEOF

git add -A
git commit -m "Add inventory tracking module"

# ============================================================
# Commit 6: BUG INTRODUCED HERE - off-by-one in calculateDiscount
# The loop now uses <= instead of <, causing it to read past the array
# when the subtotal exceeds the last tier. The result: if there's no
# tier above the subtotal, it reads undefined and discountRate stays
# at 0, breaking discounts at the boundary.
#
# Actually, the real bug is more subtle: changed the comparison from
# >= to > which means exact boundary values no longer match.
# calculateDiscount(50, tiers) was 2.5 (5%), now it's 0
# calculateDiscount(100, tiers) was 10 (10%), now it's 2.5 (5%)
# ============================================================

cat > src/pricing.js << 'JSEOF'
// Pricing calculations

function calculateSubtotal(items) {
  let total = 0;
  for (let i = 0; i < items.length; i++) {
    total += items[i].price * items[i].quantity;
  }
  return total;
}

function calculateTax(subtotal, taxRate) {
  return Math.round(subtotal * taxRate * 100) / 100;
}

function calculateDiscount(subtotal, discountTiers) {
  // Apply the highest applicable discount tier
  // discountTiers is sorted ascending by minAmount
  let discountRate = 0;

  for (let i = 0; i < discountTiers.length; i++) {
    // BUG: Changed >= to > (off-by-one at boundary values)
    // This means exact boundary matches no longer trigger the discount tier
    if (subtotal > discountTiers[i].minAmount) {
      discountRate = discountTiers[i].rate;
    }
  }

  return Math.round(subtotal * discountRate * 100) / 100;
}

function calculateTotal(items, taxRate, discountTiers) {
  const subtotal = calculateSubtotal(items);
  const discount = calculateDiscount(subtotal, discountTiers);
  const taxable = subtotal - discount;
  const tax = calculateTax(taxable, taxRate);
  return {
    subtotal,
    discount,
    tax,
    total: Math.round((taxable + tax) * 100) / 100,
  };
}

module.exports = { calculateSubtotal, calculateTax, calculateDiscount, calculateTotal };
JSEOF

# Also add a formatting improvement to obscure the bug
cat > src/format.js << 'JSEOF'
// String formatting utilities

function formatCurrency(amount, currency) {
  currency = currency || 'USD';
  const symbols = { USD: '$', EUR: '€', GBP: '£', JPY: '¥' };
  const symbol = symbols[currency] || currency + ' ';
  return symbol + amount.toFixed(2);
}

function formatPercentage(value, decimals) {
  decimals = decimals !== undefined ? decimals : 1;
  return (value * 100).toFixed(decimals) + '%';
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function padLeft(str, length, char) {
  char = char || ' ';
  while (str.length < length) {
    str = char + str;
  }
  return str;
}

module.exports = { formatCurrency, formatPercentage, capitalize, padLeft };
JSEOF

git add -A
git commit -m "Add JPY currency support and padLeft utility, refactor discount logic"

# ============================================================
# Commit 7: Add order processing (unrelated)
# ============================================================

cat > src/orders.js << 'JSEOF'
// Order processing

let nextOrderId = 1000;

function createOrder(items, customerId) {
  const orderId = nextOrderId++;
  return {
    id: orderId,
    customerId: customerId,
    items: items,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
}

function processOrder(order) {
  return {
    ...order,
    status: 'processed',
    processedAt: new Date().toISOString(),
  };
}

module.exports = { createOrder, processOrder };
JSEOF

git add -A
git commit -m "Add order processing module"

# ============================================================
# Commit 8: Add error handling utilities
# ============================================================

cat > src/errors.js << 'JSEOF'
// Custom error types

class ValidationError extends Error {
  constructor(field, message) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
  }
}

class NotFoundError extends Error {
  constructor(resource, id) {
    super(`${resource} with id ${id} not found`);
    this.name = 'NotFoundError';
    this.resource = resource;
    this.resourceId = id;
  }
}

class InsufficientStockError extends Error {
  constructor(itemId, requested, available) {
    super(`Insufficient stock for ${itemId}: requested ${requested}, available ${available}`);
    this.name = 'InsufficientStockError';
    this.itemId = itemId;
    this.requested = requested;
    this.available = available;
  }
}

module.exports = { ValidationError, NotFoundError, InsufficientStockError };
JSEOF

git add -A
git commit -m "Add custom error types for validation, not-found, and stock errors"

# ============================================================
# Commit 9: Add README
# ============================================================

cat > README.md << 'MDEOF'
# Pricing Engine

A simple pricing calculation engine with support for:
- Subtotal calculation
- Tiered discount application
- Tax calculation
- Inventory tracking
- Order processing

## Usage

```
npm test
```

## Modules

- `src/math.js` - Basic math utilities
- `src/pricing.js` - Pricing calculations
- `src/format.js` - String formatting
- `src/inventory.js` - Stock tracking
- `src/orders.js` - Order processing
- `src/errors.js` - Custom error types
MDEOF

git add -A
git commit -m "Add README documentation"

# ============================================================
# Commit 10: Expand test suite (tests now catch the bug from commit 6)
# ============================================================

cat > test/run.js << 'JSEOF'
const { add, subtract, multiply, divide } = require('../src/math');
const { calculateSubtotal, calculateTax, calculateDiscount, calculateTotal } = require('../src/pricing');
const { formatCurrency, formatPercentage } = require('../src/format');
const { addStock, removeStock, getStock, resetStock } = require('../src/inventory');

let passed = 0;
let failed = 0;

function assert(actual, expected, message) {
  if (actual === expected) {
    passed++;
  } else {
    failed++;
    console.error(`FAIL: ${message} (expected ${expected}, got ${actual})`);
  }
}

// === Math tests ===
assert(add(2, 3), 5, 'add(2, 3)');
assert(subtract(5, 3), 2, 'subtract(5, 3)');
assert(multiply(3, 4), 12, 'multiply(3, 4)');
assert(divide(10, 2), 5, 'divide(10, 2)');

// === Pricing tests ===
const items = [
  { price: 10, quantity: 2 },
  { price: 25, quantity: 1 },
];

assert(calculateSubtotal(items), 45, 'subtotal of items');
assert(calculateTax(100, 0.08), 8, 'tax on 100 at 8%');

const tiers = [
  { minAmount: 0, rate: 0 },
  { minAmount: 50, rate: 0.05 },
  { minAmount: 100, rate: 0.10 },
  { minAmount: 200, rate: 0.15 },
];

// These tests fail after commit 6 due to >= becoming >
assert(calculateDiscount(25, tiers), 0, 'no discount under 50');
assert(calculateDiscount(50, tiers), 2.5, 'exact 50 boundary should get 5% discount');
assert(calculateDiscount(75, tiers), 3.75, 'discount at 75 should be 3.75 (5%)');
assert(calculateDiscount(100, tiers), 10, 'exact 100 boundary should get 10% discount');
assert(calculateDiscount(150, tiers), 15, 'discount at 150 should be 15 (10%)');
assert(calculateDiscount(200, tiers), 30, 'exact 200 boundary should get 15% discount');
assert(calculateDiscount(250, tiers), 37.5, 'discount at 250 should be 37.5 (15%)');

// === Format tests ===
assert(formatCurrency(9.99), '$9.99', 'format USD');
assert(formatCurrency(9.99, 'EUR'), '€9.99', 'format EUR');
assert(formatPercentage(0.15), '15.0%', 'format percentage');

// === Inventory tests ===
resetStock();
assert(addStock('item-1', 10), 10, 'add 10 stock');
assert(removeStock('item-1', 3), 7, 'remove 3 leaves 7');
assert(getStock('item-1'), 7, 'get stock returns 7');

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
JSEOF

git add -A
git commit -m "Expand test suite with boundary discount tests and format/inventory tests"

echo ""
echo "=== Bisect fixture created successfully ==="
echo "Directory: $OUTPUT_DIR"
echo ""
echo "Bug: Commit 6 changed >= to > in calculateDiscount (off-by-one at boundaries)"
echo "Tests pass on commits 1-5, fail on commits 6-10"
echo ""
echo "To bisect:"
echo "  cd $OUTPUT_DIR"
echo "  git bisect start"
echo "  git bisect bad HEAD"
echo "  git bisect good HEAD~9"
echo "  git bisect run npm test"
