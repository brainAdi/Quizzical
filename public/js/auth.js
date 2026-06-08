// Common variables
const API_BASE = '/api';

// Check if user is logged in
function isLoggedIn() {
  return localStorage.getItem('token') !== null;
}

// Get stored token
function getToken() {
  return localStorage.getItem('token');
}

// Log out user
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login.html';
}

// Common Fetch API wrapper to handle Authorization headers automatically
async function apiFetch(url, options = {}) {
  const token = getToken();
  
  // Set headers
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers
  });

  // Automatically handle token expiration / invalidation
  if (response.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
    logout();
    throw new Error('Session expired. Please log in again.');
  }

  return response;
}

// Render dynamic navbar depending on auth status
function renderNavbar() {
  const navbarElement = document.getElementById('navbar-container');
  if (!navbarElement) return;

  const userJson = localStorage.getItem('user');
  const user = userJson ? JSON.parse(userJson) : null;
  const authenticated = isLoggedIn();

  navbarElement.innerHTML = `
    <nav class="glass border-b border-gray-800 px-6 py-4 fixed top-0 w-full z-50">
      <div class="max-w-7xl mx-auto flex justify-between items-center">
        <!-- Logo -->
        <a href="/index.html" class="flex items-center space-x-2">
          <span class="text-2xl font-bold tracking-wider gradient-text font-extrabold">QUIZZICAL</span>
        </a>

        <!-- Links -->
        <div class="flex items-center space-x-6">
          <a href="/index.html" class="text-gray-300 hover:text-white transition font-medium">Home</a>
          ${authenticated ? `
            <a href="/dashboard.html" class="text-gray-300 hover:text-white transition font-medium">Dashboard</a>
            <a href="/create-quiz.html" class="text-gray-300 hover:text-white transition font-medium">Create Quiz</a>
          ` : ''}
          
          <div class="h-6 w-px bg-gray-800"></div>

          <!-- User State -->
          ${authenticated ? `
            <div class="flex items-center space-x-4">
              <span class="text-sm text-gray-400">Hello, <strong class="text-gray-200 font-semibold">${user.username}</strong></span>
              <button onclick="logout()" class="px-4 py-2 text-sm text-red-400 border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/40 rounded-lg transition font-medium">
                Logout
              </button>
            </div>
          ` : `
            <div class="flex items-center space-x-3">
              <a href="/login.html" class="text-gray-300 hover:text-white font-medium px-4 py-2 transition">Login</a>
              <a href="/register.html" class="btn-primary text-white font-semibold px-4 py-2 rounded-lg transition">Sign Up</a>
            </div>
          `}
        </div>
      </div>
    </nav>
  `;
}

// Auto render navbar if the DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
});
