// ============================================
// FIREBASE CONFIGURATION
// ============================================
// Import Firebase modules
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

// Firebase config - Replace with your actual config
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// ============================================
// LOCALSTORAGE UTILITIES
// ============================================
const GROUPS_KEY = "splitclone:groups";
const EXPENSES_KEY = "splitclone:expenses";
const FRIENDS_KEY = "splitclone:friends";
const USER_KEY = "splitclone:user";

function safeParse(v) {
    try { return JSON.parse(v); } catch { return null; }
}

// Get local user
function getLocalUser() {
    return safeParse(localStorage.getItem(USER_KEY));
}

// Save user locally
function saveUserLocally(user) {
    if (!user) return localStorage.removeItem(USER_KEY);
    const payload = { uid: user.uid, email: user.email, displayName: user.displayName || null };
    localStorage.setItem(USER_KEY, JSON.stringify(payload));
}

// Get friends
function getLocalFriends() {
    const raw = localStorage.getItem(FRIENDS_KEY);
    return safeParse(raw) || [];
}

// Get groups
function getLocalGroups() {
    const raw = localStorage.getItem(GROUPS_KEY);
    return safeParse(raw) || [];
}

// Get group by ID
function getLocalGroupById(id) {
    return getLocalGroups().find(g => g.id === id) || null;
}

// Get expenses
function getLocalExpenses() {
    const raw = localStorage.getItem(EXPENSES_KEY);
    return safeParse(raw) || [];
}

// Save expenses
function saveLocalExpenses(expenses) {
    localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses));
}

// Add expense
function addLocalExpense(groupId, payload) {
    if (!groupId) throw new Error('groupId is required');
    const expenses = getLocalExpenses();
    const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const now = new Date().toISOString();
    const e = { id, groupId, ...payload, createdAt: now };
    expenses.push(e);
    saveLocalExpenses(expenses);
    return e;
}

// ============================================
// STATE MANAGEMENT
// ============================================
let currentUser = null;
let currentGroupId = null;
let selectedParticipants = [];
let availableMembers = [];

// ============================================
// DOM ELEMENTS
// ============================================
const modalOverlay = document.getElementById('modalOverlay');
const closeBtn = document.getElementById('closeBtn');
const cancelBtn = document.getElementById('cancelBtn');
const expenseForm = document.getElementById('expenseForm');
const descriptionInput = document.getElementById('description');
const amountInput = document.getElementById('amount');
const categorySelect = document.getElementById('category');
const participantsList = document.getElementById('participantsList');
const selectedCountSpan = document.getElementById('selectedCount');
const splitAmountSpan = document.getElementById('splitAmount');

// ============================================
// FIREBASE AUTH LISTENER
// ============================================
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName
        };
        saveUserLocally(currentUser);
        console.log('User authenticated:', currentUser);
        init();
    } else {
        currentUser = null;
        console.log('No user authenticated');
        // You might want to redirect to login or show a message
    }
});

// ============================================
// INITIALIZATION
// ============================================
function init() {
    // Get groupId from URL parameter or use first available group
    const urlParams = new URLSearchParams(window.location.search);
    currentGroupId = urlParams.get('groupId');

    if (!currentGroupId) {
        const groups = getLocalGroups();
        if (groups.length > 0) {
            currentGroupId = groups[0].id;
        } else {
            alert('No groups found. Please create a group first.');
            return;
        }
    }

    loadGroupMembers();
    renderParticipants();
    updateSplitInfo();
}

// ============================================
// LOAD GROUP MEMBERS
// ============================================
function loadGroupMembers() {
    if (!currentUser || !currentGroupId) return;

    const group = getLocalGroupById(currentGroupId);
    const friends = getLocalFriends();

    if (group) {
        const members = (group.members || []).map(memberId => {
            // Check if it's the current user
            if (memberId === currentUser.uid) {
                return { id: memberId, name: 'You', email: currentUser.email };
            }
            // Check if it's a friend
            const friend = friends.find(f => f.id === memberId);
            if (friend) {
                return { id: friend.id, name: friend.name, email: friend.email };
            }
            // Fallback
            return { id: memberId, name: memberId, email: '' };
        });

        availableMembers = members;
        // Auto-select all members
        selectedParticipants = members.map(m => m.id);
    }
}

