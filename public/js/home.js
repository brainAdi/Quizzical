document.addEventListener('DOMContentLoaded', async () => {
  const loading = document.getElementById('loading');
  const quizGrid = document.getElementById('quiz-grid');
  const emptyState = document.getElementById('empty-state');

  try {
    const response = await fetch('/api/quizzes');
    if (!response.ok) {
      throw new Error('Failed to fetch quizzes');
    }
    
    const quizzes = await response.json();
    loading.classList.add('hidden');

    if (quizzes.length === 0) {
      emptyState.classList.remove('hidden');
      return;
    }

    quizGrid.classList.remove('hidden');
    quizGrid.innerHTML = quizzes.map(quiz => {
      const createdDate = new Date(quiz.created_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      return `
        <div class="glass-card p-6 rounded-2xl flex flex-col justify-between h-full animate-fade-in border border-gray-800/80">
          <div>
            <div class="flex justify-between items-start mb-4">
              <span class="px-2.5 py-1 text-xs font-semibold rounded-md bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                Quiz
              </span>
              <span class="text-xs text-gray-500">${createdDate}</span>
            </div>
            
            <h3 class="text-xl font-bold text-white mb-2 line-clamp-1 hover:text-indigo-400 transition cursor-pointer" onclick="location.href='/quiz.html?id=${quiz.id}'">
              ${escapeHtml(quiz.title)}
            </h3>
            
            <p class="text-gray-400 text-sm mb-6 line-clamp-2">
              ${escapeHtml(quiz.description || 'No description provided.')}
            </p>
          </div>
          
          <div class="pt-4 border-t border-gray-800/50 flex flex-col gap-3">
            <div class="flex justify-between items-center text-xs text-gray-500 mb-1">
              <span>Hosted by <strong class="text-gray-300 font-semibold">${escapeHtml(quiz.creator_name)}</strong></span>
            </div>
            
            <div class="grid grid-cols-2 gap-2">
              <a href="/quiz.html?id=${quiz.id}" class="btn-primary text-center text-white text-sm font-semibold py-2 px-3 rounded-lg transition">
                Play Quiz
              </a>
              <a href="/leaderboard.html?id=${quiz.id}" class="btn-secondary text-center text-gray-300 hover:text-white text-sm font-medium py-2 px-3 rounded-lg transition">
                Scoreboard
              </a>
            </div>
          </div>
        </div>
      `;
    }).join('');

  } catch (error) {
    console.error(error);
    loading.innerHTML = `
      <p class="text-red-400 font-semibold">Error loading quizzes. Please try again later.</p>
    `;
  }
});

// Helper to escape user HTML inputs to prevent XSS
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
