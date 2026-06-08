# Online Quiz System (DBMS Subject Project)

A clean, modern online quiz system where users can register, log in, create customized quizzes, play them with a timer, and view ranking leaderboards. 

This project was built to illustrate core concepts of a **Database Management System (DBMS)** course, such as relational mapping, primary/foreign keys, cascades, database transactions, and aggregation queries.

---

## 🛠 Tech Stack
- **Frontend**: HTML5, Vanilla JavaScript, Tailwind CSS (via CDN), CSS3.
- **Backend**: Node.js & Express.
- **Database**: Relational Database (Supports **MySQL** or **Supabase / PostgreSQL**).
- **Authentication**: JWT (JSON Web Tokens) stored in browser client `localStorage`.

---

## 📂 Project Structure
```
dbms/
├── public/                 # Frontend client directory
│   ├── css/
│   │   └── style.css       # Premium custom stylesheets and animations
│   ├── js/
│   │   ├── auth.js         # Session validation & auth navbar injector
│   │   ├── home.js         # Landing page quiz list renderer
│   │   ├── dashboard.js    # Created quizzes and user attempt logs
│   │   ├── create.js       # Dynamic quiz builder form builder
│   │   ├── quiz.js         # Timer and scoring question runner
│   │   └── leaderboard.js  # Scoreboard render with 1st/2nd/3rd podium
│   ├── index.html          # Homepage
│   ├── login.html          # Login screen
│   ├── register.html       # Signup screen
│   ├── dashboard.html      # Creator dashboard
│   ├── create-quiz.html    # Form to build custom quiz questions
│   ├── quiz.html           # Active play viewport
│   └── leaderboard.html    # Score rankings for a quiz
├── src/                    # Backend server directory
│   ├── db.js               # DB connection layer (MySQL + Supabase toggles)
│   ├── middleware/
│   │   └── auth.js         # JWT validation route guard
│   ├── routes/
│   │   ├── auth.js         # Registration & login APIs
│   │   ├── quizzes.js      # Quiz creation (transactions) & answers submission
│   │   └── leaderboard.js  # Leaderboards and history list queries
│   └── server.js           # Server initializer
├── .env                    # Config parameters (Ports, secrets, credentials)
├── init-db.js              # Automatic database creation script
├── schema.sql              # MySQL DDL schema
└── package.json            # Node project configuration
```

---

## 💾 Local MySQL Setup (Default)

### 1. Configure Credentials
1. Make sure **MySQL Server** is running on your machine (e.g., via XAMPP, WampServer, or direct command line).
2. Open the `.env` file in the project folder and update it with your MySQL user credentials:
   ```env
   PORT=3000
   JWT_SECRET=quiz_system_secret_key_2026_dbms

   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password_here
   DB_NAME=quiz_db
   ```
   *(If your MySQL root user has no password, leave `DB_PASSWORD=` blank)*.

### 2. Auto-initialize Database and Tables
We have included a script to create the database and setup the tables automatically. Run:
```bash
node init-db.js
```
This script connects to MySQL, creates the database `quiz_db` (if it does not exist), and builds the four tables (`users`, `quizzes`, `questions`, `quiz_attempts`).

### 3. Start Server
Run the application in development mode:
```bash
npm run dev
```
Open your browser and navigate to: **`http://localhost:3000`**

---

## ☁️ Supabase Cloud (PostgreSQL) Setup
If you want to use Supabase instead of local MySQL:

