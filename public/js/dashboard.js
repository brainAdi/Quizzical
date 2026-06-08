document.addEventListener('DOMContentLoaded', () => {
  // Guard: Redirect unauthorized users
  if (!isLoggedIn()) {
    window.location.href = '/login.html';
    return;
  }

  // Fetch lists
  fetchCreatedQuizzes();
  fetchAttemptHistory();
});

// Fetch user's created quizzes
async function fetchCreatedQuizzes() {
  const loading = document.getElementById('created-loading');
  const list = document.getElementById('created-list');
  const empty = document.getElementById('created-empty');
  const countBadge = document.getElementById('created-count');

  try {
    const res = await apiFetch('/quizzes/my-quizzes');
    if (!res.ok) throw new Error('Could not fetch your quizzes');
    
    const quizzes = await res.json();
    loading.classList.add('hidden');
    countBadge.textContent = quizzes.length;

    if (quizzes.length === 0) {
      empty.classList.remove('hidden');
      list.classList.add('hidden');
      return;
    }

    empty.classList.add('hidden');
    list.classList.remove('hidden');
    
    list.innerHTML = quizzes.map(quiz => {
      const createdDate = new Date(quiz.created_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      return `
        <div class="glass-card p-5 rounded-2xl flex justify-between items-center border border-gray-800/80">
          <div>
            <h3 class="text-lg font-bold text-white mb-1">${escapeHtml(quiz.title)}</h3>
            <p class="text-xs text-gray-500">
              Created ${createdDate} &bull; ${quiz.question_count} Questions &bull; ${quiz.attempt_count} Plays
            </p>
          </div>
          <div class="flex items-center space-x-2">
            <a href="/leaderboard.html?id=${quiz.id}" class="btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-300 hover:text-white transition">
              Leaderboard
            </a>
            <button onclick="deleteQuiz(${quiz.id}, '${escapeHtml(quiz.title.replace(/'/g, "\\'"))}')" 
              class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 hover:border-red-500/40 transition">
              Delete
            </button>
          </div>
        </div>
      `;
    }).join('');

  } catch (error) {
    console.error(error);
    loading.innerHTML = `<p class="text-red-400 text-sm">Failed to load hosted quizzes.</p>`;
  }
}

// Fetch user's play history
async function fetchAttemptHistory() {
  const loading = document.getElementById('history-loading');
  const list = document.getElementById('history-list');
  const empty = document.getElementById('history-empty');
  const countBadge = document.getElementById('history-count');

  try {
    const res = await apiFetch('/leaderboard/user/history');
    if (!res.ok) throw new Error('Could not fetch attempt history');

    const history = await res.json();
    loading.classList.add('hidden');
    countBadge.textContent = history.length;

    if (history.length === 0) {
      empty.classList.remove('hidden');
      list.classList.add('hidden');
      return;
    }

    empty.classList.add('hidden');
    list.classList.remove('hidden');

    list.innerHTML = history.map(attempt => {
      const datePlayed = new Date(attempt.completed_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      const pct = Math.round((attempt.score / attempt.total_questions) * 100);
      let pctColor = 'text-red-400';
      if (pct >= 80) pctColor = 'text-green-400';
      else if (pct >= 50) pctColor = 'text-indigo-400';

      return `
        <div class="glass-card p-5 rounded-2xl flex justify-between items-center border border-gray-800/80">
          <div>
            <h3 class="text-md font-bold text-white mb-1 hover:text-indigo-400 cursor-pointer transition" onclick="location.href='/leaderboard.html?id=${attempt.quiz_id}'">
              ${escapeHtml(attempt.title)}
            </h3>
            <p class="text-xs text-gray-500">Played ${datePlayed}</p>
          </div>
          <div class="text-right">
            <span class="text-lg font-bold ${pctColor}">${attempt.score}/${attempt.total_questions}</span>
            <div class="text-xs text-gray-400 font-medium">${pct}% Correct</div>
          </div>
        </div>
      `;
    }).join('');

  } catch (error) {
    console.error(error);
    loading.innerHTML = `<p class="text-red-400 text-sm">Failed to load play history.</p>`;
  }
}

// Delete Quiz
async function deleteQuiz(quizId, quizTitle) {
  if (!confirm(`Are you sure you want to delete "${quizTitle}"? This will permanently delete the quiz, its questions, and all player attempts.`)) {
    return;
  }

  try {
    const res = await apiFetch(`/quizzes/${quizId}`, {
      method: 'DELETE'
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to delete quiz');

    // Refresh dashboard lists
    fetchCreatedQuizzes();
    fetchAttemptHistory(); // Might need to update as attempt for deleted quiz gets cascaded
  } catch (error) {
    alert(error.message);
  }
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
