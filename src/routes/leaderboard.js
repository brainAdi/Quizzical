const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');

// 1. Get leaderboard for a specific quiz (Personal best of each user)
router.get('/:quizId', async (req, res) => {
  const quizId = req.params.quizId;

  try {
    // Aggregation query: Finds the maximum score for each user for this quiz
    // This highlights the use of GROUP BY, MAX(), JOIN, ORDER BY, and LIMIT in SQL
    const query = `
      SELECT u.username, 
             MAX(qa.score) AS top_score, 
             qa.total_questions, 
             MIN(qa.completed_at) AS achieved_at
      FROM quiz_attempts qa
      JOIN users u ON qa.user_id = u.id
      WHERE qa.quiz_id = ?
      GROUP BY qa.user_id, u.username, qa.total_questions
      ORDER BY top_score DESC, achieved_at ASC
      LIMIT 10
    `;
    const [leaderboard] = await db.query(query, [quizId]);
    res.json(leaderboard);
  } catch (error) {
    console.error('Error fetching quiz leaderboard:', error);
    res.status(500).json({ message: 'Error fetching leaderboard details' });
  }
});

// 2. Get user attempt history
router.get('/user/history', authMiddleware, async (req, res) => {
  try {
    // Shows user attempts including quiz metadata via JOIN
    const query = `
      SELECT qa.id, q.title, qa.score, qa.total_questions, qa.completed_at
      FROM quiz_attempts qa
      JOIN quizzes q ON qa.quiz_id = q.id
      WHERE qa.user_id = ?
      ORDER BY qa.completed_at DESC
    `;
    const [history] = await db.query(query, [req.user.id]);
    res.json(history);
  } catch (error) {
    console.error('Error fetching user attempt history:', error);
    res.status(500).json({ message: 'Error fetching attempt history' });
  }
});

module.exports = router;
