
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  getDatabase,
  ref,
  onValue,
  update,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyB88FgihcKGgGIEQOkFYnwpYSd9LqsyH-c",
  authDomain: "pk-jaat-b4c2d.firebaseapp.com",
  databaseURL: "https://pk-jaat-b4c2d-default-rtdb.firebaseio.com",
  projectId: "pk-jaat-b4c2d",
  storageBucket: "pk-jaat-b4c2d.firebasestorage.app",
  messagingSenderId: "18018931297",
  appId: "1:18018931297:web:bf41b7a6f3c5ef2ecf9020",
  measurementId: "G-NF573GGB49"
};

// Admin UID
const ADMIN_UID = "O8efLaAkqVbR5PC2AKVEFDfWS9F3";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

const controlRef = ref(db, "pk_jaat_control");
const $ = (id) => document.getElementById(id);

let unsub = null;
let unsubConn = null;

function msg(text, ok) {
  const m = $("msg");
  m.textContent = text;
  m.className = "msg " + (ok ? "ok" : "err");
}

function validUrl(value) {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      !!url.hostname &&
      value.length <= 2048
    );
  } catch {
    return false;
  }
}

function startListening() {

  unsub = onValue(controlRef, (snap) => {

    const data = snap.val() || {};
    const enabled = data.redirect_enabled === true;

    $("status").textContent = enabled ? "ON" : "OFF";

    $("status").className =
      "pill " + (enabled ? "on" : "off");

    if (document.activeElement !== $("url")) {
      $("url").value = data.redirect_url || "";
    }

    $("updated").textContent = data.updated_at
      ? new Date(data.updated_at).toLocaleString()
      : "never";

  }, (error) => {
    msg("Read failed: " + error.code, false);
  });

  unsubConn = onValue(
    ref(db, ".info/connected"),
    (snapshot) => {

      const connected = snapshot.val() === true;

      $("conn").textContent =
        connected ? "Connected" : "Offline";

      $("conn").className =
        "pill " + (connected ? "on" : "off");
    }
  );
}

async function save(patch, successMessage) {

  try {

    await update(controlRef, {
      ...patch,
      updated_at: serverTimestamp()
    });

    msg(successMessage, true);

  } catch (error) {

    msg(
      error.code === "PERMISSION_DENIED"
        ? "Permission denied."
        : "Save failed: " + error.message,
      false
    );
  }
}

// Login
$("loginBtn").onclick = async () => {

  try {

    await signInWithEmailAndPassword(
      auth,
      $("email").value.trim(),
      $("password").value
    );

    msg("Login successful.", true);

  } catch (error) {
    msg("Login failed: " + error.code, false);
  }
};

// Logout
$("logoutBtn").onclick = async () => {

  try {
    await signOut(auth);
    msg("Logged out.", true);
  } catch (error) {
    msg("Logout failed: " + error.message, false);
  }
};

// Redirect ON
$("onBtn").onclick = () => {

  const url = $("url").value.trim();

  if (!validUrl(url)) {
    return msg("Enter a valid HTTPS URL.", false);
  }

  save({
    redirect_enabled: true,
    redirect_url: url
  }, "Redirect ON saved.");
};

// Redirect OFF
$("offBtn").onclick = () => {

  save({
    redirect_enabled: false
  }, "Redirect OFF saved.");
};

// Save URL
$("saveBtn").onclick = () => {

  const url = $("url").value.trim();

  if (!validUrl(url)) {
    return msg("Only valid HTTPS URLs are allowed.", false);
  }

  save({
    redirect_url: url
  }, "URL saved successfully.");
};

// Auth State + UID Verification
onAuthStateChanged(auth, async (user) => {

  if (unsub) {
    unsub();
    unsub = null;
  }

  if (unsubConn) {
    unsubConn();
    unsubConn = null;
  }

  if (!user) {
    $("loginCard").classList.remove("hidden");
    $("dashboard").classList.add("hidden");
    return;
  }

  if (user.uid !== ADMIN_UID) {

    $("loginCard").classList.remove("hidden");
    $("dashboard").classList.add("hidden");

    msg("Unauthorized Admin UID.", false);

    await signOut(auth);
    return;
  }

  $("loginCard").classList.add("hidden");
  $("dashboard").classList.remove("hidden");

  msg("Admin verified successfully.", true);

  startListening();
});
