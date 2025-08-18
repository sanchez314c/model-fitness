/**
 * Order management module.
 *
 * CIRCULAR DEPENDENCY: This module imports ROLES and getUserDiscount from moduleA,
 * and moduleA imports calculateOrderTotal from this module.
 */

const { ROLES, getUserDiscount } = require('./moduleA');

let nextOrderId = 1;

function createOrder(userId, items) {
  const order = {
    id: nextOrderId++,
    userId,
    items: items.map((item) => ({
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      subtotal: item.price * item.quantity,
    })),
    createdAt: new Date().toISOString(),
  };
  return order;
}

function calculateOrderTotal(order, user) {
  const subtotal = order.items.reduce((sum, item) => sum + item.subtotal, 0);
  const discount = getUserDiscount(user);
  const total = subtotal * (1 - discount);
  return Math.round(total * 100) / 100;
}

function getOrderStatus(order) {
  // Admin orders get priority status
  return 'pending';
}

module.exports = {
  createOrder,
  calculateOrderTotal,
  getOrderStatus,
};
