
import { SavedSession, StudyMaterial, User } from '../types';

const STORAGE_KEY_HISTORY = 'pm_chat_history';
const STORAGE_KEY_MARKET = 'pm_market_items';
const STORAGE_KEY_USERS = 'pm_users_db'; // "Database" for users

// --- Chat History ---

// Updated to filter by specific user email
export const getHistory = (userEmail: string): SavedSession[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_HISTORY);
    const allSessions: SavedSession[] = data ? JSON.parse(data) : [];
    // Filter sessions to only return those belonging to the specific user
    return allSessions.filter(s => s.userEmail === userEmail);
  } catch (error) {
    console.error("Failed to load history", error);
    return [];
  }
};

export const saveSession = (session: SavedSession) => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_HISTORY);
    const history: SavedSession[] = data ? JSON.parse(data) : [];
    
    // Check if session exists, update it, otherwise add new
    const existingIndex = history.findIndex(s => s.id === session.id);
    
    if (existingIndex >= 0) {
      history[existingIndex] = session;
    } else {
      history.unshift(session); // Add to top
    }
    
    // Limit global history size (optional, but good for localStorage)
    // In a real DB, we wouldn't slice here.
    const trimmedHistory = history.slice(0, 200); 
    localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(trimmedHistory));
  } catch (error) {
    console.error("Failed to save session", error);
  }
};

export const deleteSession = (sessionId: string, userEmail: string) => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_HISTORY);
    let history: SavedSession[] = data ? JSON.parse(data) : [];
    
    // Remove the specific session
    history = history.filter(s => s.id !== sessionId);
    
    localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history));
    
    // Return the updated list for the current user only
    return history.filter(s => s.userEmail === userEmail);
  } catch (error) {
    return [];
  }
};

export const clearHistory = (userEmail: string) => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_HISTORY);
    let history: SavedSession[] = data ? JSON.parse(data) : [];
    
    // Keep sessions that DO NOT belong to this user
    const otherUsersHistory = history.filter(s => s.userEmail !== userEmail);
    
    localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(otherUsersHistory));
  } catch (e) {
    console.error("Error clearing history", e);
  }
};

// --- Marketplace Persistence ---

export const getMarketplaceItems = (): StudyMaterial[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_MARKET);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};

export const saveMarketplaceItem = (item: StudyMaterial) => {
  try {
    const items = getMarketplaceItems();
    items.unshift(item);
    localStorage.setItem(STORAGE_KEY_MARKET, JSON.stringify(items));
    return items;
  } catch (error) {
    console.error("Failed to save item", error);
    return [];
  }
};

// --- User Authentication Persistence (Mock DB) ---

export const getAllUsers = (): User[] => {
  try {
    const usersData = localStorage.getItem(STORAGE_KEY_USERS);
    return usersData ? JSON.parse(usersData) : [];
  } catch (e) {
    return [];
  }
};

export const registerUser = (user: User, password: string): { success: boolean, message: string } => {
  try {
    const usersData = localStorage.getItem(STORAGE_KEY_USERS);
    const users: any[] = usersData ? JSON.parse(usersData) : [];
    
    // Check if email exists
    if (users.find(u => u.email === user.email)) {
      return { success: false, message: "Email already registered." };
    }

    // Ensure stats are initialized to 0 for real-time tracking
    const newUser = {
        ...user,
        stats: { focusMinutes: 0, tasksCompleted: 0, tasksTotal: 0 },
        password 
    };

    // Save new user
    users.push(newUser); 
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
    return { success: true, message: "Registration successful." };
  } catch (e) {
    return { success: false, message: "Storage error." };
  }
};

export const loginUser = (email: string, password: string): { success: boolean, user?: User, message: string } => {
  try {
    const usersData = localStorage.getItem(STORAGE_KEY_USERS);
    const users: any[] = usersData ? JSON.parse(usersData) : [];
    
    const foundUser = users.find(u => u.email === email && u.password === password);
    
    if (foundUser) {
      const { password, ...userData } = foundUser; // Remove password from session object
      // Ensure legacy users have stats object
      if (!userData.stats) {
          userData.stats = { focusMinutes: 0, tasksCompleted: 0, tasksTotal: 0 };
      }
      return { success: true, user: userData as User, message: "Login successful." };
    }
    
    return { success: false, message: "Invalid email or password." };
  } catch (e) {
    return { success: false, message: "Login error." };
  }
};

export const googleLoginSimulate = (email: string): User => {
    // Check if this google user exists in our DB, if not create a new one
    const usersData = localStorage.getItem(STORAGE_KEY_USERS);
    const users: any[] = usersData ? JSON.parse(usersData) : [];
    
    let foundUser = users.find(u => u.email === email);
    
    if (!foundUser) {
        // Create new Google User
        foundUser = {
            name: email.split('@')[0],
            email: email,
            password: 'google-auth-linked',
            age: 18,
            classGrade: '12',
            section: 'A',
            gender: 'Male',
            dob: '2000-01-01',
            xp: 500, // Small starting bonus
            level: 1,
            badges: ['Early Adopter'],
            // Initialize with 0 for real-time tracking
            stats: { focusMinutes: 0, tasksCompleted: 0, tasksTotal: 0 }
        };
        users.push(foundUser);
        localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
    }
    
    const { password, ...userData } = foundUser;
    // Ensure legacy users have stats object
    if (!userData.stats) {
        userData.stats = { focusMinutes: 0, tasksCompleted: 0, tasksTotal: 0 };
    }
    return userData as User;
}
