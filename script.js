/* ======================================
   FIREBASE IMPORTS (CDN - NO INSTALL)
====================================== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

/* ======================================
   YOUR FIREBASE CONFIG (AS GIVEN)
====================================== */
const firebaseConfig = {
  apiKey: "AIzaSyAwHCBOYy6yQjRkKeNcuN3nu0DaV2xphMw",
  authDomain: "online-voting-system-5d369.firebaseapp.com",
  projectId: "online-voting-system-5d369",
  storageBucket: "online-voting-system-5d369.firebasestorage.app",
  messagingSenderId: "441071011982",
  appId: "1:441071011982:web:c4c82c25cdeb44f00961df"
};

/* ======================================
   INITIALIZE FIREBASE
====================================== */
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

/* ======================================
   HELPER FUNCTIONS
====================================== */

// Age calculation
function calculateAge(dob) {
  const birth = new Date(dob);
  const today = new Date();

  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();

  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

// Country-based ID validation (SIMULATED)
function validateID(id, country) {
  const patterns = {
    Pakistan: /^[0-9]{5}-[0-9]{7}-[0-9]{1}$/,
    India: /^[0-9]{12}$/,
    "United States": /^[0-9]{3}-[0-9]{2}-[0-9]{4}$/,
    "United Kingdom": /^[A-Z]{2}[0-9]{6}$/,
    Canada: /^[0-9]{9}$/,
    Other: /^[A-Za-z0-9]{5,20}$/
  };
  return (patterns[country] || patterns.Other).test(id);
}

/* ======================================
   LOGIN & BACKEND VERIFICATION
====================================== */

window.login = async function () {
  const cnic = document.getElementById("cnic").value.trim();
  const dob = document.getElementById("dob").value;
  const country = document.getElementById("country").value;
  const msg = document.getElementById("loginMsg");

  msg.textContent = "";
  msg.className = "msg";

  if (!cnic || !dob || !country) {
    msg.textContent = "❌ All fields are required";
    msg.className = "msg error";
    return;
  }

  if (!validateID(cnic, country)) {
    msg.textContent = "❌ Invalid ID format for selected country";
    msg.className = "msg error";
    return;
  }

  if (calculateAge(dob) < 18) {
    msg.textContent = "❌ Age must be 18 or above";
    msg.className = "msg error";
    return;
  }

  try {
    const voterRef = doc(db, "voters", cnic);
    const voterSnap = await getDoc(voterRef);

    if (voterSnap.exists() && voterSnap.data().hasVoted === true) {
      msg.textContent = "❌ You already voted";
      msg.className = "msg error";
      return;
    }

    if (!voterSnap.exists()) {
      await setDoc(voterRef, {
        country: country,
        dob: dob,
        hasVoted: false,
        createdAt: serverTimestamp()
      });
    }

    localStorage.setItem("currentVoter", cnic);
    document.getElementById("loginBox").classList.add("hidden");
    document.getElementById("voteBox").classList.remove("hidden");

  } catch (error) {
    console.error(error);
    msg.textContent = "❌ Backend error occurred";
    msg.className = "msg error";
  }
};

/* ======================================
   VOTING (BACKEND CONTROLLED)
====================================== */

window.vote = async function (candidate) {
  const voterID = localStorage.getItem("currentVoter");
  const voteMsg = document.getElementById("voteMsg");

  try {
    const voterRef = doc(db, "voters", voterID);
    const voteRef = doc(db, "votes", "results");

    const voterSnap = await getDoc(voterRef);
    const voteSnap = await getDoc(voteRef);

    if (!voterSnap.exists()) {
      alert("❌ Voter not found");
      return;
    }

    if (voterSnap.data().hasVoted === true) {
      alert("❌ Vote already submitted");
      return;
    }

    let results = voteSnap.data();

    if (candidate === "A") results.candidateA += 1;
    else results.candidateB += 1;

    await updateDoc(voteRef, results);
    await updateDoc(voterRef, {
      hasVoted: true,
      votedAt: serverTimestamp()
    });

    voteMsg.textContent = "✅ Thank you! Your vote has been submitted.";
    voteMsg.className = "msg success";
    document.getElementById("backBtn").classList.remove("hidden");

  } catch (error) {
    console.error(error);
    voteMsg.textContent = "❌ Error submitting vote";
    voteMsg.className = "msg error";
  }
};

/* ======================================
   BACK TO LOGIN
====================================== */

window.goBack = function () {
  localStorage.removeItem("currentVoter");
  document.getElementById("voteBox").classList.add("hidden");
  document.getElementById("loginBox").classList.remove("hidden");
};