### 1. Sign Up & Create Project
1. Go to [supabase.com](https://supabase.com) and click **Sign Up** (or log in).
2. Click **New Project** and select your organization.
3. Fill in details:
   - **Name**: `Quiz System`
   - **Database Password**: *(Write a strong password, you will need it next)*
   - **Region**: Select a region close to you.
4. Click **Create new project** and wait a few minutes for the database to provision.

### 2. Connect Project to App
1. Once your project is ready, go to **Project Settings** (gear icon at bottom left) -> **Database**.
2. Scroll down to the **Connection string** section and select **URI**.
3. Copy the URL. It will look like this:
   `postgresql://postgres.[username]:[YOUR-PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres`
4. Paste this URL into your `.env` file as `DATABASE_URL`:
   ```env
   DATABASE_URL=postgresql://postgres.yourproject:yourpassword@aws-0-us-east-1.pooler.supabase.com:6543/postgres
   ```
   *(Remember to replace `[YOUR-PASSWORD]` with the database password you chose during project creation!)*.

### 3. Install PG Client and Toggle Settings
1. Install the PostgreSQL driver in the terminal:
   ```bash
   npm install pg
   ```
2. Open `src/db.js`.
3. Comment out **OPTION A** (the MySQL connection block).
4. Uncomment **OPTION B** (the Supabase connection block).

### 4. Create Tables in Supabase
1. In the Supabase dashboard sidebar, click **SQL Editor**.
2. Click **New Query** -> **Quickstarts or Blank query**.
3. Paste the following PostgreSQL schema definitions:
   ```sql
   -- PostgreSQL Schema for Supabase SQL Editor
   CREATE TABLE users (
       id SERIAL PRIMARY KEY,
       username VARCHAR(50) NOT NULL UNIQUE,
       email VARCHAR(100) NOT NULL UNIQUE,
       password_hash VARCHAR(255) NOT NULL,
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );

   CREATE TABLE quizzes (
       id SERIAL PRIMARY KEY,
       title VARCHAR(100) NOT NULL,
       description TEXT,
       creator_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );

   CREATE TABLE questions (
       id SERIAL PRIMARY KEY,
       quiz_id INT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
       question_text TEXT NOT NULL,
       option_a VARCHAR(255) NOT NULL,
       option_b VARCHAR(255) NOT NULL,
       option_c VARCHAR(255) NOT NULL,
       option_d VARCHAR(255) NOT NULL,
       correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D'))
   );

   CREATE TABLE quiz_attempts (
       id SERIAL PRIMARY KEY,
       quiz_id INT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
       user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
       score INT NOT NULL,
       total_questions INT NOT NULL,
       completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );
   ```
4. Click **Run** at the bottom right. The tables are now set up in the cloud database!
5. Start your server with `npm run dev` and it will connect directly to Supabase.

---

## 🎓 Core DBMS Concepts to Show Your Teacher
When explaining this project to your instructor, highlight these features:

### 1. Database Transactions (Atomicity)
When creating a quiz, the system must write to the `quizzes` table and write multiple questions to the `questions` table. If any question has an error, we roll back everything.
- **Code Reference**: [quizzes.js](file:///d:/dbms/src/routes/quizzes.js) (Line 89 onwards)
- **Concept**: Shows `START TRANSACTION`, `COMMIT`, and `ROLLBACK` in action. It ensures either the entire quiz is created or nothing is (guaranteeing integrity).

### 2. Cascading Deletes (ON DELETE CASCADE)
Quizzes contain questions and player score history. If a quiz is deleted, leaving its questions or attempts in the database would cause "orphan rows" (violating referential integrity).
- **Schema Reference**: [schema.sql](file:///d:/dbms/schema.sql)
- **Concept**: Deleting a quiz (`DELETE FROM quizzes WHERE id = ?`) automatically removes all matching questions and attempts records because they are linked with `ON DELETE CASCADE`.

### 3. Aggregation and Grouping (GROUP BY)
For the scoreboard, if a player takes a quiz 5 times, we only want to display their personal best.
- **Code Reference**: [leaderboard.js](file:///d:/dbms/src/routes/leaderboard.js) (Line 15 onwards)
- **SQL Query**:
  ```sql
  SELECT u.username, 
         MAX(qa.score) AS top_score, 
         qa.total_questions, 
         MIN(qa.completed_at) AS achieved_at
  FROM quiz_attempts qa
  JOIN users u ON qa.user_id = u.id
  WHERE qa.quiz_id = ?
  GROUP BY qa.user_id, u.username, qa.total_questions
  ORDER BY top_score DESC, achieved_at ASC
  LIMIT 10;
  ```
- **Concept**: Combines `JOIN` to resolve names, `MAX()` to fetch personal bests, `GROUP BY` to aggregate on unique users, and `ORDER BY` + `LIMIT` to sort and crop the top 10 rankings.
