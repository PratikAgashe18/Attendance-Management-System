import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCNBDDoFQ4Wc0yDSDFKSvzYPsXJr5l59M4",
  authDomain: "attendancemanagementbypratik18.firebaseapp.com",
  projectId: "attendancemanagementbypratik18",
  storageBucket: "attendancemanagementbypratik18.firebasestorage.app",
  messagingSenderId: "530544961532",
  appId: "1:530544961532:web:5d8fa576aa2e4d7cc57479",
  measurementId: "G-3CFQB1WJ77"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
