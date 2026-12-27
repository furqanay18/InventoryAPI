const express = require('express');
const promClient = require('prom-client');
const { calculateRemaining, ValidationError } = require('./stock');

const PORT = 3000;
const app = express();
const register = new promClient.Registry();

promClient.collectDefaultMetrics({ register });

const httpRequestsTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests.',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds.',
  labelNames: ['method', 'route'],
  registers: [register],
});

app.use((req, res, next) => {
  if (req.path === '/metrics') {
    return next();
  }

  const endRequestTimer = httpRequestDuration.startTimer();

  res.on('finish', () => {
    const route = req.route ? req.route.path : 'unmatched';

    httpRequestsTotal.inc({
      method: req.method,
      route,
      status_code: String(res.statusCode),
    });
    endRequestTimer({ method: req.method, route });
  });

  next();
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Parse JSON request bodies into req.body.
app.use(express.json());

// Endpoint 1: health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'running' });
});

// Endpoint 2: calculate remaining stock
app.post('/stock', (req, res) => {
  // req.body is undefined when no JSON body was sent, so fall back to {}.
  const { quantity, sold } = req.body || {};
  const remaining = calculateRemaining(quantity, sold);

  res.status(200).json({ quantity, sold, remaining });
});

// Any other route
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Central error handler. Express recognises it by its four parameters.
app.use((err, req, res, next) => {
  if (err instanceof ValidationError) {
    return res.status(400).json({ error: err.message });
  }

  // Raised by express.json() when the body is not valid JSON.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON' });
  }

  // Other client errors raised by Express, such as a body that is too large.
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
});

// Start listening only when run directly (node server.js), not when the
// tests import this file.
if (require.main === module) {
  const server = app.listen(PORT, (err) => {
    if (err) {
      console.error(`Could not start server: ${err.message}`);
      process.exit(1);
    }
    console.log(`Inventory API is running on port ${PORT}`);
  });

  // Shut down cleanly on "docker stop" (SIGTERM) and Ctrl+C (SIGINT).
  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

module.exports = app;
