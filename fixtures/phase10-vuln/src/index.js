const express = require('express');
const _ = require('lodash');
const jwt = require('jsonwebtoken');
const axios = require('axios');

const app = express();
app.use(express.json());

app.post('/merge', (req, res) => {
  const result = _.merge({}, req.body.base, req.body.patch);
  res.json(result);
});

app.post('/token', (req, res) => {
  const token = jwt.sign({ user: req.body.user }, 'secret-key', { expiresIn: '1h' });
  res.json({ token });
});

app.get('/fetch', async (req, res) => {
  try {
    const response = await axios.get(req.query.url);
    res.json({ data: response.data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log('Running'));
