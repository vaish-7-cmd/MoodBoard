document.addEventListener('DOMContentLoaded', () => {
    const entriesList = document.getElementById('entries-list');
    const backBtn = document.getElementById('back-btn');

    // Helper function to map mood emojis (copy this from your main script)
    function getEmojiForMood(mood) {
        const emojiMap = {
            'positive': '😊',
            'negative': '😔',
            'neutral': '😐',
            // Add any other specific moods from your main script
            'scared': '😨', 'afraid': '😨', 'anxious': '😟',
            'stressed': '😥', 'sad': '😔', 'down': '😔',
            'angry': '😡', 'peaceful': '🧘', 'calm': '😌',
            'numb': '😶'
        };
        return emojiMap[mood.toLowerCase()] || mood || '❓';
    }

    // Retrieve entries from local storage
    const entries = JSON.parse(localStorage.getItem('journalEntries')) || [];

    if (entries.length > 0) {
        entries.forEach(entry => {
            const entryDiv = document.createElement('div');
            entryDiv.classList.add('journal-entry-card');

            const date = new Date(entry.date).toLocaleDateString();
            const moodEmoji = getEmojiForMood(entry.mood);

            let answersHtml = '';
            entry.answers.forEach(a => {
                answersHtml += `<p><strong>${a.question}</strong></p><p>${a.answer}</p>`;
            });

            entryDiv.innerHTML = `
                <h3>Entry on ${date} ${moodEmoji}</h3>
                <p><strong>Your thoughts:</strong> ${entry.journalEntry}</p>
                <div class="answers-section">
                    <h4>Reflection Answers:</h4>
                    ${answersHtml}
                </div>
            `;
            entriesList.appendChild(entryDiv);
        });
    } else {
        entriesList.innerHTML = '<p>No journal entries found.</p>';
    }

    // Event listener for the "Go Back" button
    backBtn.addEventListener('click', () => {
        window.history.back(); // This navigates back to the previous page
    });
});