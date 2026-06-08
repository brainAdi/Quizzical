document.addEventListener('DOMContentLoaded', async () => {
  const loading = document.getElementById('leaderboard-loading');
  const container = document.getElementById('leaderboard-container');
  const emptyState = document.getElementById('leaderboard-empty');

  const params = new URLSearchParams(window.location.search);
  const quizId = params.get('id');

  if (!quizId) {
    loading.classList.add('hidden');
    document.getElementById('leaderboard-quiz-title').textContent = 'Error';
    alert('No Quiz ID specified.');
    window.location.href = '/index.html';
    return;
  }

  // Set play quiz button link
  document.getElementById('play-quiz-btn').href = `/quiz.html?id=${quizId}`;

  try {
    // 1. Fetch Quiz details
    const quizRes = await fetch(`/api/quizzes/${quizId}`);
    if (!quizRes.ok) throw new Error('Quiz not found');
    const quiz = await quizRes.json();
    document.getElementById('leaderboard-quiz-title').textContent = `Top scores for "${quiz.title}"`;

    // 2. Fetch Leaderboard ranks
    const leaderboardRes = await fetch(`/api/leaderboard/${quizId}`);
    if (!leaderboardRes.ok) throw new Error('Failed to load scoreboard');
    const ranks = await leaderboardRes.json();

    loading.classList.add('hidden');

    if (ranks.length === 0) {
      emptyState.classList.remove('hidden');
      return;
    }

    container.classList.remove('hidden');

    // Populate Podium (Top 3)
    setupPodium(ranks);

    // Populate Table (Ranks 4-10)
    const tableBody = document.getElementById('leaderboard-table-body');
    const remainingRanks = ranks.slice(3);

    if (remainingRanks.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="4" class="py-6 text-center text-sm text-gray-500 font-medium">
            No further players in the Top 10.
          </td>
        </tr>
      `;
    } else {
      tableBody.innerHTML = remainingRanks.map((player, index) => {
        const rankNum = index + 4;
        const dateString = new Date(player.achieved_at).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });

        return `
          <tr class="hover:bg-gray-900/10 transition text-sm">
            <td class="py-4 px-6 font-bold text-gray-400">#${rankNum}</td>
            <td class="py-4 px-6 text-white font-semibold">${escapeHtml(player.username)}</td>
            <td class="py-4 px-6 text-right font-extrabold text-indigo-400">${player.top_score}/${player.total_questions}</td>
            <td class="py-4 px-6 text-right text-gray-500">${dateString}</td>
          </tr>
        `;
      }).join('');
    }

  } catch (error) {
    console.error(error);
    loading.classList.add('hidden');
    document.getElementById('leaderboard-quiz-title').textContent = 'Error';
    alert(error.message);
  }
});

// Setup top 3 podium elements dynamically
function setupPodium(ranks) {
  // Reset Podium cards
  const elements = {
    1: { username: 'rank-1-username', score: 'rank-1-score' },
    2: { username: 'rank-2-username', score: 'rank-2-score' },
    3: { username: 'rank-3-username', score: 'rank-3-score' }
  };

  // Placeholders
  for (let r = 1; r <= 3; r++) {
    const userEl = document.getElementById(elements[r].username);
    const scoreEl = document.getElementById(elements[r].score);
    
    const rankData = ranks[r - 1]; // ranks is 0-indexed
    
    if (rankData) {
      userEl.textContent = escapeHtml(rankData.username);
      scoreEl.textContent = `${rankData.top_score}/${rankData.total_questions} Pts`;
    } else {
      userEl.textContent = '---';
      scoreEl.textContent = '--';
    }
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
