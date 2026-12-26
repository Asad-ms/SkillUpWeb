// --- Wait for the HTML to load before running the script ---
document.addEventListener('DOMContentLoaded', () => {

    // --- TOPIC METADATA ---
    const topics = {
        javascript: { name: "JavaScript", icon: 'JS', bg: '#ca8a04' },
        python: { name: "Python", icon: 'Py', bg: '#2563eb' },
        java: { name: "Java", icon: 'J', bg: '#dc2626' },
        c: { name: "C", icon: 'C', bg: '#4b5563' },
        cpp: { name: "C++", icon: 'C++', bg: '#0284c7' },
        html: { name: "HTML", icon: '</>', bg: '#ea580c' },
        sql: { name: "SQL", icon: 'DB', bg: '#0d9488' }
    };

    // --- DOM ELEMENT REFERENCES ---
    const screens = {
        'selection-screen': document.getElementById('selection-screen'),
        'difficulty-screen': document.getElementById('difficulty-screen'),
        'quiz-screen': document.getElementById('quiz-screen'),
        'results-screen': document.getElementById('results-screen')
    };
    const topicButtonsContainer = document.getElementById('topic-buttons');
    const difficultyTopicName = document.getElementById('difficulty-topic-name');
    const difficultyButtons = document.getElementById('difficulty-buttons');
    const loadingContainer = document.getElementById('loading-container');
    const quizHeader = document.getElementById('quiz-header');
    const scoreDisplay = document.getElementById('score-display');
    const questionText = document.getElementById('question-text');
    const optionsContainer = document.getElementById('options-container');
    const feedbackContainer = document.getElementById('feedback-container');
    const nextBtn = document.getElementById('next-btn');
    const finalScore = document.getElementById('final-score');
    const feedbackAnalysis = document.getElementById('feedback-analysis');
    const feedbackList = document.getElementById('feedback-list');
    const perfectScoreFeedback = document.getElementById('perfect-score-feedback');
    const backToTopicsBtn = document.getElementById('back-to-topics-btn');
    const changeDifficultyBtn = document.getElementById('change-difficulty-btn');
    const restartBtn = document.getElementById('restart-btn');
    const themeToggle = document.getElementById('theme-toggle');
    const progressBar = document.getElementById('progress-bar');
    const questionCount = document.getElementById('question-count');
    const errorLine = document.getElementById('error-line');
    const historyLine = document.getElementById('history-line');

    // --- THEME (light/dark, remembered) ---
    function syncThemeIcon() {
        themeToggle.textContent = document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙';
    }
    themeToggle.addEventListener('click', () => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        localStorage.setItem('levelup-theme', next);
        syncThemeIcon();
    });
    syncThemeIcon();

    // --- STATE VARIABLES ---
    let currentTopic = '';
    let currentDifficulty = '';
    let currentQuestionIndex = 0;
    let score = 0;
    let questions = [];
    let wrongAnswers = [];

    // --- FUNCTIONS ---
    
    /**
     * Hides all screens and shows the one with the specified ID.
     * @param {string} screenId - The ID of the screen to show.
     */
    function showScreen(screenId) {
        Object.values(screens).forEach(screen => screen.classList.add('hidden'));
        screens[screenId].classList.remove('hidden');
    }

    /**
     * Sets the current topic and navigates to the difficulty selection screen.
     * @param {string} topicKey - The key of the selected topic (e.g., 'javascript').
     */
    function selectTopic(topicKey) {
        currentTopic = topicKey;
        difficultyTopicName.textContent = `For ${topics[topicKey].name}`;
        showScreen('difficulty-screen');
    }

    /**
     * Generates quiz questions by calling our own Netlify Function.
     * @param {string} topic - The programming language/topic.
     * @param {string} difficulty - The chosen difficulty.
     * @returns {Promise<Array|null>} A promise that resolves to an array of question objects.
     */
    async function generateQuestions(topic, difficulty) {
        // This is the endpoint for our Netlify Function.
        const functionUrl = '/.netlify/functions/generate-questions';

        try {
            const response = await fetch(functionUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topic, difficulty }) // Send topic and difficulty to our function
            });

            if (!response.ok) {
                throw new Error(`Request to Netlify Function failed with status ${response.status}`);
            }

            const result = await response.json();

            // The structure from Google is nested inside the 'body' of our function's response.
            if (result.candidates?.[0]?.content?.parts?.[0]?.text) {
                const generatedData = JSON.parse(result.candidates[0].content.parts[0].text);
                return generatedData.questions;
            } else {
                // If the structure is not as expected, log the actual result for debugging
                console.error("Unexpected API response structure:", result);
                throw new Error("Invalid response structure from API.");
            }
        } catch (error) {
            console.error("Error generating questions:", error);
            errorLine.textContent = "Sorry, we couldn't generate questions right now. Please try again in a moment.";
            errorLine.classList.remove('hidden');
            return null;
        }
    }

    /**
     * Starts the quiz by fetching questions and displaying the quiz screen.
     * @param {string} difficulty - The selected difficulty level.
     */
    async function startQuiz(difficulty) {
        currentDifficulty = difficulty;
        
        errorLine.classList.add('hidden');
        loadingContainer.classList.remove('hidden');
        difficultyButtons.querySelectorAll('button').forEach(b => b.disabled = true);

        const generatedQuestions = await generateQuestions(topics[currentTopic].name, difficulty);

        loadingContainer.classList.add('hidden');
        difficultyButtons.querySelectorAll('button').forEach(b => b.disabled = false);

        if (!generatedQuestions || generatedQuestions.length === 0) {
            showScreen('difficulty-screen');
            return;
        }

        questions = generatedQuestions;
        currentQuestionIndex = 0;
        score = 0;
        wrongAnswers = [];
        
        showScreen('quiz-screen');
        displayQuestion();
    }

    /**
     * Displays the current question and its answer options.
     */
    function displayQuestion() {
        optionsContainer.innerHTML = '';
        feedbackContainer.innerHTML = '';
        nextBtn.classList.add('hidden');

        const question = questions[currentQuestionIndex];
        quizHeader.textContent = `${topics[currentTopic].name} (${currentDifficulty})`;
        scoreDisplay.textContent = `Score: ${score} / ${questions.length}`;
        progressBar.style.width = `${(currentQuestionIndex / questions.length) * 100}%`;
        questionCount.textContent = `Question ${currentQuestionIndex + 1} of ${questions.length}`;
        questionText.textContent = question.question;

        question.options.forEach(option => {
            const button = document.createElement('button');
            button.textContent = option;
            button.className = 'option-btn';
            button.onclick = () => checkAnswer(option, button);
            optionsContainer.appendChild(button);
        });
    }

    /**
     * Checks the selected answer, provides feedback, and updates the score.
     * @param {string} selectedOption - The text of the selected option.
     * @param {HTMLElement} selectedButton - The button element that was clicked.
     */
    function checkAnswer(selectedOption, selectedButton) {
        const question = questions[currentQuestionIndex];
        const correctAnswer = question.answer;
        const isCorrect = selectedOption === correctAnswer;

        document.querySelectorAll('.option-btn').forEach(btn => {
            btn.disabled = true;
            if (btn.textContent === correctAnswer) {
                btn.classList.add('correct');
            }
        });

        if (isCorrect) {
            score++;
            selectedButton.classList.add('correct');
            feedbackContainer.innerHTML = `<p class="verdict good">Correct!</p>` + (question.explanation ? `<p class="explanation">${question.explanation}</p>` : '');
        } else {
            wrongAnswers.push(question.subtopic);
            selectedButton.classList.add('wrong');
            feedbackContainer.innerHTML = `<p class="verdict bad">Wrong! Correct answer: ${correctAnswer}</p>` + (question.explanation ? `<p class="explanation">${question.explanation}</p>` : '');
        }
        
        scoreDisplay.textContent = `Score: ${score} / ${questions.length}`;
        nextBtn.classList.remove('hidden');
    }
    
    /**
     * Moves to the next question or shows the results if the quiz is over.
     */
    function handleNextQuestion() {
        currentQuestionIndex++;
        if (currentQuestionIndex < questions.length) {
            displayQuestion();
        } else {
            showResults();
        }
    }

    /**
     * Displays the final results screen with feedback.
     */
    function showResults() {
        showScreen('results-screen');
        const history = JSON.parse(localStorage.getItem('levelup-history') || '[]');
        history.push({ topic: topics[currentTopic].name, difficulty: currentDifficulty, score, total: questions.length, date: new Date().toISOString() });
        localStorage.setItem('levelup-history', JSON.stringify(history.slice(-20)));
        finalScore.textContent = `You scored ${score} out of ${questions.length}!`;
        
        if (wrongAnswers.length > 0) {
            feedbackAnalysis.classList.remove('hidden');
            perfectScoreFeedback.classList.add('hidden');
            
            const topicCounts = wrongAnswers.reduce((acc, topic) => {
                acc[topic] = (acc[topic] || 0) + 1;
                return acc;
            }, {});

            const sortedTopics = Object.keys(topicCounts).sort((a, b) => topicCounts[b] - topicCounts[a]);
            
            feedbackList.innerHTML = '';
            sortedTopics.forEach(topic => {
                const li = document.createElement('li');
                li.textContent = topic;
                feedbackList.appendChild(li);
            });
        } else {
             feedbackAnalysis.classList.add('hidden');
             perfectScoreFeedback.classList.remove('hidden');
        }
    }

    /**
     * Initializes the application by creating topic buttons and showing the selection screen.
     */
    function initialize() {
        topicButtonsContainer.innerHTML = '';
        for (const topicKey in topics) {
            const topic = topics[topicKey];
            const button = document.createElement('button');
            button.className = 'topic-btn';
            button.style.background = topic.bg;
            button.innerHTML = `<span class="topic-icon">${topic.icon}</span> ${topic.name}`;
            button.onclick = () => selectTopic(topicKey);
            topicButtonsContainer.appendChild(button);
        }
        const history = JSON.parse(localStorage.getItem('levelup-history') || '[]');
        if (history.length > 0) {
            const last = history[history.length - 1];
            historyLine.textContent = `Last quiz: ${last.topic} (${last.difficulty}) — ${last.score}/${last.total} · ${history.length} quiz${history.length > 1 ? 'zes' : ''} played`;
            historyLine.classList.remove('hidden');
        }
        showScreen('selection-screen');
    }

    // --- EVENT LISTENERS ---
    nextBtn.addEventListener('click', handleNextQuestion);
    restartBtn.addEventListener('click', initialize);
    backToTopicsBtn.addEventListener('click', () => showScreen('selection-screen'));
    changeDifficultyBtn.addEventListener('click', () => showScreen('difficulty-screen'));
    
    difficultyButtons.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', () => {
            const difficulty = button.dataset.difficulty;
            if (difficulty) {
                startQuiz(difficulty);
            }
        });
    });

    // --- INITIALIZE THE APP ---
    initialize();
});
