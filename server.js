const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json()); // Allows the server to accept JSON data from the frontend

// Database Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB connected successfully'))
    .catch(err => console.error('MongoDB connection error:', err));

// Routes (We will create this file next)
const journalRoutes = require('./routes/journalRoutes');
app.use('/api/journal', journalRoutes);
const entryRoutes = require('./routes/entryRoutes');
app.use('/api/entries', entryRoutes);

app.get('/', (req, res) => {
    res.send('MoodBoard Backend is running!');
});

app.listen(PORT, () => {
    console.log(`Server is listening on port ${PORT}`);
});