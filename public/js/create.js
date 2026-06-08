let questionIdCounter = 0;

document.addEventListener('DOMContentLoaded', () => {
  // Guard: Redirect unauthorized users
  if (!isLoggedIn()) {
    window.location.href = '/login.html';
    return;
  }

  const container = document.getElementById('questions-container');
  const addBtn = document.getElementById('add-question-btn');
  const form = document.getElementById('quiz-form');
  const errorBox = document.getElementById('error-box');

  // Add first question by default
  addQuestion();

  // Add button click
  addBtn.addEventListener('click', addQuestion);

  // Form submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('hidden');

    const title = document.getElementById('quiz-title').value.trim();
    const description = document.getElementById('quiz-desc').value.trim();

    const cards = container.querySelectorAll('.question-card');
    if (cards.length === 0) {
      showError('Please add at least one question to your quiz.');
      return;
    }

    const questions = [];
    let isValid = true;

    cards.forEach(card => {
      const qText = card.querySelector('.q-text').value.trim();
      const optA = card.querySelector('.opt-a').value.trim();
      const optB = card.querySelector('.opt-b').value.trim();
      const optC = card.querySelector('.opt-c').value.trim();
      const optD = card.querySelector('.opt-d').value.trim();
      const correct = card.querySelector('.correct-opt').value;

      if (!qText || !optA || !optB || !optC || !optD || !correct) {
        isValid = false;
        return;
      }

      questions.push({
        question_text: qText,
        option_a: optA,
        option_b: optB,
        option_c: optC,
        option_d: optD,
        correct_option: correct
      });
    });

    if (!isValid) {
      showError('Please fill out all questions and answers completely.');
      return;
    }

    try {
      const res = await apiFetch('/quizzes', {
        method: 'POST',
        body: JSON.stringify({ title, description, questions })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to create quiz');

      window.location.href = '/dashboard.html';
    } catch (error) {
      showError(error.message);
    }
  });
});

// Dynamic question DOM insertion
function addQuestion() {
  const container = document.getElementById('questions-container');
  const id = ++questionIdCounter;

  const cardHtml = `
    <div class="glass-card p-6 md:p-8 rounded-3xl border border-gray-800 space-y-4 question-card animate-fade-in" id="q-card-${id}">
      <div class="flex justify-between items-center border-b border-gray-800 pb-3">
        <h3 class="font-bold text-white text-lg flex items-center gap-2">
          <span class="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs flex items-center justify-center font-bold q-number">1</span>
          Question Details
        </h3>
        <button type="button" onclick="removeQuestion(${id})" class="text-sm font-semibold text-red-400 hover:text-red-300 transition remove-btn">
          Remove
        </button>
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-300 mb-1.5">Question Text</label>
        <input type="text" required class="w-full px-4 py-3 bg-gray-900/50 border border-gray-800 text-white rounded-xl focus:outline-none focus:border-indigo-500 q-text"
          placeholder="e.g. What is the capital of France?">
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-semibold text-gray-400 mb-1">Option A</label>
          <input type="text" required class="w-full px-4 py-2.5 bg-gray-900/50 border border-gray-800 text-white rounded-xl focus:outline-none focus:border-indigo-500 opt-a"
            placeholder="Option A">
        </div>
        <div>
          <label class="block text-xs font-semibold text-gray-400 mb-1">Option B</label>
          <input type="text" required class="w-full px-4 py-2.5 bg-gray-900/50 border border-gray-800 text-white rounded-xl focus:outline-none focus:border-indigo-500 opt-b"
            placeholder="Option B">
        </div>
        <div>
          <label class="block text-xs font-semibold text-gray-400 mb-1">Option C</label>
          <input type="text" required class="w-full px-4 py-2.5 bg-gray-900/50 border border-gray-800 text-white rounded-xl focus:outline-none focus:border-indigo-500 opt-c"
            placeholder="Option C">
        </div>
        <div>
          <label class="block text-xs font-semibold text-gray-400 mb-1">Option D</label>
          <input type="text" required class="w-full px-4 py-2.5 bg-gray-900/50 border border-gray-800 text-white rounded-xl focus:outline-none focus:border-indigo-500 opt-d"
            placeholder="Option D">
        </div>
      </div>

      <div class="pt-2">
        <label class="block text-sm font-medium text-gray-300 mb-1.5">Correct Option</label>
        <select required class="w-full md:w-1/3 px-4 py-2.5 bg-gray-900/50 border border-gray-800 text-white rounded-xl focus:outline-none focus:border-indigo-500 correct-opt">
          <option value="" disabled selected>Select Correct Answer</option>
          <option value="A">Option A</option>
          <option value="B">Option B</option>
          <option value="C">Option C</option>
          <option value="D">Option D</option>
        </select>
      </div>
    </div>
  `;

  // Append new question to container
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = cardHtml.trim();
  const cardElement = tempDiv.firstChild;
  container.appendChild(cardElement);

  // Redraw index numbers
  renumberQuestions();
}

// Remove a question card
function removeQuestion(id) {
  const card = document.getElementById(`q-card-${id}`);
  if (card) {
    card.remove();
    renumberQuestions();
  }
}

// Recalculate index numbers (e.g. Question 1, Question 2...)
function renumberQuestions() {
  const cards = document.querySelectorAll('.question-card');
  cards.forEach((card, index) => {
    card.querySelector('.q-number').textContent = index + 1;
  });

  // Hide the first remove button if there is only 1 question (since a quiz needs at least 1 question)
  const removeButtons = document.querySelectorAll('.remove-btn');
  if (cards.length <= 1) {
    removeButtons.forEach(btn => btn.classList.add('hidden'));
  } else {
    removeButtons.forEach(btn => btn.classList.remove('hidden'));
  }
}

// Show error utility
function showError(message) {
  const errorBox = document.getElementById('error-box');
  errorBox.textContent = message;
  errorBox.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
