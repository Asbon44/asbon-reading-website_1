// State
let currentUser = null;
let viewState = 'home'; // home, new-arrivals, favorites, read-books, reader
let currentBook = null;

// Mock DB in LocalStorage
const db = {
    getUsers: () => JSON.parse(localStorage.getItem('users')) || [],
    saveUsers: (users) => localStorage.setItem('users', JSON.stringify(users)),
    getUserData: (username) => JSON.parse(localStorage.getItem(`data_${username}`)) || { favorites: [], read: [] },
    saveUserData: (username, data) => localStorage.setItem(`data_${username}`, JSON.stringify(data))
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupEventListeners();
});

// Setup Events
function setupEventListeners() {
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
}

// Authentication
function switchAuthTab(tab) {
    const tabs = document.querySelectorAll('.auth-tabs .tab');
    tabs.forEach(t => t.classList.remove('active'));
    
    if(tab === 'login') {
        tabs[0].classList.add('active');
        document.getElementById('login-form').style.display = 'block';
        document.getElementById('register-form').style.display = 'none';
    } else {
        tabs[1].classList.add('active');
        document.getElementById('login-form').style.display = 'none';
        document.getElementById('register-form').style.display = 'block';
    }
}

function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value.trim();
    
    const users = db.getUsers();
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        loginUser(username);
    } else {
        alert('Invalid username or password');
    }
}

function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('register-username').value.trim();
    const password = document.getElementById('register-password').value.trim();
    
    const users = db.getUsers();
    if (users.find(u => u.username === username)) {
        alert('Username already exists');
        return;
    }
    
    users.push({ username, password });
    db.saveUsers(users);
    
    // Auto login after register
    loginUser(username);
}

function loginUser(username) {
    currentUser = username;
    localStorage.setItem('currentUser', username);
    document.getElementById('user-greeting').textContent = `Hello, ${username}`;
    
    // Switch to Dashboard
    switchView('dashboard-view');
    navigate('home');
}

function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    switchView('auth-view');
}

function checkAuth() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        loginUser(savedUser);
    } else {
        switchView('auth-view');
    }
}

// Navigation & Views
function switchView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active-view'));
    document.getElementById(viewId).classList.add('active-view');
}

function navigate(page) {
    viewState = page;
    
    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if(link.getAttribute('onclick').includes(`'${page}'`)) {
            link.classList.add('active');
        }
    });

    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');
    const grid = document.getElementById('books-grid');
    
    const userData = db.getUserData(currentUser);
    let displayBooks = [];

    switch(page) {
        case 'home':
            pageTitle.textContent = 'Home';
            pageSubtitle.textContent = 'Discover your next great read.';
            displayBooks = booksData;
            break;
        case 'new-arrivals':
            pageTitle.textContent = 'New Arrivals';
            pageSubtitle.textContent = 'The latest additions to our collection.';
            // Mocking new arrivals by picking the last 6 books
            displayBooks = [...booksData].reverse().slice(0, 6);
            break;
        case 'favorites':
            pageTitle.textContent = 'Favorites';
            pageSubtitle.textContent = 'Books you have loved.';
            displayBooks = booksData.filter(b => userData.favorites.includes(b.id));
            break;
        case 'read-books':
            pageTitle.textContent = 'Records';
            pageSubtitle.textContent = 'Books you have finished reading.';
            displayBooks = booksData.filter(b => userData.read.includes(b.id));
            break;
    }

    renderBooks(displayBooks, grid, userData);
    switchView('dashboard-view');
    lucide.createIcons(); // Refresh icons
}

// Rendering Books
function renderBooks(books, container, userData) {
    container.innerHTML = '';
    
    if(books.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i data-lucide="book-x"></i>
                <h3>No books found here</h3>
                <p>Start exploring to add books to this section.</p>
            </div>
        `;
        return;
    }

    books.forEach(book => {
        const isFav = userData.favorites.includes(book.id);
        const isRead = userData.read.includes(book.id);

        const card = document.createElement('div');
        card.className = 'book-card';
        card.innerHTML = `
            ${isRead ? '<div class="read-badge"><i data-lucide="check"></i> Finished</div>' : ''}
            <div class="book-cover" onclick="openReader(${book.id})">
                <h3>${book.title}</h3>
                <p>${book.author}</p>
            </div>
            <div class="book-info">
                <div class="book-meta">
                    <p style="color: var(--gold); font-size: 0.75rem; text-transform: uppercase;">${book.category}</p>
                    <p style="color: #666;">${book.type.toUpperCase()}</p>
                </div>
                <div class="book-actions">
                    <button class="${isFav ? 'favorited' : ''}" onclick="toggleFavorite(${book.id}, event)" title="${isFav ? 'Remove from favorites' : 'Add to favorites'}">
                        <i data-lucide="heart"></i>
                    </button>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

// User Actions
function toggleFavorite(bookId, event) {
    if(event) event.stopPropagation(); // prevent opening reader
    
    const userData = db.getUserData(currentUser);
    const index = userData.favorites.indexOf(bookId);
    
    if (index > -1) {
        userData.favorites.splice(index, 1);
    } else {
        userData.favorites.push(bookId);
    }
    
    db.saveUserData(currentUser, userData);
    navigate(viewState); // re-render current view
}

// Reader Actions
function openReader(bookId) {
    currentBook = booksData.find(b => b.id === bookId);
    const userData = db.getUserData(currentUser);
    const isFav = userData.favorites.includes(bookId);
    
    document.getElementById('reader-title').textContent = currentBook.title;
    
    // Update fav button in reader
    const favBtn = document.getElementById('reader-fav-btn');
    const favText = document.getElementById('reader-fav-text');
    if (isFav) {
        favBtn.style.color = '#ff4b4b';
        favBtn.style.borderColor = '#ff4b4b';
        favText.textContent = 'Favorited';
    } else {
        favBtn.style.color = 'var(--gold)';
        favBtn.style.borderColor = 'var(--gold)';
        favText.textContent = 'Favorite';
    }

    const content = document.getElementById('reader-content');
    if (currentBook.type === 'pdf') {
        content.innerHTML = `<iframe src="${currentBook.file}" title="${currentBook.title}"></iframe>`;
    } else if (currentBook.type === 'epub') {
        // Fallback for EPUB
        content.innerHTML = `
            <div class="epub-notice">
                <h3>EPUB Native Reading Not Supported</h3>
                <p>This browser cannot display the EPUB file natively.</p>
                <p style="margin-top: 20px;"><a href="${currentBook.file}" download class="primary-btn" style="text-decoration: none; display: inline-block;">Download ${currentBook.title}.epub</a></p>
            </div>
        `;
    }
    
    switchView('reader-view');
    lucide.createIcons();
}

function toggleFavoriteCurrent() {
    if(currentBook) {
        toggleFavorite(currentBook.id, null);
        // Refresh reader button state
        openReader(currentBook.id);
    }
}

function markAsRead() {
    if(!currentBook) return;
    
    const userData = db.getUserData(currentUser);
    if (!userData.read.includes(currentBook.id)) {
        userData.read.push(currentBook.id);
        db.saveUserData(currentUser, userData);
        alert(`Congratulations! You have finished reading ${currentBook.title}. It has been added to your Records.`);
    } else {
        alert(`You have already finished reading this book!`);
    }
}
