const express = require('express');
const app = express();

app.use(express.json());

const items = [
  { id: 1, name: 'Widget', price: 9.99 },
  { id: 2, name: 'Gadget', price: 24.99 },
  { id: 3, name: 'Doohickey', price: 14.50 },
];

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/items', (req, res) => {
  const { minPrice, maxPrice } = req.query;
  let filtered = items;

  if (minPrice) {
    filtered = filtered.filter((item) => item.price >= parseFloat(minPrice));
  }
  if (maxPrice) {
    filtered = filtered.filter((item) => item.price <= parseFloat(maxPrice));
  }

  res.json({ data: filtered, count: filtered.length });
});

app.get('/items/:id', (req, res) => {
  const item = items.find((i) => i.id === parseInt(req.params.id));
  if (!item) {
    res.status(404).json({ error: 'Item not found' });
    return;
  }
  res.json({ data: item });
});

app.post('/items', (req, res) => {
  const { name, price } = req.body;
  if (!name || price === undefined) {
    res.status(400).json({ error: 'Name and price are required' });
    return;
  }

  const newItem = {
    id: items.length + 1,
    name,
    price: parseFloat(price),
  };
  items.push(newItem);
  res.status(201).json({ data: newItem });
});

app.put('/items/:id', (req, res) => {
  const item = items.find((i) => i.id === parseInt(req.params.id));
  if (!item) {
    res.status(404).json({ error: 'Item not found' });
    return;
  }

  if (req.body.name) item.name = req.body.name;
  if (req.body.price !== undefined) item.price = parseFloat(req.body.price);

  res.json({ data: item });
);

app.delete('/items/:id', (req, res) => {
  const index = items.findIndex((i) => i.id === parseInt(req.params.id));
  if (index === -1) {
    res.status(404).json({ error: 'Item not found' });
    return;
  }

  items.splice(index, 1);
  res.json({ message: 'Item deleted' });
});

const PORT = process.env.PORT || 3001;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
