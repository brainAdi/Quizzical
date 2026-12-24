const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');

// 1. Get all public quizzes
router.get('/', async (req, res) => {
  try {
    const query = `
      SELECT q.id, q.title, q.description, q.created_at, u.username AS creator_name
      FROM quizzes q
      JOIN users u ON q.creator_id = u.id
      ORDER BY q.created_at DESC
    `;
    const [quizzes] = await db.query(query);
    res.json(quizzes);
  } catch (error) {
    console.error('Error fetching quizzes:', error);
    res.status(500).json({ message: 'Error fetching quizzes' });
  }
});

// 2. Get quizzes created by the logged-in user
router.get('/my-quizzes', authMiddleware, async (req, res) => {
  try {
    const query = `
      SELECT q.id, q.title, q.description, q.created_at,
             (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) AS question_count,
             (SELECT COUNT(*) FROM quiz_attempts WHERE quiz_id = q.id) AS attempt_count
      FROM quizzes q
      WHERE q.creator_id = ?
      ORDER BY q.created_at DESC
    `;
    const [quizzes] = await db.query(query, [req.user.id]);
    res.json(quizzes);
  } catch (error) {
    console.error('Error fetching user quizzes:', error);
    res.status(500).json({ message: 'Error fetching your quizzes' });
  }
});

// 3. Get metadata for a specific quiz
router.get('/:id', async (req, res) => {
  try {
    const query = `
      SELECT q.id, q.title, q.description, q.created_at, u.username AS creator_name
      FROM quizzes q
      JOIN users u ON q.creator_id = u.id
      WHERE q.id = ?
    `;
    const [quizzes] = await db.query(query, [req.params.id]);

    if (quizzes.length === 0) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    res.json(quizzes[0]);
  } catch (error) {
    console.error('Error fetching quiz details:', error);
    res.status(500).json({ message: 'Error fetching quiz details' });
  }
});

// 4. Get questions for a quiz (OMITTING correct_option to prevent cheating)
router.get('/:id/questions', async (req, res) => {
  try {
    const query = `
      SELECT id, question_text, option_a, option_b, option_c, option_d
      FROM questions
      WHERE quiz_id = ?
    `;
    const [questions] = await db.query(query, [req.params.id]);
    res.json(questions);
  } catch (error) {
    console.error('Error fetching quiz questions:', error);
    res.status(500).json({ message: 'Error fetching quiz questions' });
  }
});

// 5. Create a new quiz (Using a Database Transaction to ensure atomicity!)
router.post('/', authMiddleware, async (req, res) => {
  const { title, description, questions } = req.body;

  if (!title || !questions || !Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ message: 'Title and at least one question are required' });
  }

  // Get a connection from the pool to handle transaction
  const connection = await db.getConnection();

  try {
    // START TRANSACTION
    await connection.beginTransaction();

    // Insert Quiz details
    const [quizResult] = await connection.query(
      'INSERT INTO quizzes (title, description, creator_id) VALUES (?, ?, ?) RETURNING id',
      [title, description, req.user.id]
    );

    const quizId = quizResult[0]?.id || quizResult.insertId;

    // Insert Questions
    for (const q of questions) {
      if (!q.question_text || !q.option_a || !q.option_b || !q.option_c || !q.option_d || !q.correct_option) {
        throw new Error('Invalid question details provided');
      }

      await connection.query(
        `INSERT INTO questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [quizId, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option]
      );
    }

    // COMMIT TRANSACTION
    await connection.commit();
    res.status(201).json({ message: 'Quiz created successfully', quizId });
  } catch (error) {
    // ROLLBACK TRANSACTION in case of errors
    await connection.rollback();
    console.error('Quiz creation transaction rolled back due to error:', error);
    res.status(500).json({ message: error.message || 'Error creating quiz' });
  } finally {
    connection.release();
  }
});

// 6. Submit answers and grade the quiz
router.post('/:id/submit', authMiddleware, async (req, res) => {
  const quizId = req.params.id;
  const { answers } = req.body; // Map of { questionId: 'A', ... }

  if (!answers) {
    return res.status(400).json({ message: 'Answers are required' });
  }

  try {
    // Fetch all questions with correct options for grading
    const [questions] = await db.query(
      'SELECT id, correct_option FROM questions WHERE quiz_id = ?',
      [quizId]
    );

    if (questions.length === 0) {
      return res.status(404).json({ message: 'Quiz questions not found' });
    }

    let score = 0;
    const totalQuestions = questions.length;

    // Calculate score
    questions.forEach(q => {
      const userAnswer = answers[q.id];
      if (userAnswer && userAnswer.toUpperCase() === q.correct_option.toUpperCase()) {
        score++;
      }
    });

    // Save quiz attempt record to DB
    const [attemptResult] = await db.query(
      'INSERT INTO quiz_attempts (quiz_id, user_id, score, total_questions) VALUES (?, ?, ?, ?)',
      [quizId, req.user.id, score, totalQuestions]
    );

    res.json({
      message: 'Quiz submitted successfully',
      score,
      totalQuestions,
      attemptId: attemptResult.insertId
    });
  } catch (error) {
    console.error('Error submitting quiz answers:', error);
    res.status(500).json({ message: 'Error grading quiz submission' });
  }
});

// 7. Delete a quiz (Demonstrates ON DELETE CASCADE setup)
router.delete('/:id', authMiddleware, async (req, res) => {
  const quizId = req.params.id;

  try {
    // First, verify the user owns the quiz
    const [quizzes] = await db.query(
      'SELECT id FROM quizzes WHERE id = ? AND creator_id = ?',
      [quizId, req.user.id]
    );

    if (quizzes.length === 0) {
      return res.status(403).json({ message: 'You do not have permission to delete this quiz' });
    }

    // Perform Delete
    // Since questions and attempts have ON DELETE CASCADE references, they will automatically be deleted
    await db.query('DELETE FROM quizzes WHERE id = ?', [quizId]);

    res.json({ message: 'Quiz deleted successfully (Cascading records deleted automatically)' });
  } catch (error) {
    console.error('Error deleting quiz:', error);
    res.status(500).json({ message: 'Error deleting quiz' });
  }
});

module.exports = router;
