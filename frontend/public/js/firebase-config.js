// ============================================
// FIREBASE CONFIGURATION
// COPY YOUR CONFIG FROM FIREBASE CONSOLE
// ============================================

// 🔥 IMPORTANT: Replace this with YOUR Firebase config
// Go to: Firebase Console → Project Settings → Your apps → Config
const firebaseConfig = {
  apiKey: "YOUR-API-KEY-HERE",
  authDomain: "YOUR-PROJECT.firebaseapp.com",
  projectId: "YOUR-PROJECT-ID",
  storageBucket: "YOUR-PROJECT.appspot.com",
  messagingSenderId: "YOUR-SENDER-ID",
  appId: "YOUR-APP-ID"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize services
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();

// Enable offline persistence
db.enablePersistence()
  .catch(err => console.log('Firebase persistence error:', err));

// Export for use in other files
window.auth = auth;
window.db = db;
window.storage = storage;

console.log('🔥 Firebase initialized successfully!');
console.log('📁 Project:', firebaseConfig.projectId);