require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');

const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const hubRoutes = require('./routes/hubRoutes');
const parcelRoutes = require('./routes/parcelRoutes');

// Register event listeners once at startup
require('./listeners/notificationListener');

const app = express();
const PORT = process.env.PORT || 5000;

// Global middleware
app.use(requestLogger); // first, so every request is logged
app.use(cors({ exposedHeaders: ['X-Cache'] })); // lets the browser read the X-Cache header
app.use(express.json());

// Routes (all under /api/v1)
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);

// 404 for unknown routes, then the global error handler (must be last)
app.use(notFound);
app.use(errorHandler);

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`SwiftParcel API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
