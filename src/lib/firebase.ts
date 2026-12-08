import { getApp, getApps, initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAGLTUzoE5gfU2bF_b3CTuz7Cr027RQmtc",
  authDomain: "cds-school-bus.firebaseapp.com",
  projectId: "cds-school-bus",
  storageBucket: "cds-school-bus.firebasestorage.app",
  messagingSenderId: "153917531796",
  appId: "1:153917531796:web:1d72c5af4ba3d22762f681",
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);
