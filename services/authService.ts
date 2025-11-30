
import { signInWithPopup, AuthError } from "firebase/auth";
import { auth, googleProvider } from "./firebaseConfig";
import { User } from "../types";
import { googleLoginSimulate } from "./storageService";

export const signInWithGoogle = async (): Promise<User | null> => {
  try {
    console.log("Attempting Google Sign-In...");
    // Opens the official Google Sign-In Window
    const result = await signInWithPopup(auth, googleProvider);
    
    // The signed-in user info.
    const firebaseUser = result.user;
    
    if (!firebaseUser) return null;

    // Map Firebase User to PathMentor User format
    const user: User = {
      name: firebaseUser.displayName || "Student",
      email: firebaseUser.email || "",
      photoURL: firebaseUser.photoURL || undefined,
      // Default values for new users
      classGrade: "10",
      section: "A",
      gender: "Male", 
      age: 16,
      xp: 0,
      level: 1,
      badges: ["Early Adopter"],
      dob: "2000-01-01",
      stats: {
        focusMinutes: 0,
        tasksCompleted: 0,
        tasksTotal: 0
      }
    };

    return user;
  } catch (error: any) {
    const errorCode = error.code;
    const errorMessage = error.message;
    console.warn("Firebase Google Sign-In Warning:", errorCode);
    
    // --- FALLBACK LOGIC ---
    // If the API Key is invalid (common in demos) or config is missing, 
    // fall back to the simulated login so the app is still usable.
    if (errorCode === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.' || 
        errorCode === 'auth/internal-error' || 
        errorCode === 'auth/configuration-not-found' ||
        errorCode === 'auth/invalid-api-key') {
        
        console.info("Falling back to Simulated Google Login for Demo...");
        await new Promise(resolve => setTimeout(resolve, 1000)); // Fake network delay
        return googleLoginSimulate("demo-user@gmail.com");
    }

    if (errorCode === 'auth/popup-closed-by-user') {
      throw new Error("Sign-in cancelled by user.");
    }
    if (errorCode === 'auth/network-request-failed') {
      throw new Error("Network error. Please check your internet connection.");
    }
    
    throw new Error(`Google Sign-In failed: ${errorMessage}`);
  }
};
