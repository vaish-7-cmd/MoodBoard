document.addEventListener('DOMContentLoaded', () => {
    // === CORE VARIABLES (for text-based entry) ===
    const journalEntryTextarea = document.getElementById('journal-entry');
    const analyzeBtn = document.getElementById('analyze-btn');
    const resultSection = document.getElementById('result-section');
    const moodDisplay = document.getElementById('mood-display');
    const analysisText = document.getElementById('analysis-text');

    // === CORE VARIABLES (for voice note & questions) ===
    const recordBtn = document.getElementById('record-btn');
    const questionsSection = document.getElementById('questions-section');
    const questionsList = document.getElementById('questions-list');
    const saveAnswersBtn = document.getElementById('save-answers-btn');

    // === NAVIGATION VARIABLE (for viewing entries) ===
    // We keep 'viewEntriesBtn' because it exists in index.html for navigation.
    const viewEntriesBtn = document.getElementById('view-entries-btn');
    // NOTE: 'entriesSection' and 'entriesList' variables are REMOVED as they caused the crash.

    // The URLs for your backend API
    const API_URL = 'http://localhost:5000/api/journal/entry';
    const API_URL_VOICE = 'http://localhost:5000/api/journal/voice-entry';
    const API_URL_QUESTIONS = 'http://localhost:5000/api/journal/questions-all';
    const API_URL_SAVE_ENTRY = 'http://localhost:5000/api/entries/save-full-entry';
    // NOTE: API_URL_ALL_ENTRIES is REMOVED as it's only used in journal-history.js now.

    let mediaRecorder;
    let audioChunks = [];

    // Initially hide the "View My Entries" button
    viewEntriesBtn.classList.add('hidden');

    // === EXISTING EVENT LISTENER (for text-based entry) ===
    analyzeBtn.addEventListener('click', async () => {
        const text = journalEntryTextarea.value.trim();

        if (text === '') {
            alert('Please write something in your journal first.');
            return;
        }

        // Hide old results and questions sections (No crash-causing 'entriesSection' here anymore)
        resultSection.classList.add('hidden');
        questionsSection.classList.add('hidden');

        analyzeBtn.textContent = 'Analyzing...';
        analyzeBtn.disabled = true;
        recordBtn.disabled = true;

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text }),
            });

            if (!response.ok) {
                throw new Error(`Server responded with status: ${response.status}`);
            }

            const data = await response.json();
            const mood = data.mood;
            
            displayMoodResult(mood);

        } catch (error) {
            console.error('Error saving journal entry:', error);
            moodDisplay.textContent = '⚠️';
            analysisText.textContent = 'An error occurred. Please try again.';
            resultSection.classList.remove('hidden');
        } finally {
            analyzeBtn.textContent = 'Analyze My Mood';
            analyzeBtn.disabled = false;
            recordBtn.disabled = false;
        }
    });

    // === NEW EVENT LISTENER (for voice note) ===
    recordBtn.addEventListener('click', () => {
        if (mediaRecorder && mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
            recordBtn.textContent = 'Record Voice Note';
            recordBtn.classList.remove('recording');
        } else {
            // Hide old results and questions sections (No crash-causing 'entriesSection' here anymore)
            resultSection.classList.add('hidden');
            questionsSection.classList.add('hidden');
            
            navigator.mediaDevices.getUserMedia({ audio: true })
                .then(stream => {
                    mediaRecorder = new MediaRecorder(stream);
                    mediaRecorder.start();
                    recordBtn.textContent = 'Stop Recording';
                    recordBtn.classList.add('recording');
                    analyzeBtn.disabled = true;

                    audioChunks = [];
                    mediaRecorder.ondataavailable = event => {
                        audioChunks.push(event.data);
                    };

                    mediaRecorder.onstop = async () => {
                        const audioBlob = new Blob(audioChunks, { type: 'audio/webm;codecs=opus' });
                        await sendVoiceNote(audioBlob);
                    };
                })
                .catch(err => {
                    console.error('Microphone access denied:', err);
                    alert('Microphone access is required for this feature.');
                });
        }
    });

    // === NEW ASYNC FUNCTION (for sending voice data) ===
    async function sendVoiceNote(audioBlob) {
        recordBtn.textContent = 'Analyzing...';
        recordBtn.disabled = true;
        analyzeBtn.disabled = true;

        const formData = new FormData();
        formData.append('audio', audioBlob, 'journal-entry.webm');

        try {
            const response = await fetch(API_URL_VOICE, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error(`Server responded with status: ${response.status}`);
            }

            const data = await response.json();
            const mood = data.mood;
            displayMoodResult(mood);

        } catch (error) {
            console.error('Error saving voice note:', error);
            moodDisplay.textContent = '⚠️';
            analysisText.textContent = 'An error occurred. Please try again.';
            resultSection.classList.remove('hidden');
        } finally {
            recordBtn.disabled = false;
            analyzeBtn.disabled = false;
            recordBtn.textContent = 'Record Voice Note';
        }
    }

    // === UPDATED FUNCTION (to display mood and questions) ===
    async function displayMoodResult(sentiment) {
        let moodEmoji = '';
        let moodMessage = '';
        
        const lowerCaseText = journalEntryTextarea.value.trim().toLowerCase();

        // Map keywords to specific emotions
        const keywordMap = {
            'scared': { emoji: '😨', message: 'It sounds like you are scared. Acknowledge your fear, take a deep breath, and remember that you are in control.' },
            'afraid': { emoji: '😨', message: 'It sounds like you are afraid. Acknowledge your fear, take a deep breath, and remember that you are in control.' },
            'anxious': { emoji: '😟', message: 'It sounds like you are feeling anxious. Try focusing on the present moment and a few deep breaths to help ground yourself.' },
            'stressed': { emoji: '😥', message: 'It sounds like you are feeling stressed. It can be helpful to find a quiet space or take a short break.' },
            'sad': { emoji: '😔', message: 'It sounds like you are feeling sad. It is okay to feel this way. Remember to be kind to yourself.' },
            'down': { emoji: '😔', message: 'It sounds like you are feeling down. Remember to take care of yourself.' },
            'angry': { emoji: '😡', message: 'It sounds like you are feeling angry. It can be helpful to express your feelings in a healthy way.' },
            'peaceful': { emoji: '🧘', message: 'It sounds like you are feeling peaceful. This is a wonderful state to be in. Savor the tranquility.' },
            'calm': { emoji: '😌', message: 'It sounds like you are feeling calm. This sense of serenity can be a great foundation for a productive day.' },
            'numb': { emoji: '😶', message: 'It sounds like you are feeling numb. Sometimes this can be a difficult feeling to process. It is okay to seek support if you need it.' }
        };

        // First, check for specific keywords in the user's input
        let specificMoodFound = false;
        for (const keyword in keywordMap) {
            if (lowerCaseText.includes(keyword)) {
                moodEmoji = keywordMap[keyword].emoji;
                moodMessage = keywordMap[keyword].message;
                specificMoodFound = true;
                break;
            }
        }

        // If no specific keyword is found, fall back to the general sentiment from the API
        if (!specificMoodFound) {
            if (sentiment === 'positive') {
                moodEmoji = '😊';
                moodMessage = 'You seem to be in a great mood!';
            } else if (sentiment === 'negative') {
                moodEmoji = '😔';
                moodMessage = 'It sounds like you are feeling down. Remember to take care of yourself.';
            } else {
                moodEmoji = '😐';
                moodMessage = 'Your mood seems neutral. What are your plans for the day?';
            }
        }
        
        moodDisplay.textContent = moodEmoji;
        analysisText.textContent = moodMessage;
        resultSection.classList.remove('hidden'); // Show mood analysis

        // NEW: Show the "View My Entries" button after analysis is complete
        viewEntriesBtn.classList.remove('hidden');

        // Fetch and display a reflection question based on the mood
        try {
            const response = await fetch(`${API_URL_QUESTIONS}?mood=${sentiment}`);
            const data = await response.json();
            
            // Clear previous questions
            questionsList.innerHTML = '';
            
            // Create a new element for each question
            data.questions.forEach(q => {
                const questionP = document.createElement('p');
                questionP.textContent = q;
                const answerTextarea = document.createElement('textarea');
                answerTextarea.placeholder = "Your answer here...";
                
                questionsList.appendChild(questionP);
                questionsList.appendChild(answerTextarea);
            });

            questionsSection.classList.remove('hidden'); // Show the new section
            saveAnswersBtn.classList.remove('hidden');
            viewEntriesBtn.classList.remove('hidden');
        } catch (error) {
            console.error('Error fetching questions:', error);
            questionsList.textContent = 'Take some time to reflect on your day.';
            questionsSection.classList.remove('hidden');
            viewEntriesBtn.classList.remove('hidden');
        }
    }

    // === NEW EVENT LISTENER (for saving answers) ===
    saveAnswersBtn.addEventListener('click', async () => {
        const questions = [];
        const answers = [];
        const questionElements = questionsList.querySelectorAll('p');
        const answerTextareas = questionsList.querySelectorAll('textarea');
    
        questionElements.forEach(p => questions.push(p.textContent));
        answerTextareas.forEach(textarea => answers.push(textarea.value.trim()));
    
        // Combine questions and answers into a single array of objects
        const formattedAnswers = questions.map((q, index) => ({
            question: q,
            answer: answers[index]
        }));
    
        // Get the mood from the current mood display
        const mood = moodDisplay.textContent; 
    
        // Get the original journal entry text
        const journalEntry = journalEntryTextarea.value.trim();
    
        try {
            const response = await fetch(API_URL_SAVE_ENTRY, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mood, journalEntry, answers: formattedAnswers })
            });
    
            if (!response.ok) {
                throw new Error(`Server responded with status: ${response.status}`);
            }
    
            const data = await response.json();
            alert(data.message);
    
            // Optionally, clear the UI after saving
            journalEntryTextarea.value = '';
            questionsList.innerHTML = '';
            resultSection.classList.add('hidden');
            questionsSection.classList.add('hidden');
    
        } catch (error) {
            console.error('Error saving full journal entry:', error);
            alert('An error occurred while saving your entry. Please try again.');
        }
    });

    // === NEW HELPER FUNCTION to map mood to an emoji ===
    function getEmojiForMood(mood) {
        switch (mood) {
            case 'positive':
                return '😊';
            case 'negative':
                return '😔';
            case 'neutral':
                return '😐';
            case '😨':
                return '😨';
            case '😟':
                return '😟';
            case '😥':
                return '😥';
            case 'sad':
            case '😔':
                return '😔';
            case '😡':
                return '😡';
            case '🧘':
                return '🧘';
            case '😌':
                return '😌';
            case '😶':
                return '😶';
            default:
                return '❓';
        }
    }
    
    // === NEW NAVIGATION EVENT LISTENER (to view entries) ===
    // This now just navigates the user to the new page.
    viewEntriesBtn.addEventListener('click', () => {
        window.location.href = 'journal-history.html';
    });
});