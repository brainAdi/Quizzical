let quizId = null;
let questions = [];
let currentIndex = 0;
let userAnswers = {};
let timerInterval = null;
let secondsRemaining = 30;
const SECONDS_PER_QUESTION = 30;

document.addEventListener('DOMContentLoaded', async () => {
  // Guard: Redirect if not logged in (taking a quiz requires an account to store scores)
  if (!isLoggedIn()) {
    window.location.href = `/login.html?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    return;
  }

  // Extract Quiz ID from URL params
  const params = new URLSearchParams(window.location.search);
  quizId = params.get('id');

  if (!quizId) {
    showQuizError('No Quiz ID specified in the URL.');
    return;
  }

  // Load Quiz
  await loadQuizData();

  // Wire buttons
  document.getElementById('next-btn').addEventListener('click', handleNextClick);
  document.getElementById('quit-btn').addEventListener('click', () => {
    if (confirm('Are you sure you want to quit this quiz? Your progress will not be saved.')) {
      window.location.href = '/dashboard.html';
    }
  });
  document.getElementById('retry-btn').addEventListener('click', () => {
    window.location.reload();
  });
});

// Load quiz info and list of questions
async function loadQuizData() {
  const loading = document.getElementById('quiz-loading');
  const container = document.getElementById('quiz-container');

  try {
    // 1. Fetch metadata
    const metaRes = await apiFetch(`/quizzes/${quizId}`);
    if (!metaRes.ok) throw new Error('Failed to load quiz details');
    const quizMeta = await metaRes.json();
    document.getElementById('quiz-title').textContent = quizMeta.title;

    // 2. Fetch questions
    const qRes = await apiFetch(`/quizzes/${quizId}/questions`);
    if (!qRes.ok) throw new Error('Failed to load questions');
    questions = await qRes.json();

    loading.classList.add('hidden');

    if (questions.length === 0) {
      showQuizError('This quiz does not contain any questions.');
      return;
    }

    container.classList.remove('hidden');
    
    // Set leaderboard link
    document.getElementById('leaderboard-link').href = `/leaderboard.html?id=${quizId}`;

    // Start playing
    showQuestion(0);

  } catch (error) {
    console.error(error);
    showQuizError(error.message);
  }
}

// Display active question
function showQuestion(index) {
  currentIndex = index;
  const question = questions[index];

  // Update progress numbers
  document.getElementById('quiz-progress-text').textContent = `Question ${index + 1} of ${questions.length}`;
  
  // Progress Bar percentage
  const pct = (index / questions.length) * 100;
  document.getElementById('quiz-progress-bar').style.width = `${pct}%`;

  // Draw question text
  document.getElementById('question-text').textContent = question.question_text;

  // Draw options
  const optionsContainer = document.getElementById('options-container');
  optionsContainer.innerHTML = `
    <button onclick="selectOption('${question.id}', 'A')" id="opt-A" class="option-btn text-left px-6 py-4 rounded-xl text-gray-200 font-medium hover:text-white flex items-center gap-4">
      <span class="w-8 h-8 rounded-lg bg-gray-900 border border-gray-800 text-sm font-bold flex items-center justify-center text-gray-400">A</span>
      <span>${escapeHtml(question.option_a)}</span>
    </button>
    <button onclick="selectOption('${question.id}', 'B')" id="opt-B" class="option-btn text-left px-6 py-4 rounded-xl text-gray-200 font-medium hover:text-white flex items-center gap-4">
      <span class="w-8 h-8 rounded-lg bg-gray-900 border border-gray-800 text-sm font-bold flex items-center justify-center text-gray-400">B</span>
      <span>${escapeHtml(question.option_b)}</span>
    </button>
    <button onclick="selectOption('${question.id}', 'C')" id="opt-C" class="option-btn text-left px-6 py-4 rounded-xl text-gray-200 font-medium hover:text-white flex items-center gap-4">
      <span class="w-8 h-8 rounded-lg bg-gray-900 border border-gray-800 text-sm font-bold flex items-center justify-center text-gray-400">C</span>
      <span>${escapeHtml(question.option_c)}</span>
    </button>
    <button onclick="selectOption('${question.id}', 'D')" id="opt-D" class="option-btn text-left px-6 py-4 rounded-xl text-gray-200 font-medium hover:text-white flex items-center gap-4">
      <span class="w-8 h-8 rounded-lg bg-gray-900 border border-gray-800 text-sm font-bold flex items-center justify-center text-gray-400">D</span>
      <span>${escapeHtml(question.option_d)}</span>
    </button>
  `;

  // Restore answer selection if user previously answered this (e.g. going back, if implemented)
  if (userAnswers[question.id]) {
    highlightSelected(userAnswers[question.id]);
  }

  // Update button text for last question
  const nextBtn = document.getElementById('next-btn');
  if (index === questions.length - 1) {
    nextBtn.innerHTML = `
      Submit Quiz
      <svg class="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
    `;
  } else {
    nextBtn.innerHTML = `
      Next Question
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
    `;
  }

  // Reset and start timer
  startTimer();
}

// Select option action
function selectOption(questionId, optionLetter) {
  userAnswers[questionId] = optionLetter;
  highlightSelected(optionLetter);
}

// Apply visual highlights to option buttons
function highlightSelected(selectedLetter) {
  // Clear other selections
  const buttons = document.querySelectorAll('.option-btn');
  buttons.forEach(btn => btn.classList.remove('selected'));

  // Highlight active option
  const activeBtn = document.getElementById(`opt-${selectedLetter}`);
  if (activeBtn) {
    activeBtn.classList.add('selected');
  }
}

// Timer Logic
function startTimer() {
  clearInterval(timerInterval);
  secondsRemaining = SECONDS_PER_QUESTION;
  updateTimerUI();

  timerInterval = setInterval(() => {
    secondsRemaining--;
    updateTimerUI();

    if (secondsRemaining <= 0) {
      clearInterval(timerInterval);
      // Auto advance on timeout (treat as skipped or empty answer)
      handleTimeout();
    }
  }, 1000);
}

function updateTimerUI() {
  const timerLabel = document.getElementById('quiz-timer');
  timerLabel.textContent = `${secondsRemaining}s`;

  if (secondsRemaining <= 8) {
    timerLabel.className = 'text-md font-mono font-bold text-red-500 animate-pulse';
  } else {
    timerLabel.className = 'text-md font-mono font-bold text-amber-400';
  }
}

function handleTimeout() {
  const currentQuestion = questions[currentIndex];
  // Mark as unanswered if user hasn't selected anything
  if (!userAnswers[currentQuestion.id]) {
    userAnswers[currentQuestion.id] = '';
  }

  alert('Time is up for this question! Advancing to the next.');
  handleNextClick();
}

// Next / Submit Quiz click handler
async function handleNextClick() {
  const currentQuestion = questions[currentIndex];
  
  // Verify user selected an option
  if (!userAnswers[currentQuestion.id]) {
    alert('Please select an option before proceeding.');
    return;
  }

  clearInterval(timerInterval);

  if (currentIndex < questions.length - 1) {
    // Show next question
    showQuestion(currentIndex + 1);
  } else {
    // Last question - Submit answers to backend
    await submitQuiz();
  }
}

// Submit answers to Server
async function submitQuiz() {
  clearInterval(timerInterval);
  
  // Show submission screen
  const container = document.getElementById('quiz-container');
  const resultsContainer = document.getElementById('results-container');
  const loading = document.getElementById('quiz-loading');
  
  container.classList.add('hidden');
  loading.innerHTML = `
    <div class="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
    <p class="text-gray-400">Grading your quiz answers...</p>
  `;
  loading.classList.remove('hidden');

  try {
    const res = await apiFetch(`/quizzes/${quizId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers: userAnswers })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Error submitting answers');

    loading.classList.add('hidden');
    resultsContainer.classList.remove('hidden');

    // Display scores
    document.getElementById('results-score').textContent = `${data.score}/${data.totalQuestions}`;
    const pct = Math.round((data.score / data.totalQuestions) * 100);
    document.getElementById('results-percent').textContent = `${pct}% Correct`;

    // Render radial circle transition
    const circle = document.getElementById('progress-circle');
    const radius = 40;
    const circumference = 2 * Math.PI * radius; // 251.2
    
    // Set circle offset based on percentage
    setTimeout(() => {
      const offset = circumference - (pct / 100) * circumference;
      circle.style.strokeDashoffset = offset;
    }, 100);

    // Dynamic feedbacks
    const titleFeedback = document.getElementById('results-feedback-title');
    const descFeedback = document.getElementById('results-feedback-desc');
    
    if (pct === 100) {
      titleFeedback.textContent = "Flawless Victory! 🎉";
      titleFeedback.className = "text-2xl font-bold text-green-400";
      descFeedback.textContent = "You got every single question correct. Exceptional job!";
    } else if (pct >= 80) {
      titleFeedback.textContent = "Great Score! 🌟";
      titleFeedback.className = "text-2xl font-bold text-indigo-400";
      descFeedback.textContent = "Outstanding knowledge display! You're clearly an expert.";
    } else if (pct >= 50) {
      titleFeedback.textContent = "Nice Attempt! 👍";
      titleFeedback.className = "text-2xl font-bold text-yellow-400";
      descFeedback.textContent = "You passed! Review a bit and try again to secure a perfect score.";
    } else {
      titleFeedback.textContent = "Keep Learning! 📚";
      titleFeedback.className = "text-2xl font-bold text-red-400";
      descFeedback.textContent = "Don't give up! Try playing the quiz again to boost your score.";
    }

  } catch (error) {
    console.error(error);
    loading.classList.add('hidden');
    showQuizError(error.message);
  }
}

// Error state drawing helper
function showQuizError(msg) {
  document.getElementById('quiz-loading').classList.add('hidden');
  document.getElementById('quiz-container').classList.add('hidden');
  document.getElementById('results-container').classList.add('hidden');
  
  const errorBox = document.getElementById('quiz-error');
  errorBox.querySelector('#error-message').textContent = msg;
  errorBox.classList.remove('hidden');
}

// Helper to escape user HTML inputs
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