// ============================================
// RENDER PARTICIPANTS
// ============================================
function renderParticipants() {
    participantsList.innerHTML = '';

    if (availableMembers.length === 0) {
        participantsList.innerHTML = '<p style="color: var(--text-muted); text-align: center;">No members available</p>';
        return;
    }

    availableMembers.forEach(member => {
        const isSelected = selectedParticipants.includes(member.id);

        const participantItem = document.createElement('label');
        participantItem.className = 'participant-item' + (isSelected ? ' selected' : '');

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = isSelected;
        checkbox.addEventListener('change', () => toggleParticipant(member.id));

        const participantInfo = document.createElement('div');
        participantInfo.className = 'participant-info';

        const participantName = document.createElement('div');
        participantName.className = 'participant-name';
        participantName.textContent = member.name;

        participantInfo.appendChild(participantName);

        if (member.email) {
            const participantEmail = document.createElement('div');
            participantEmail.className = 'participant-email';
            participantEmail.textContent = member.email;
            participantInfo.appendChild(participantEmail);
        }

        participantItem.appendChild(checkbox);
        participantItem.appendChild(participantInfo);

        if (isSelected) {
            const amount = parseFloat(amountInput.value || 0);
            const share = selectedParticipants.length > 0
                ? (amount / selectedParticipants.length).toFixed(2)
                : '0.00';

            const participantShare = document.createElement('div');
            participantShare.className = 'participant-share';
            participantShare.textContent = `$${share}`;
            participantItem.appendChild(participantShare);
        }

        participantsList.appendChild(participantItem);
    });
}

// ============================================
// TOGGLE PARTICIPANT
// ============================================
function toggleParticipant(memberId) {
    if (selectedParticipants.includes(memberId)) {
        selectedParticipants = selectedParticipants.filter(id => id !== memberId);
    } else {
        selectedParticipants.push(memberId);
    }
    renderParticipants();
    updateSplitInfo();
}

// ============================================
// UPDATE SPLIT INFO
// ============================================
function updateSplitInfo() {
    selectedCountSpan.textContent = selectedParticipants.length;

    const amount = parseFloat(amountInput.value || 0);
    const splitAmount = selectedParticipants.length > 0
        ? (amount / selectedParticipants.length).toFixed(2)
        : '0.00';

    splitAmountSpan.textContent = splitAmount;
}

// ============================================
// CLOSE MODAL
// ============================================
function closeModal() {
    modalOverlay.style.display = 'none';
}

// ============================================
// SUBMIT FORM
// ============================================
function submitForm(e) {
    e.preventDefault();

    if (!currentUser) {
        alert('You must be logged in to add an expense');
        return;
    }

    if (!currentGroupId) {
        alert('No group selected');
        return;
    }

    const description = descriptionInput.value.trim();
    const amount = parseFloat(amountInput.value);
    const category = categorySelect.value;

    // Validation
    if (!description) {
        alert('Description is required');
        return;
    }

    if (!amount || isNaN(amount) || amount <= 0) {
        alert('Valid amount required');
        return;
    }

    if (selectedParticipants.length === 0) {
        alert('Select at least one participant');
        return;
    }

    try {
        // Add expense to localStorage
        const expense = addLocalExpense(currentGroupId, {
            description,
            amount,
            category,
            payerId: currentUser.uid,
            participants: selectedParticipants,
            splitType: 'equal'
        });

        console.log('Expense added successfully:', expense);
        alert('Expense added successfully!');

        // Reset form and close modal
        expenseForm.reset();
        selectedParticipants = availableMembers.map(m => m.id);
        renderParticipants();
        updateSplitInfo();
        closeModal();

        // Optionally reload the page or trigger a custom event
        window.dispatchEvent(new CustomEvent('expenseAdded', { detail: expense }));

    } catch (error) {
        console.error('Error adding expense:', error);
        alert('Failed to add expense: ' + error.message);
    }
}

// ============================================
// EVENT LISTENERS
// ============================================
closeBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);
expenseForm.addEventListener('submit', submitForm);
amountInput.addEventListener('input', () => {
    updateSplitInfo();
    renderParticipants();
});

// Close modal when clicking outside
modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
        closeModal();
    }
});

// ============================================
// HELPER FUNCTIONS FOR TESTING
// ============================================
// You can call these from the browser console for testing

window.testLogin = async (email, password) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        console.log('Logged in:', userCredential.user);
    } catch (error) {
        console.error('Login error:', error);
    }
};

window.testSignup = async (email, password) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        console.log('Signed up:', userCredential.user);
    } catch (error) {
        console.error('Signup error:', error);
    }
};

window.testLogout = async () => {
    try {
        await signOut(auth);
        console.log('Logged out');
    } catch (error) {
        console.error('Logout error:', error);
    }
};

// Show current user
window.getCurrentUser = () => {
    console.log('Current user:', currentUser);
    return currentUser;
};

// Show all expenses
window.getAllExpenses = () => {
    const expenses = getLocalExpenses();
    console.log('All expenses:', expenses);
    return expenses;
};
