
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// REPLACE THESE WITH YOUR ACTUAL FIREBASE CONFIG KEYS
// You can get these from the Firebase Console -> Project Settings -> General -> Your Apps
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "AIzaSy...", 
  authDomain: "pathmentor-app.firebaseapp.com",
  projectId: "pathmentor-app",
  storageBucket: "pathmentor-app.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Scopes for Profile and Email (Equivalent to requestEmail() and requestProfile())
googleProvider.addScope('profile');
googleProvider.addScope('email');

export { auth, googleProvider };
