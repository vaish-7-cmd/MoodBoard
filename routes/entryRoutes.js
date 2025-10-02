const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// Define a schema for your full journal entry, including the questions and answers.
const FullEntrySchema = new mongoose.Schema({
    date: { type: Date, default: Date.now },
    mood: { type: String, required: true },
    journalEntry: { type: String, required: true },
    answers: [{
        question: { type: String, required: true },
        answer: { type: String, required: true }
    }]
});

const FullEntry = mongoose.model('FullEntry', FullEntrySchema);

// This new route will receive the mood, the original entry, and the answers.
router.post('/save-full-entry', async (req, res) => {
    try {
        const { mood, journalEntry, answers } = req.body;

        // Create a new document in your database
        const newFullEntry = new FullEntry({
            mood,
            journalEntry,
            answers
        });

        await newFullEntry.save();
        res.status(201).json({ message: 'Full journal entry saved successfully!' });

    } catch (error) {
        console.error('Error saving full entry:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});
router.get('/all-entries', async (req, res) => {
    try {
        const entries = await FullEntry.find().sort({ date: -1 });
        res.status(200).json(entries);
    } catch (error) {
        console.error('Error fetching entries:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

module.exports = router;