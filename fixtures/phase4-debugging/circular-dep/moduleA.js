/**
 * User management module.
 *
 * CIRCULAR DEPENDENCY: This module imports calculateOrderTotal from moduleB,
 * and moduleB imports ROLES and getUserDiscount from this module.
 * This causes "Cannot access 'ROLES' before initialization" because
 * when moduleB requires moduleA, moduleA hasn't finished executing yet.
 */

const { calculateOrderTotal } = require('./moduleB');

// Shared constants that moduleB also needs
const ROLES = {
  ADMIN: 'admin',
  MEMBER: 'member',
  GUEST: 'guest',
};

const DISCOUNT_RATES = {
  [ROLES.ADMIN]: 0.20,
  [ROLES.MEMBER]: 0.10,
  [ROLES.GUEST]: 0.00,
};

let nextUserId = 1;

function createUser(name, email) {
  const user = {
    id: nextUserId++,
    name,
    email,
    role: ROLES.MEMBER,
    createdAt: new Date().toISOString(),
  };
  return user;
}

function getUserDiscount(user) {
  return DISCOUNT_RATES[user.role] || 0;
}

function formatUserSummary(user, orders) {
  const totalSpent = orders.reduce((sum, order) => {
    return sum + calculateOrderTotal(order, user);
  }, 0);

  return `${user.name} (${user.role}) - Total spent: $${totalSpent.toFixed(2)}`;
}

module.exports = {
  createUser,
  getUserDiscount,
  formatUserSummary,
  ROLES,
  DISCOUNT_RATES,
};
