const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const fetch = require('node-fetch');
const multer = require('multer');
const fs = require('fs');

const upload = multer({ dest: 'uploads/' });

// Schema for Journal Entry
const JournalEntrySchema = new mongoose.Schema({
    text: { type: String, required: true },
    mood: { type: String, required: true },
    date: { type: Date, default: Date.now },
});

const JournalEntry = mongoose.model('JournalEntry', JournalEntrySchema);

const API_TOKEN = process.env.HUGGING_FACE_API_TOKEN;
const API_URL = "https://api-inference.huggingface.co/models/cardiffnlp/twitter-roberta-base-sentiment-latest";
const STT_API_URL = process.env.STT_API_URL;

// POST route for a text-based journal entry
router.post('/entry', async (req, res) => {
    try {
        const { text } = req.body;

        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${API_TOKEN}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ inputs: text }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Hugging Face API error:', response.status, errorText);
            return res.status(response.status).json({ message: 'API request to Hugging Face failed.' });
        }

        const result = await response.json();
        
        if (!result || !Array.isArray(result) || !Array.isArray(result[0])) {
            console.error('Hugging Face API returned an unexpected data format:', result);
            return res.status(500).json({ message: 'API response format was unexpected.' });
        }

        const sentimentData = result[0];
        
        let topSentiment = { label: 'neutral', score: 0 };
        sentimentData.forEach(item => {
            if (item.score > topSentiment.score) {
                topSentiment = item;
            }
        });
        const mood = topSentiment.label;

        const newEntry = new JournalEntry({ text, mood });
        await newEntry.save();

        res.status(201).json({ message: 'Journal entry saved successfully!', mood });

    } catch (error) {
        console.error('Error saving journal entry:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// POST route for a voice-based journal entry
router.post('/voice-entry', upload.single('audio'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No audio file uploaded.' });
        }

        const audioData = fs.readFileSync(req.file.path);
        const sttResponse = await fetch(STT_API_URL, {
            headers: { Authorization: `Bearer ${API_TOKEN}` },
            method: "POST",
            body: audioData,
        });

        if (!sttResponse.ok) {
            const errorText = await sttResponse.text();
            console.error('STT API error:', sttResponse.status, errorText);
            return res.status(500).json({ message: 'Speech-to-text conversion failed.' });
        }

        const sttResult = await sttResponse.json();
        const text = sttResult.text;

        const sentimentResponse = await fetch(API_URL, {
            headers: {
                Authorization: `Bearer ${API_TOKEN}`,
                "Content-Type": "application/json"
            },
            method: "POST",
            body: JSON.stringify({ inputs: text }),
        });
        const sentimentResult = await sentimentResponse.json();
        const sentimentData = sentimentResult[0];

        let topSentiment = { label: 'neutral', score: 0 };
        sentimentData.forEach(item => {
            if (item.score > topSentiment.score) {
                topSentiment = item;
            }
        });
        const mood = topSentiment.label;

        const newEntry = new JournalEntry({ text, mood });
        await newEntry.save();

        fs.unlinkSync(req.file.path); // Clean up the temporary file

        res.status(201).json({ message: 'Voice entry saved successfully!', mood });

    } catch (error) {
        console.error('Error processing voice entry:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// GET route to fetch all journal entries (for a specific user in a more advanced version)
router.get('/', async (req, res) => {
    try {
        const entries = await JournalEntry.find().sort({ date: -1 });
        res.status(200).json(entries);
    } catch (error) {
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// GET route to fetch a reflection question based on mood
router.get('/questions-all', (req, res) => {
    const mood = req.query.mood;
    const questions = {
        'positive': [
            "What made you feel so great today?",
            "How can you make this feeling last?",
            "What good thing are you looking forward to tomorrow?"
        ],
        'negative': [
            "What can you do to feel better?",
            "Who can you talk to about this?",
            "What's one small thing you can do for yourself right now?"
        ],
        'neutral': [
            "What is one thing that made you smile today?",
            "What are your plans for the rest of the day?",
            "What is something you're grateful for right now?",
            "What is one thing you can do to make your day better?",
            "What is one thing you learned today?",
            "What is one thing you can look forward to tomorrow?"
        ],
         'scared': [
            "What specific thought or situation is making you feel scared?",
            "What is one small step you can take right now to feel safer?",
            "Who can you reach out to for support or reassurance?",
            "What positive outcome can you visualize to counter your fear?",
            "How have you successfully managed fear in the past?",
            "What grounding techniques can you use to calm yourself?"
        ],
        'anxious': [
            "What is the source of your anxiety today?",
            "Can you identify any physical sensations you're experiencing right now?",
            "What is one calming activity you can do in the next five minutes?",
            "What positive affirmations can you repeat to yourself?",
            " What is one thing you can control in this situation?",
            "How can you break down the situation into smaller, manageable steps?"
        ],
        'angry': [
            "What triggered your anger today?",
            "Is there a different way to look at the situation?",
            "What is a healthy way to release this anger?",
            "What can you do to calm down right now?",
            "How can you express your feelings without hurting others?",
            "What would your feedback be after rewinding the situation that made you anger?"
        ],
        'peaceful': [
            "What contributed to this peaceful feeling?",
            "Can you describe the environment around you that is supporting this feeling?",
            "How can you bring this peaceful feeling into your future?",
            "What activities help you maintain this sense of peace?",
            "Who in your life helps you feel peaceful and calm?",
            "What is one thing you can do to nurture this peaceful state?"
        ],
         'numb': [
            "What do you think caused this feeling of numbness?",
            "How would you like to feel instead?",
            "What is one simple action you can take to reconnect with your emotions?",
            "What activities or people usually help you feel more alive?",
            "Can you identify any physical sensations in your body right now?",
            "What is one small step you can take to break through this numbness?"
        ],
        'sad': [
            "What event or thought led to you feeling sad?",
            "Is there something you can do to comfort yourself right now?",
            "Who or what brings you happiness, and can you connect with them soon?",
            "What is one positive thing you can focus on, even if it's small?",
            "How can you express your sadness in a healthy way?",
            "What is one thing you can do to take care of yourself today?"
        ]
    };

    if (questions[mood]) {
        res.status(200).json({ questions: questions[mood] });
    } else {
        res.status(404).json({ message: "Mood not found." });
    }
});


module.exports = router;