 /* JobConnect – Firebase edition (Authentication + Cloud Firestore).
   Classic script (no build step, no extra files). The page works on its own; the database features
   switch on once you paste your Firebase settings below and open the site from an https address. */

/* ========== FIREBASE SETTINGS: paste yours here ==========
   Firebase console -> Project settings (gear) -> General -> Your apps -> Web app -> Config.
   These values are not secrets; your Firestore security rules protect the data. */
const firebaseConfig = {
  apiKey: "AIzaSyB4ZDuGOzDgyV-FQz8iSdd30PhL9aN_mrQ",
  authDomain: "jobconnect-8b9a1.firebaseapp.com",
  projectId: "jobconnect-8b9a1",
  storageBucket: "jobconnect-8b9a1.firebasestorage.app",
  messagingSenderId: "366827077530",
  appId: "1:366827077530:web:7856d6c128e110dc5bc423",
};

/* ========== COMPANY LOGO STORAGE (Cloudinary) ==========
   Logos are NOT stored in Firestore. Create a free Cloudinary account, add an UNSIGNED upload preset
   (see the setup steps) and paste the two values here. Leave both empty to keep logo uploads switched off. */
const LOGO_CONFIG = { cloudName: "opwefdfg", uploadPreset: "jobconnect_logos" };

/* ========== EMPLOYER VERIFICATION DOCUMENT STORAGE ==========
   "off"       = document uploads are switched off (business details are still collected, nothing is uploaded).
   "firestore" = documents are saved in PRIVATE Firestore documents that only the employer and admins can read.
   Firebase Storage is not available in this project, so this is the only private option that works today (max 700 KB per file). */
const VERIFY_STORAGE = "off";

/* ========== FIREBASE LOADER ========== */
const CONFIGURED = !!firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_");
let READY = false, auth, db;
let onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail;
let EmailAuthProvider, linkWithCredential, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, sendEmailVerification, reload, applyActionCode;
let collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, query, where, onSnapshot, writeBatch, orderBy, limit;
const notReadyMsg = () => CONFIGURED
  ? "Can't reach Firebase. Check your internet connection and open the site from an https address (see SETUP.md)."
  : "Database not connected. Paste your Firebase settings at the top of script.js (see SETUP.md).";

async function loadFirebase() {
  const base = "https://www.gstatic.com/firebasejs/10.12.2/";
  const [appM, authM, fsM] = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")]);
  ({ onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } = authM);
  ({ EmailAuthProvider, linkWithCredential, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, sendEmailVerification, reload, applyActionCode } = authM);
  ({ collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, query, where, onSnapshot, writeBatch, orderBy, limit } = fsM);
  const fb = appM.initializeApp(firebaseConfig);
  auth = authM.getAuth(fb); db = fsM.getFirestore(fb); READY = true;
}

/* ========== DATA ========== */
const COLORS = ["#142B4A", "#2563EB", "#0F766E", "#7C3AED", "#B45309", "#BE123C"];
const CATEGORIES = [
  ["Information Technology", "fa-laptop-code"],
  ["Business and Management", "fa-chart-line"],
  ["Marketing", "fa-bullhorn"],
  ["Engineering", "fa-gears"],
  ["Education", "fa-graduation-cap"],
  ["Healthcare", "fa-heart-pulse"],
  ["Customer Service", "fa-headset"],
  ["Finance and Accounting", "fa-coins"],
  ["Sales", "fa-handshake"],
  ["Human Resources", "fa-users"],
  ["Design and Creative", "fa-palette"],
  ["Hospitality and Tourism", "fa-hotel"],
  ["Construction", "fa-helmet-safety"],
  ["Manufacturing", "fa-industry"],
  ["Logistics and Transportation", "fa-truck"],
  ["Admin and Office Support", "fa-folder-open"],
  ["BPO and Call Center", "fa-phone-volume"],
  ["Legal", "fa-scale-balanced"],
  ["Agriculture", "fa-seedling"],
  ["Retail", "fa-store"],
  ["Food and Beverage Services", "fa-utensils"],
  ["Events and Recreation", "fa-champagne-glasses"],
  ["Internship and Work Immersion", "fa-user-graduate"],
  ["Freelance and Digital Services", "fa-globe"],
  ["Housekeeping and Cleaning Services", "fa-broom"],
  ["Reception and Front Desk Services", "fa-bell-concierge"],
];
// Old names that are renamed in the centralized list (keeps existing job postings in the right category)
const CAT_ALIAS = { "Logistics and Transport": "Logistics and Transportation" };
const CEBU_CITIES = ["Bogo", "Carcar", "Cebu City", "Danao", "Lapu-Lapu", "Mandaue", "Naga", "Talisay", "Toledo"];
const CEBU_MUNICIPALITIES = ["Alcantara", "Alcoy", "Alegria", "Aloguinsan", "Argao", "Asturias", "Badian", "Balamban", "Bantayan", "Barili", "Boljoon", "Borbon",
  "Carmen", "Catmon", "Compostela", "Consolacion", "Cordova", "Daanbantayan", "Dalaguete", "Dumanjug", "Ginatilan", "Liloan", "Madridejos", "Malabuyoc",
  "Medellin", "Minglanilla", "Moalboal", "Oslob", "Pilar", "Pinamungajan", "Poro", "Ronda", "Samboan", "San Fernando", "San Francisco", "San Remigio",
  "Santa Fe", "Santander", "Sibonga", "Sogod", "Tabogon", "Tabuelan", "Tuburan", "Tudela"];
const CEBU_PLACES = [...CEBU_CITIES, ...CEBU_MUNICIPALITIES];
const cebuLabel = (n) => (CEBU_CITIES.includes(n) && n !== "Cebu City" ? `${n} City` : n);
const LOCATIONS = ["Remote / Work from Home", "Manila", "Quezon City", "Makati", "Taguig (BGC)", "Pasig", "Mandaluyong", "Pasay", "Caloocan", "Parañaque",
  "Antipolo", "Calamba, Laguna", "Batangas City", "Baguio", "Angeles City, Pampanga", "Clark, Pampanga", "Naga City, Camarines Sur", "Legazpi, Albay", "Puerto Princesa",
  "Iloilo City", "Bacolod", "Dumaguete", "Tacloban", "Cagayan de Oro", "Davao City", "General Santos", "Zamboanga City",
  ...CEBU_PLACES.map((n) => (n === "Cebu City" ? n : `${cebuLabel(n)}, Cebu`))];
/* A job matches a Cebu place when its location names that place (and Cebu, or is just the place name) */
function locMatches(jobLoc, value) {
  const l = norm(jobLoc), v = norm(value);
  if (CEBU_PLACES.includes(value)) return l.includes(v) && (l.includes("cebu") || l === v || l === v + " city");
  if (v.startsWith("remote")) return l.includes("remote") || l.includes("work from home");
  return l === v || l.startsWith(v + ","); // ignores capitalization and extra spaces
}
const ACCEPT = "application/pdf,.pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png";
const MAX_KB = 700; // resumes are stored in Firestore documents (1 MB limit), so keep files small
const AUTH_ERRORS = {
  "auth/invalid-credential": "Account not found or incorrect password. If you signed up with Google, tap Continue with Google.", "auth/wrong-password": "Incorrect password. If you signed up with Google, tap Continue with Google.", "auth/user-not-found": "Account not found. Check your email or sign up.",
  "auth/email-already-in-use": "An account with this email already exists. Log in instead.", "auth/weak-password": "Use at least 6 characters.",
  "auth/invalid-email": "Enter a valid email address.", "auth/network-request-failed": "No internet connection. Try again.",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/unauthorized-domain": "This website's domain isn't authorized in Firebase yet. See SETUP.md.",
  "auth/account-exists-with-different-credential": "An account with this email already exists. Log in with your email and password instead.",
  "auth/operation-not-allowed": "This sign-in method isn't turned on yet. Enable it in Firebase Authentication → Sign-in method.",
  "auth/user-disabled": "This account has been disabled. Please contact support.",
  "auth/web-storage-unsupported": "Your browser is blocking storage. Enable cookies or try another browser.",
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups for this site and try again.",
  "auth/internal-error": "Something went wrong with sign-in. Please try again.",
};
const VERIFY_ERRORS = {
  "auth/too-many-requests": "Too many requests. Please wait a few minutes before asking for another email.",
  "auth/network-request-failed": "No internet connection. Check your network and try again.",
  "auth/invalid-email": "This email address looks invalid. Log out and sign up again with a correct email.",
  "auth/expired-action-code": "This verification link has expired. Log in and tap Resend Verification Email for a new one.",
  "auth/invalid-action-code": "This verification link is invalid or has already been used. If your email is still unverified, request a new link.",
  "auth/user-disabled": "This account has been disabled. Please contact support.",
  "auth/user-token-expired": "Your session expired. Please log in again.",
  "auth/requires-recent-login": "Please log out and log in again to continue.",
  "auth/user-not-found": "We couldn't find this account any more. Please sign up again.",
};
const authMessage = (e) => AUTH_ERRORS[e?.code] || "Something went wrong. Please try again.";

/* ========== HELPERS ========== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const peso = (n) => "₱" + Number(n).toLocaleString("en-PH");
const salary = (j) => `${peso(j.min)} – ${peso(j.max)} / month`;
const ago = (t) => { const d = Math.floor((Date.now() - t) / 864e5); return d < 1 ? "Today" : d === 1 ? "1 day ago" : `${d} days ago`; };
const colorFor = (n) => COLORS[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const logoSrc = (u) => (/^https:\/\/res\.cloudinary\.com\//.test(u || "") ? u.replace("/upload/", "/upload/c_fill,w_160,h_160,q_auto,f_auto/") : ""); // only our storage host is ever rendered
const badge = (n, logo) => (logoSrc(logo) ? `<img class="logo-ph logo-img" src="${esc(logoSrc(logo))}" alt="${esc(n)} logo" loading="lazy" referrerpolicy="no-referrer">`
  : `<span class="logo-ph" style="background:${colorFor(n)}" aria-hidden="true">${esc(n.split(" ").map((w) => w[0]).slice(0, 2).join(""))}</span>`);
const lines = (t) => t.split("\n").map((s) => s.trim()).filter(Boolean);
const list = (a) => `<ul>${(a || []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
const options = (first, arr) => `<option value="">${first}</option>` + arr.map((x) => `<option>${esc(x)}</option>`).join("");
const STATUSES = ["Submitted", "Under Review", "Shortlisted", "Accepted", "Rejected"];
const stClass = (s) => (s === "Shortlisted" || s === "Accepted" ? "good" : s === "Rejected" ? "bad" : s === "Under Review" ? "new" : "");
const emptyState = (icon, title, text, btn = "") => `<i class="${icon.includes("fa-solid") ? "" : "fa-regular "}${icon}"></i><h3>${title}</h3><p>${text}</p>${btn}`;
const readFile = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
const wide = () => matchMedia("(min-width:900px)").matches;
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const expired = (j) => !!j.deadline && j.deadline < todayStr();
const isOpen = (j) => j.status !== "closed" && j.status !== "blocked" && !expired(j);
const fmtDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  try { if (t.showPopover && !t.matches(":popover-open")) t.showPopover(); } catch { /* browsers without popover support */ }
  clearTimeout(toast.id);
  toast.id = setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => { try { if (!t.classList.contains("show") && t.matches(":popover-open")) t.hidePopover(); } catch { /* older browsers */ } }, 300);
  }, 3400);
}
function ask(title, text, yes = "Confirm", withReason = false) {
  return new Promise((res) => {
    const d = $("#confirmDlg"), r = $("#cReason");
    $("#cTitle").textContent = title; $("#cText").textContent = text; $("#cYes").textContent = yes; d.returnValue = "";
    r.hidden = !withReason; r.value = "";
    d.addEventListener("close", () => res(d.returnValue === "yes"), { once: true });
    d.showModal();
  });
}
function saveBlob(blob, name) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function fileProblem(f) {
  const okType = /\.(pdf|docx?|jpe?g|png)$/i.test(f.name) || /^(application\/(pdf|msword|vnd\.openxmlformats.*)|image\/(jpeg|png))$/.test(f.type);
  return !okType ? "Use a PDF, Word or image file." : f.size > MAX_KB * 1024 ? `File must be under ${MAX_KB} KB.` : "";
}
function downloadFile(r) {
  if (!r) return toast("No resume found.");
  try {
    saveBlob(dataBlob(r), r.name);
  } catch { toast("Couldn't open this resume file."); }
}
/* Runs a Firestore action, shows a friendly message on failure, returns true on success */
async function attempt(fn, failMsg) {
  if (!READY) { toast(notReadyMsg()); return false; }
  try { await fn(); return true; }
  catch (e) { console.error(e); toast(e.code === "permission-denied" ? "You don't have permission to do that." : failMsg || "Something went wrong. Check your connection and try again."); return false; }
}

/* ========== LIVE DATA (Firestore listeners) ========== */
let profile = null, myResume = null, jobs = [], apps = [], jobsLoaded = false, unsubs = [];
let adminData = { users: [], logs: [] }, siteSettings = { text: "", active: false };
const acctStatus = (u = profile) => (u ? u.status || (u.role === "employer" ? "pending" : "active") : "");
const jobMaps = { open: new Map(), own: new Map() };
let signingUp = false, userPromise = null, userPromiseUid = null, userError = "";
// sign-in states that are not "logged in yet": an unverified email, or a new Google user who still has to pick an account type
let awaitingVerify = null, awaitingRole = null, verifyReason = "return", lastVerifySent = 0, verifyTimer = null, roleSubmitting = false, authBound = false;
const VERIFY_COOLDOWN = 60;
const isGoogleUser = (u) => (u.providerData || []).some((p) => p.providerId === "google.com");

const me = () => profile;
const mySaved = () => profile?.saved || [];
const openJobs = () => jobs.filter(isOpen);
const allCats = () => CATEGORIES.map((c) => c[0]);
const catIcon = (n) => (CATEGORIES.find((c) => c[0] === n) || [0, "fa-tag"])[1];
const norm = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, " ").trim();
const allLocs = () => { const seen = new Set(); return [...LOCATIONS, ...jobs.map((j) => String(j.loc || "").trim().replace(/\s+/g, " "))].filter((l) => { const k = norm(l); if (!k || seen.has(k)) return false; seen.add(k); return true; }); }; // used for the employer's suggestions only
const hasApplied = (id) => !!profile && apps.some((a) => a.userId === profile.id && a.jobId === id);
const myJobs = (u) => jobs.filter((j) => j.owner === u.id);
const myApps = (u) => apps.filter((a) => a.jobOwner === u.id);
const statusOf = (a) => (!a.status || a.status === "Pending" ? "Submitted" : a.status);
let threads = [], msgs = [], activeThread = null, msgUnsub = null; const marking = new Set();
const mapDocs = (snap) => new Map(snap.docs.map((d) => [d.id, { id: d.id, ...d.data() }]));

function rebuildJobs() { jobs = [...new Map([...jobMaps.open, ...jobMaps.own]).values()].map((j) => (CAT_ALIAS[j.cat] ? { ...j, cat: CAT_ALIAS[j.cat] } : j)); renderAll(); }

function listenPublic() {
  onSnapshot(doc(db, "settings", "site"), (s) => renderAnnouncement(s.exists() ? s.data() : null), () => {});
  onSnapshot(query(collection(db, "jobs"), where("status", "==", "open")),
    (snap) => { jobMaps.open = mapDocs(snap); jobsLoaded = true; rebuildJobs(); },
    (err) => { console.error(err); jobsLoaded = true; renderAll(); toast("Couldn't load jobs. Check your connection."); });
}
function startUserListeners() {
  stopUserListeners();
  if (!profile) return;
  const onErr = (err) => console.error(err);
  if (profile.role === "admin") {
    unsubs.push(onSnapshot(collection(db, "users"), (s) => { adminData.users = [...mapDocs(s).values()]; renderAll(); }, onErr));
    unsubs.push(onSnapshot(collection(db, "verifications"), (s) => { adminData.vers = s.docs.map((d) => ({ id: d.id, ...d.data() })); renderAll(); }, onErr));
    unsubs.push(onSnapshot(collection(db, "jobs"), (s) => { jobMaps.own = mapDocs(s); rebuildJobs(); }, onErr));
    unsubs.push(onSnapshot(collection(db, "applications"), (s) => { apps = [...mapDocs(s).values()]; renderAll(); }, onErr));
    unsubs.push(onSnapshot(query(collection(db, "auditLogs"), orderBy("at", "desc"), limit(100)), (s) => { adminData.logs = s.docs.map((d) => ({ id: d.id, ...d.data() })); renderAll(); }, onErr));
    return;
  }
  unsubs.push(onSnapshot(query(collection(db, "threads"), where(profile.role === "employer" ? "employerId" : "seekerId", "==", profile.id)),
    (s) => { allThreads = s.docs.map((d) => ({ id: d.id, ...d.data() })); syncThreads(); renderAll(); }, onErr));
  // live updates to my own account (e.g. an admin approves my employer account)
  unsubs.push(onSnapshot(doc(db, "users", profile.id), (s) => { if (s.exists()) { const was = profile.status; profile = { ...profile, ...s.data(), id: profile.id }; verifyNotice(was); renderAll(); } }, onErr));
  if (profile.role === "employer") {
    unsubs.push(onSnapshot(query(collection(db, "jobs"), where("owner", "==", profile.id)), (s) => { jobMaps.own = mapDocs(s); rebuildJobs(); }, onErr));
    unsubs.push(onSnapshot(query(collection(db, "applications"), where("jobOwner", "==", profile.id)), (s) => { apps = [...mapDocs(s).values()]; renderAll(); }, onErr));
  } else {
    unsubs.push(onSnapshot(query(collection(db, "applications"), where("userId", "==", profile.id)), (s) => { apps = [...mapDocs(s).values()]; renderAll(); }, onErr));
  }
}
function stopUserListeners() { unsubs.forEach((u) => u()); unsubs = []; if (msgUnsub) msgUnsub(); msgUnsub = null; threads = []; allThreads = []; rawMsgs = []; msgs = []; activeThread = null; jobMaps.own = new Map(); apps = []; adminData = { users: [], logs: [] }; }

/* Called whenever the signed-in user changes (idempotent per user) */
function onUser(user) {
  if (!user) {
    userPromiseUid = null; userPromise = null; profile = null; myResume = null; awaitingVerify = null; awaitingRole = null; stopUserListeners();
    clearInterval(verifyTimer);
    ["#verifyDlg", "#roleDlg"].forEach((q) => { const d = $(q); if (d.open) d.close(); });
    if (view === "dash") showView("site");
    rebuildJobs(); return Promise.resolve();
  }
  if (userPromiseUid === user.uid) return userPromise;
  userPromiseUid = user.uid;
  userPromise = (async () => {
    userError = "";
    try {
      // Admin check: this read is only allowed by the security rules for the admin email(s). Everyone else is simply "not an admin".
      let isAdm = false;
      try { await getDoc(doc(db, "adminCheck", "ping")); isAdm = true; } catch (e) { console.info("Not an admin:", e.code); }
      // Email verification gate. Admins are exempt (their access comes from the email list in the rules); Google accounts arrive verified.
      // The same rule is enforced server-side in firestore.rules, so skipping this check in the browser gains nothing.
      if (!isAdm && !user.emailVerified) {
        profile = null; myResume = null; awaitingRole = null; stopUserListeners();
        awaitingVerify = user; renderAll(); openVerify(); return;
      }
      awaitingVerify = null; if ($("#verifyDlg").open) $("#verifyDlg").close();
      let snap = null;
      try { snap = await getDoc(doc(db, "users", user.uid)); } catch (e) { console.warn("Profile read failed:", e.code); if (!isAdm) throw e; }
      if (isAdm) {
        awaitingRole = null;
        const nm = snap && snap.exists() ? snap.data().name : "";
        profile = { id: user.uid, role: "admin", name: nm || (user.email || "Admin").split("@")[0], email: user.email, saved: [] }; myResume = null;
        startUserListeners(); renderAll(); return;
      }
      if (!snap.exists()) {
        if (isGoogleUser(user)) { profile = null; awaitingRole = user; renderAll(); openRole(); return; } // first Google sign-in: choose Job Seeker or Employer
        userPromiseUid = null; userError = "Account not found. Please sign up first.";
        await signOut(auth); return;
      }
      awaitingRole = null;
      profile = { id: user.uid, saved: [], ...snap.data() };
      myResume = profile.role === "seeker" ? (await getDoc(doc(db, "resumes", user.uid))).data() || null : null;
      startUserListeners(); renderAll();
    } catch (e) {
      console.error(e); userPromiseUid = null; userError = "We couldn't sign you in right now. Please try again.";
    }
  })();
  return userPromise;
}

/* ========== EMAIL VERIFICATION ========== */
function vMsg(text, kind = "") { const m = $("#vMsg"); m.textContent = text; m.className = "vmsg " + kind; }

function openVerify() {
  if (!awaitingVerify) return;
  const email = esc(awaitingVerify.email || "your email");
  $("#vText").innerHTML = verifyReason === "signup"
    ? `We sent a verification link to <b>${email}</b>. Open it to activate your account, then come back here and tap “I Have Verified My Email”.`
    : `Your email address <b>${email}</b> isn't verified yet. You must verify it before you can log in and use JobConnect. Check your inbox and spam folder, or send a new link.`;
  vMsg(verifyReason === "signup" ? "Check your email, and look in your spam or junk folder too." : "", verifyReason === "signup" ? "ok" : "");
  tickResend();
  if (!$("#verifyDlg").open) $("#verifyDlg").showModal();
}

function tickResend() {
  clearInterval(verifyTimer);
  const b = $("#vResend"), left = () => Math.max(0, Math.ceil((lastVerifySent + VERIFY_COOLDOWN * 1000 - Date.now()) / 1000));
  const upd = () => { const t = left(); b.disabled = t > 0; b.textContent = t > 0 ? `Resend in ${t}s` : "Resend Verification Email"; if (!t) clearInterval(verifyTimer); };
  upd(); if (left() > 0) verifyTimer = setInterval(upd, 1000);
}

async function sendVerification(user) {
  const web = location.protocol === "https:" || location.protocol === "http:";
  try { await sendEmailVerification(user, web ? { url: location.origin + location.pathname } : undefined); }
  catch (e) {
    // the "continue" link is optional: fall back to the plain email if the address isn't accepted
    if (["auth/unauthorized-continue-uri", "auth/invalid-continue-uri", "auth/missing-continue-uri"].includes(e.code)) await sendEmailVerification(user);
    else throw e;
  }
  lastVerifySent = Date.now();
}

async function resendVerification() {
  const u = awaitingVerify; if (!u) return;
  $("#vResend").disabled = true; vMsg("Sending…");
  try { await sendVerification(u); vMsg("Verification email sent. Check your inbox and spam folder.", "ok"); }
  catch (e) {
    console.error(e); vMsg(VERIFY_ERRORS[e.code] || authMessage(e), "err");
    if (e.code === "auth/too-many-requests") lastVerifySent = Date.now() + 2 * 60 * 1000; // back off for ~3 minutes
  }
  tickResend();
}

async function checkVerified() {
  const u = auth && auth.currentUser; if (!u || !awaitingVerify) return;
  const b = $("#vCheck"); b.disabled = true; vMsg("Checking…");
  try {
    await reload(u);
    if (!auth.currentUser || !auth.currentUser.emailVerified) {
      vMsg("We couldn't confirm your email yet. Open the link in the email we sent, then tap this button again. If the link expired, request a new one.", "err"); return;
    }
    await auth.currentUser.getIdToken(true); // refresh the token so the security rules see email_verified = true
    awaitingVerify = null; userPromiseUid = null; userPromise = null;
    await onUser(auth.currentUser);
    if (profile) { finishAuth(); toast(profile.role === "employer" && acctStatus() === "pending" ? "Email verified. Our team will review your employer account shortly." : `Email verified. Welcome, ${profile.name}!`); }
    else if (userError) { vMsg(userError, "err"); }
  } catch (e) { console.error(e); vMsg(VERIFY_ERRORS[e.code] || authMessage(e), "err"); }
  finally { b.disabled = false; }
}

/* Handles a verification link that points back to this site (only used if you customise the email action URL) */
async function handleActionLink() {
  const p = new URLSearchParams(location.search), code = p.get("oobCode");
  if (p.get("mode") !== "verifyEmail" || !code) return;
  history.replaceState(null, "", location.pathname + location.hash);
  try {
    if (auth.authStateReady) await auth.authStateReady();
    await applyActionCode(auth, code);
    if (auth.currentUser) { await reload(auth.currentUser); await auth.currentUser.getIdToken(true); userPromiseUid = null; userPromise = null; await onUser(auth.currentUser); }
    toast("Email verified! You can continue.");
  } catch (e) { toast(VERIFY_ERRORS[e.code] || "This verification link could not be used."); }
}

/* ========== GOOGLE SIGN-IN + ACCOUNT TYPE ========== */
const inAppBrowser = () => /FBAN|FBAV|Instagram|Line\/|MicroMessenger|Messenger|Snapchat|; wv\)/i.test(navigator.userAgent || "");

async function googleSignIn() {
  const err = $("#authErr"); err.textContent = "";
  if (!READY) return (err.textContent = notReadyMsg());
  if (inAppBrowser()) return (err.textContent = "Google sign-in doesn't work inside this app's built-in browser. Open JobConnect in Chrome or Safari and try again.");
  const btn = $("#gBtn"), label = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Opening Google…`;
  const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: "select_account" });
  try {
    let cred;
    try { cred = await signInWithPopup(auth, provider); }
    catch (e) {
      // popups are the most reliable choice on phones too; fall back to a full-page redirect when a browser blocks them
      if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") { await signInWithRedirect(auth, provider); return; }
      if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
      throw e;
    }
    verifyReason = "return"; await onUser(cred.user); finishAuth();
  } catch (e) { console.error(e); err.textContent = authMessage(e); }
  finally { btn.disabled = false; btn.innerHTML = label; }
}

function openRole() {
  const u = awaitingRole; if (!u) return;
  const f = $("#roleForm"); f.reset(); clearErrors(f); $("#roleErr").textContent = "";
  f.elements.name.value = u.displayName || (u.email || "").split("@")[0];
  syncRoleForm();
  if (!$("#roleDlg").open) $("#roleDlg").showModal();
}
function syncRoleForm() {
  const f = $("#roleForm"), role = f.elements.role.value;
  $$("[data-rcompany]", f).forEach((el) => (el.hidden = role !== "employer"));
  $$(".rolecard", f).forEach((c) => c.classList.toggle("on", c.querySelector("input").checked));
}
async function submitRole(e) {
  e.preventDefault();
  const f = e.target, x = f.elements, u = awaitingRole, err = $("#roleErr");
  if (!u || roleSubmitting || !validate(f)) return;
  const role = x.role.value === "employer" ? "employer" : "seeker"; // "admin" can never be chosen here, and the rules reject it too
  roleSubmitting = true; const btn = $("#roleBtn"); btn.disabled = true; btn.textContent = "Saving…"; err.textContent = "";
  try {
    const ref = doc(db, "users", u.uid);
    if (!(await getDoc(ref)).exists()) { // never overwrite an existing profile or role
      await setDoc(ref, { role, name: x.name.value.trim(), company: role === "employer" ? x.company.value.trim() : "", email: (u.email || "").toLowerCase(), saved: [], createdAt: Date.now(), status: role === "employer" ? "pending" : "active" });
    }
    awaitingRole = null; $("#roleDlg").close();
    userPromiseUid = null; userPromise = null; await onUser(u);
    if (profile) toast(profile.role === "employer" && acctStatus() === "pending" ? "Account created. Our team will review your employer account shortly." : `Welcome, ${profile.name}!`);
  } catch (ex) { console.error(ex); err.textContent = ex.code === "permission-denied" ? "We couldn't create your account. Please try again." : authMessage(ex); }
  finally { roleSubmitting = false; btn.disabled = false; btn.textContent = "Continue"; }
}
function cancelRole() { // closing the chooser without picking a type signs the half-created session out, so no profile is created
  if (!awaitingRole || roleSubmitting) return;
  awaitingRole = null; userPromiseUid = null; userPromise = null;
  signOut(auth).catch(() => {}); toast("Sign-up cancelled.");
}

/* shared tail of every successful sign-in */
function finishAuth() {
  if ($("#authDlg").open) $("#authDlg").close();
  if (awaitingVerify || awaitingRole || !profile) return; // the verification / account-type dialog takes over
  if (profile.role === "admin") { tab = "overview"; showView("dash"); }
  const next = pending; pending = null;
  if (next && !(next === openPost && profile.role !== "employer")) next();
}

/* ========== PUBLIC SITE ========== */
let view = "site", selected = null;
const PAGE = 8; let visible = PAGE;
let compVisible = 12; // Companies Hiring shows 12 cards, then a button loads 12 more

function showView(v) {
  view = v;
  $("#site").hidden = v !== "site"; $("#dashboard").hidden = v !== "dash";
  if (v === "dash") renderDash();
  window.scrollTo(0, 0);
}

function renderJobs(items) {
  const sv = mySaved(), shown = items.slice(0, visible);
  if (wide() && items.length && !items.some((j) => j.id === selected)) selected = items[0].id;
  $("#jobList").innerHTML = shown.map((j) => `
    <article class="card job ${j.id === selected && wide() ? "active" : ""}" data-a="details" data-v="${j.id}">
      <div class="job-top">${badge(j.company, j.logo)}<div><h3>${esc(j.title)}</h3><small>${esc(j.company)}</small></div>
        <button class="save ${sv.includes(j.id) ? "on" : ""}" data-a="save" data-v="${j.id}" aria-label="Save job" aria-pressed="${sv.includes(j.id)}"><i class="fa-${sv.includes(j.id) ? "solid" : "regular"} fa-bookmark"></i></button></div>
      <div class="meta"><span><i class="fa-solid fa-location-dot"></i>${esc(j.loc)}</span><span><i class="fa-solid fa-clock"></i>${esc(j.type)}</span><span><i class="fa-solid fa-peso-sign"></i>${salary(j)}</span>${j.exp && j.exp !== "Any level" ? `<span><i class="fa-solid fa-layer-group"></i>${esc(j.exp)}</span>` : ""}</div>
      <p>${esc(j.desc)}</p>
      <div class="job-foot">${Date.now() - j.at < 2 * 864e5 ? `<span class="pill new">New</span>` : ""}<span class="pill">${esc(j.cat)}</span>${hasApplied(j.id) ? `<button class="btn sm" disabled>Applied ✓</button>` : `<button class="btn sm" data-a="apply" data-v="${j.id}">Apply Now</button>`}<span class="date">${ago(j.at)}</span></div>
    </article>`).join("");
  const empty = $("#empty"), total = openJobs().length;
  empty.hidden = items.length > 0;
  if (!items.length) empty.innerHTML = !jobsLoaded ? emptyState("fa-solid fa-spinner fa-spin", "Loading jobs", "One moment…")
    : total ? (($("#fLoc").value || $("#loc").value.trim()) ? emptyState("fa-solid fa-location-dot", `No jobs found in “${esc($("#fLoc").value || $("#loc").value.trim())}”`, "Try a nearby city, a different spelling, or clear the location filter.") : emptyState("fa-face-frown", "No jobs match your search", "Try different keywords or clear a filter."))
    : emptyState("fa-folder-open", "No jobs posted yet", "JobConnect is brand new. Employers can post the first job in a minute.", `<button class="btn" data-a="post">Post a Job</button>`);
  $("#count").textContent = items.length ? `Showing ${shown.length} of ${items.length} job${items.length > 1 ? "s" : ""}` : "";
  const more = $("#more"); more.hidden = items.length <= shown.length; more.textContent = `Load more jobs (${items.length - shown.length} left)`;
  renderPanel(items.length > 0); renderChips();
}

function renderChips() {
  const lq = $("#fLocQ"); if (lq && document.activeElement !== lq) lq.value = $("#loc").value; // keep the filter search and the top search box in step
  const act = ["q", "loc", "fCat", "fType", "fLoc", "fSal"].filter((id) => $("#" + id).value.trim());
  $("#chips").innerHTML = act.map((id) => { const el = $("#" + id), label = el.tagName === "SELECT" ? el.options[el.selectedIndex].text : el.value.trim();
    return `<button class="chip" data-a="chip" data-v="${id}" aria-label="Remove filter ${esc(label)}">${esc(label)} <i class="fa-solid fa-xmark"></i></button>`; }).join("")
    + (act.length > 1 ? `<button class="link" data-a="clearall">Clear all</button>` : "");
  $("#filterToggle").innerHTML = `<i class="fa-solid fa-sliders"></i> Filters${act.length ? ` (${act.length})` : ""}`;
}

function renderHeroStats() {
  const oj = openJobs();
  $("#heroStats").innerHTML = [[oj.length, "Open jobs"], [new Set(oj.map((j) => j.company)).size, "Companies hiring"], [new Set(oj.map((j) => j.cat)).size, "Categories"]]
    .map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join("");
}

function detailHTML(j, dlg) {
  const open = isOpen(j);
  return `${dlg ? `<button class="x" data-a="close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>` : ""}
    <div class="job-top">${badge(j.company, j.logo)}<div><h3 ${dlg ? 'id="dTitle"' : ""}>${esc(j.title)}</h3><small class="muted">${esc(j.company)} · ${esc(j.loc)}</small></div></div>
    <div class="meta"><span><i class="fa-solid fa-clock"></i>${esc(j.type)}</span><span><i class="fa-solid fa-peso-sign"></i>${salary(j)}</span><span><i class="fa-solid fa-calendar"></i>${ago(j.at)}</span>${j.exp ? `<span><i class="fa-solid fa-layer-group"></i>${esc(j.exp)}</span>` : ""}${j.deadline ? `<span><i class="fa-solid fa-hourglass-half"></i>Apply by ${fmtDate(j.deadline)}</span>` : ""}</div>
    <span class="pill">${esc(j.cat)}</span><p class="muted">${esc(j.desc)}</p>
    <h4>Responsibilities</h4>${list(j.resp)}<h4>Qualifications and requirements</h4>${list(j.qual)}<h4>Benefits</h4>${list(j.ben)}<h4>Documents required to apply</h4>${list(["Resume", "Application Letter", ...(j.reqDocs || [])])}
    <div class="actbar">${!open ? `<span class="pill gray">${j.status === "open" && expired(j) ? "Application deadline has passed" : "No longer accepting applications"}</span>` : hasApplied(j.id) ? `<button class="btn" disabled>Applied ✓</button>` : `<button class="btn" data-a="apply" data-v="${j.id}">Apply Now</button>`}
      <button class="btn ghost" data-a="share" data-v="${j.id}"><i class="fa-solid fa-share-nodes"></i> Share</button></div>`;
}

function renderPanel(has) {
  const j = jobs.find((x) => x.id === selected);
  $("#panel").hidden = !(has && j);
  if (j) $("#panel").innerHTML = detailHTML(j, false);
}

function renderStatic() {
  $("#catList").innerHTML = allCats().map((n) => {
    const c = openJobs().filter((j) => j.cat === n).length;
    return `<button class="card cat" data-a="cat" data-v="${esc(n)}"><span class="ico"><i class="fa-solid ${catIcon(n)}"></i></span><span><b>${esc(n)}</b><small>${c} job${c === 1 ? "" : "s"}</small></span></button>`;
  }).join("");
  const seenC = new Set(), names = openJobs().map((j) => j.company).filter((c) => { const k = norm(c); if (seenC.has(k)) return false; seenC.add(k); return true; }); // same company spelled differently = one card
  $("#compList").innerHTML = names.slice(0, compVisible).map((n) => {
    const mine = openJobs().filter((j) => norm(j.company) === norm(n));
    return `<article class="card comp">${badge(n, (mine.find((j) => j.logo) || {}).logo)}<div><h3>${esc(n)}</h3><small>${esc(mine[0].cat)}</small></div>
      <span class="pill">${mine.length} open position${mine.length > 1 ? "s" : ""}</span>
      <button class="btn ghost sm" data-a="company" data-v="${esc(n)}">View Jobs</button></article>`;
  }).join("");
  $("#compEmpty").hidden = names.length > 0;
  const mc = $("#moreComps"); mc.hidden = names.length <= compVisible; mc.textContent = `Show more companies (${names.length - compVisible} left)`;
}

function renderFilters() {
  const keep = (s, html) => { const v = s.value; s.innerHTML = html; s.value = [...s.options].some((o) => o.value === v) ? v : ""; };
  keep($("#fCat"), options("All categories", allCats()));
  const cnt = (n) => openJobs().filter((j) => locMatches(j.loc, n)).length;
  const grp = (label, arr) => `<optgroup label="${label}">${arr.map((n) => `<option value="${esc(n)}">${esc(cebuLabel(n))}${cnt(n) ? ` (${cnt(n)})` : ""}</option>`).join("")}</optgroup>`;
  const rest = LOCATIONS.filter((l) => !CEBU_PLACES.includes(l) && !l.endsWith(", Cebu")); // fixed list: custom employer locations never add options here
  keep($("#fLoc"), `<option value="">All locations</option>${grp("Cebu – Cities", CEBU_CITIES)}${grp("Cebu – Municipalities", CEBU_MUNICIPALITIES)}${grp("Other locations", rest)}`);
  keep($("#postDlg [name=cat]"), options("Select a category", allCats()));
  $("#locList").innerHTML = LOCATIONS.map((l) => `<option value="${esc(l)}">`).join("");
}

function renderAuth() {
  const u = me();
  $("#authArea").innerHTML = u
    ? `<span class="who"><i class="fa-${u.role === "admin" ? "solid fa-user-shield" : "regular fa-circle-user"}"></i> ${esc(u.role === "employer" ? u.company : u.role === "admin" ? "Admin" : u.name)}</span>
       <button class="btn ghost sm" data-a="dash">${u.role === "admin" ? "Admin Console" : "Dashboard"}</button><button class="btn sm" data-a="logout">Log out</button>`
    : awaitingVerify ? `<span class="who"><i class="fa-solid fa-envelope-circle-check"></i> Verify your email</span><button class="btn sm" data-a="vopen">Verify now</button><button class="btn ghost sm" data-a="logout">Log out</button>`
    : awaitingRole ? `<span class="who"><i class="fa-solid fa-user-plus"></i> Finish sign-up</span><button class="btn sm" data-a="ropen">Continue</button><button class="btn ghost sm" data-a="logout">Log out</button>`
    : `<button class="btn ghost" data-a="auth" data-v="login">Login</button><button class="btn" data-a="auth" data-v="signup">Sign Up</button>`;
}

function renderAll() {
  renderStatic(); renderHeroStats(); renderFilters(); renderAuth(); applyFilters();
  if (view === "dash") {
    if (tab === "messages" && $("#msgLog")) { updateMsgBadge(); renderMsgs(); } // update in place so a half-typed reply is never lost
    else if (!document.activeElement?.closest?.("#dashMain input, #dashMain textarea")) renderDash();
  }
}

function applyFilters() {
  const q = $("#q").value.trim().toLowerCase(), loc = norm($("#loc").value);
  const cat = $("#fCat").value, type = $("#fType").value, fLoc = $("#fLoc").value, so = $("#fSort").value;
  const [lo, hi] = $("#fSal").value ? $("#fSal").value.split("-").map(Number) : [0, Infinity];
  renderJobs(openJobs().filter((j) =>
    (!q || [j.title, j.company, j.desc, j.cat].join(" ").toLowerCase().includes(q)) &&
    (!loc || norm(j.loc).includes(loc)) && (!cat || j.cat === cat) &&
    (!type || j.type === type) && (!fLoc || locMatches(j.loc, fLoc)) && j.max > lo && j.min < hi
  ).sort((a, b) => (so === "hi" ? b.max - a.max : so === "lo" ? a.min - b.min : b.at - a.at)));
}
function refilter() { visible = PAGE; applyFilters(); }
function resetFilters() { visible = PAGE; $("#searchForm").reset(); $$(".filters select").forEach((s) => (s.value = "")); applyFilters(); }
const go = () => $("#jobs").scrollIntoView();

/* ========== DASHBOARD ========== */
let tab = "overview", appF = { job: "", status: "", q: "" };
const TABS = {
  admin: [["overview", "fa-gauge", "Overview"], ["employers", "fa-building-circle-check", "Employers"], ["jobs", "fa-briefcase", "Jobs"], ["seekers", "fa-users", "Job Seekers"], ["activity", "fa-clock-rotate-left", "Activity"], ["settings", "fa-sliders", "Settings"], ["account", "fa-shield-halved", "Account"]],
  employer: [["overview", "fa-gauge", "Overview"], ["verification", "fa-id-card", "Verification"], ["jobs", "fa-briefcase", "My Jobs"], ["applicants", "fa-users", "Application Management"], ["messages", "fa-comments", "Messages"], ["account", "fa-shield-halved", "Account"]],
  seeker: [["overview", "fa-gauge", "Overview"], ["applications", "fa-paper-plane", "Applications"], ["saved", "fa-bookmark", "Saved Jobs"], ["resume", "fa-file-lines", "Resume"], ["messages", "fa-comments", "Messages"], ["account", "fa-shield-halved", "Account"]],
};
const stat = (n, label) => `<div class="stat"><b>${n}</b><span>${label}</span></div>`;

function resumeLinks(a) {
  const out = docsOf(a).map((d) => `<div class="docrow"><i class="fa-regular fa-file"></i><span><b>${esc(d.label)}:</b> ${esc(d.name)}</span><span class="acts"><button class="btn ghost sm" data-a="viewdoc" data-v="${a.id}:${d.key}">View</button><button class="btn ghost sm" data-a="dlresume" data-v="${a.id}:${d.key}">Download</button></span></div>`);
  if (a.rlink && /^https?:\/\//i.test(a.rlink)) out.push(`<a href="${esc(a.rlink)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-link"></i> Resume link</a>`);
  return out.join("") || `<span class="muted">No documents on file</span>`;
}

function appCard(a) {
  const st = statusOf(a);
  return `<article class="card appl">
    <div class="between"><div><h3>${esc(a.name)}</h3><small class="muted">Applied for <b>${esc(a.title)}</b> · ${ago(a.at)}</small></div><span class="pill ${stClass(st)}">${st}</span></div>
    <div class="meta"><span><i class="fa-solid fa-envelope"></i><a href="mailto:${esc(a.email)}">${esc(a.email)}</a></span><span><i class="fa-solid fa-phone"></i><a href="tel:${esc(a.phone)}">${esc(a.phone)}</a></span></div>
    ${a.note ? `<p class="muted">“${esc(a.note)}”</p>` : ""}
    <div class="docs">${resumeLinks(a)}</div>
    <div class="between"><label class="stsel">Status <select data-st="${a.id}" aria-label="Update application status">${STATUSES.map((x) => `<option ${x === st ? "selected" : ""}>${x}</option>`).join("")}</select></label>
      <div class="acts"><button class="btn sm" data-a="msgapp" data-v="${a.id}"><i class="fa-solid fa-comments"></i> Message</button></div></div>
  </article>`;
}

function renderAppList() {
  const u = me(), box = $("#appList"); if (!u || !box) return;
  const q = appF.q.toLowerCase(), all = myApps(u);
  const rows = all.filter((a) => (!appF.job || a.jobId === appF.job) && (!appF.status || statusOf(a) === appF.status) && (!q || (a.name + " " + a.email).toLowerCase().includes(q))).sort((a, b) => b.at - a.at);
  box.innerHTML = rows.length ? rows.map(appCard).join("") : `<div class="empty">${all.length
    ? emptyState("fa-face-meh", "No applicants match", "Try clearing a filter.")
    : emptyState("fa-user-clock", "No applicants yet", "When job seekers apply, they appear here in real time.")}</div>`;
}

const DASH = {
  employer: {
    overview(u) {
      const mj = myJobs(u), ma = myApps(u);
      return acctBanner(u) + `<div class="stats">${stat(mj.filter(isOpen).length, "Open jobs")}${stat(mj.filter((j) => !isOpen(j)).length, "Closed jobs")}${stat(ma.length, "Total applicants")}${stat(ma.filter((a) => statusOf(a) === "Submitted").length, "Awaiting review")}${stat(ma.filter((a) => statusOf(a) === "Shortlisted").length, "Shortlisted")}</div>
        <div class="box"><div class="between"><h3>Recent applicants</h3><button class="btn sm" data-a="post">+ Post a Job</button></div>
        ${ma.length ? ma.slice().sort((a, b) => b.at - a.at).slice(0, 5).map(appCard).join("") : `<p class="muted">No applicants yet. Post a job to start receiving applications.</p>`}</div>`;
    },
    jobs(u) {
      const mj = myJobs(u).sort((a, b) => b.at - a.at);
      return acctBanner(u) + `<div class="between"><h3>My Jobs (${mj.length})</h3><button class="btn sm" data-a="post">+ Post a Job</button></div>` + (mj.length ? mj.map((j) => {
        const n = apps.filter((a) => a.jobId === j.id).length, closed = j.status === "closed";
        return `<article class="card jobrow"><div class="between"><div><h3>${esc(j.title)}</h3><small class="muted">${esc(j.cat)} · ${esc(j.loc)} · ${salary(j)} · posted ${ago(j.at)}</small></div>
          <span class="pill ${isOpen(j) ? "good" : "gray"}">${j.status === "blocked" ? "Removed by admin" : closed ? "Unposted" : expired(j) ? "Expired" : "Open"}</span></div>
          <div class="acts"><button class="btn sm" data-a="jobapps" data-v="${j.id}"><i class="fa-solid fa-users"></i> ${n} applicant${n === 1 ? "" : "s"}</button>
          <button class="btn ghost sm" data-a="details" data-v="${j.id}">View</button>${j.status === "blocked" ? "" : `<button class="btn ghost sm" data-a="editjob" data-v="${j.id}">Edit</button>`}
          ${j.status === "blocked" ? "" : closed ? `<button class="btn ghost sm" data-a="reopen" data-v="${j.id}">Repost job</button>` : `<button class="btn ghost sm" data-a="closejob" data-v="${j.id}">Unpost job</button>`}
          <button class="btn ghost sm" data-a="deljob" data-v="${j.id}">Delete</button></div></article>`;
      }).join("") : `<div class="empty">${emptyState("fa-briefcase", "No jobs yet", "Post as many jobs as you need.", `<button class="btn" data-a="post">Post a Job</button>`)}</div>`);
    },
    applicants(u) {
      const mj = myJobs(u);
      return `<h3>Applicants</h3><div class="bar">
        <select data-f="job" aria-label="Filter by job"><option value="">All jobs</option>${mj.map((j) => `<option value="${j.id}" ${appF.job === j.id ? "selected" : ""}>${esc(j.title)}</option>`).join("")}</select>
        <select data-f="status" aria-label="Filter by status"><option value="">All statuses</option>${STATUSES.map((s) => `<option ${appF.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>
        <input data-f="q" type="search" placeholder="Search name or email" value="${esc(appF.q)}" aria-label="Search applicants"></div><div id="appList" class="dash-main"></div>`;
    },
  },
  seeker: {
    overview(u) {
      const mine = apps.filter((a) => a.userId === u.id);
      return acctBanner(u) + `<div class="stats">${stat(mine.length, "Applications")}${stat(mine.filter((a) => statusOf(a) === "Shortlisted").length, "Shortlisted")}${stat(mySaved().length, "Saved jobs")}${stat(myResume ? "Yes" : "No", "Resume saved")}</div>
        <div class="box"><h3>Ready for your next role?</h3><p class="muted">Browse the latest jobs, save the ones you like and apply in a few taps. A resume and an application letter are required for every application.</p><div class="acts"><button class="btn" data-a="findjobs">Find Jobs</button></div></div>`;
    },
    applications(u) {
      const mine = apps.filter((a) => a.userId === u.id).sort((a, b) => b.at - a.at);
      return `<h3>My Applications (${mine.length})</h3>` + (mine.length ? mine.map((a) => {
        const j = jobs.find((x) => x.id === a.jobId), st = statusOf(a);
        return `<article class="card jobrow"><div class="between"><div class="job-top">${badge(a.company, j && j.logo)}<div><h3>${esc(a.title)}</h3><small class="muted">${esc(a.company)} · applied ${ago(a.at)}</small></div></div>
          <span class="pill ${stClass(st)}">${st}</span></div>${!j ? `<span class="pill gray">Job no longer available</span>` : !isOpen(j) ? `<span class="pill gray">Job closed</span>` : ""}
          <div class="acts">${j ? `<button class="btn ghost sm" data-a="details" data-v="${j.id}">View job</button>` : ""}${threads.some((t) => t.id === a.id) ? `<button class="btn sm" data-a="msgapp" data-v="${a.id}">Messages</button>` : ""}<button class="btn ghost sm" data-a="withdraw" data-v="${a.id}">Withdraw</button></div></article>`;
      }).join("") : `<div class="empty">${emptyState("fa-paper-plane", "No applications yet", "Apply to a job and track it here.", `<button class="btn" data-a="findjobs">Find Jobs</button>`)}</div>`);
    },
    saved() {
      const sv = jobs.filter((j) => mySaved().includes(j.id));
      return `<h3>Saved Jobs (${sv.length})</h3>` + (sv.length ? sv.map((j) => `<article class="card jobrow"><div class="between"><div><h3>${esc(j.title)}</h3><small class="muted">${esc(j.company)} · ${esc(j.loc)} · ${salary(j)}</small></div>
        ${!isOpen(j) ? `<span class="pill gray">Closed</span>` : ""}</div><div class="acts"><button class="btn ghost sm" data-a="details" data-v="${j.id}">View</button><button class="btn ghost sm" data-a="save" data-v="${j.id}">Remove</button></div></article>`).join("")
        : `<div class="empty">${emptyState("fa-bookmark", "Nothing saved", "Tap the bookmark on a job to save it for later.")}</div>`);
    },
    resume() {
      const r = myResume;
      return `<h3>Resume</h3><div class="box">${r ? `<p><i class="fa-regular fa-file"></i> <b>${esc(r.name)}</b></p><div class="acts"><button class="btn ghost sm" data-a="dlmine">Download</button><button class="btn ghost sm" data-a="pickprofile">Replace</button><button class="btn ghost sm" data-a="rmresume">Remove</button></div>`
        : `<p class="muted">No resume saved yet. Save one here to reuse it when you apply.</p><div class="acts"><button class="btn sm" data-a="pickprofile"><i class="fa-solid fa-upload"></i> Upload resume</button></div>`}
        <input type="file" id="resumeUp" class="sr" accept="${ACCEPT}" tabindex="-1"><small class="muted">PDF, Word, JPG or PNG, up to ${MAX_KB} KB. Your saved resume is pre-filled when you apply, and you can replace it before submitting.</small></div>`;
    },
  },
};

/* ---------- Admin console ---------- */
let adminF = { q: "", status: "" };
const ST = { approved: "good", active: "good", pending: "new", review: "new", resubmit: "new", rejected: "bad", suspended: "bad", open: "good", blocked: "bad" };
const when = (t) => (t ? new Date(t).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "–");
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const pendingEmployers = () => adminData.users.filter((u) => u.role === "employer" && acctStatus(u) === "pending");
const jobState = (j) => (j.status === "blocked" ? "blocked" : j.status === "closed" ? "unposted" : expired(j) ? "expired" : "open");

function acctBanner(u) {
  const st = acctStatus(u);
  if (st === "approved" || st === "active") return "";
  const map = {
    pending: ["fa-hourglass-half", "Your employer account is awaiting approval", "Our team reviews every employer before they can post jobs. You will be able to post as soon as you are approved."],
    rejected: ["fa-circle-xmark", "Your employer account wasn't approved", u.note || "Please contact support if you think this is a mistake."],
    review: ["fa-magnifying-glass", "Your documents are under review", "An administrator is checking your verification documents. You can post jobs once you are approved."],
    resubmit: ["fa-file-circle-exclamation", "Please correct and resubmit your documents", u.note || "An administrator asked for corrected or additional documents. Open the Verification tab."],
    suspended: ["fa-ban", "Your account is suspended", u.note || "Please contact support."],
  };
  const [i, t, p] = map[st] || map.pending;
  return `<div class="notice ${st}"><i class="fa-solid ${i}"></i><div><b>${t}</b><p>${esc(p)}</p></div></div>`;
}

function empCard(e) {
  const st = acctStatus(e), mj = jobs.filter((j) => j.owner === e.id), ap = apps.filter((a) => a.jobOwner === e.id);
  return `<article class="card jobrow"><div class="between"><div><h3>${esc(e.company || "(no company)")}</h3><small class="muted">${esc(e.name)} · ${esc(e.email)} · joined ${when(e.createdAt)}</small></div><span class="pill ${ST[st]}">${st}</span></div>
    <small class="muted">${plural(mj.length, "job")} · ${plural(ap.length, "applicant")}${e.note ? ` · Note: ${esc(e.note)}` : ""}</small>
    <div class="acts">${st !== "approved" ? `<button class="btn sm" data-a="empapprove" data-v="${e.id}">${st === "suspended" ? "Reinstate" : "Approve"}</button>` : ""}${st === "pending" ? `<button class="btn ghost sm" data-a="empreject" data-v="${e.id}">Reject</button>` : ""}${st === "approved" ? `<button class="btn ghost sm" data-a="empsuspend" data-v="${e.id}">Suspend</button>` : ""}</div></article>`;
}
function adminJobCard(j) {
  const s = jobState(j), n = apps.filter((a) => a.jobId === j.id).length;
  return `<article class="card jobrow"><div class="between"><div><h3>${esc(j.title)}</h3><small class="muted">${esc(j.company)} · ${esc(j.cat)} · ${esc(j.loc)} · ${salary(j)} · posted ${ago(j.at)}</small></div>
    <span class="pill ${ST[s] || "gray"}">${s === "blocked" ? "removed" : s}</span></div><small class="muted">${plural(n, "applicant")}</small>
    <div class="acts"><button class="btn ghost sm" data-a="details" data-v="${j.id}">View</button>${s === "blocked" ? `<button class="btn sm" data-a="jobrestore" data-v="${j.id}">Restore</button>` : `<button class="btn ghost sm" data-a="jobtakedown" data-v="${j.id}">Take down</button>`}<button class="btn ghost sm" data-a="deljob" data-v="${j.id}">Delete</button></div></article>`;
}
function seekerCard(u) {
  const st = acctStatus(u), n = apps.filter((a) => a.userId === u.id).length;
  return `<article class="card jobrow"><div class="between"><div><h3>${esc(u.name)}</h3><small class="muted">${esc(u.email)} · joined ${when(u.createdAt)}</small></div><span class="pill ${ST[st]}">${st}</span></div>
    <small class="muted">${plural(n, "application")}${u.note ? ` · Note: ${esc(u.note)}` : ""}</small>
    <div class="acts">${st === "suspended" ? `<button class="btn sm" data-a="userreactivate" data-v="${u.id}">Reactivate</button>` : `<button class="btn ghost sm" data-a="usersuspend" data-v="${u.id}">Suspend</button>`}</div></article>`;
}
const filterChips = (opts) => `<div class="chips">${opts.map((s) => `<button class="chip ${adminF.status === s ? "on" : ""}" data-a="afilter" data-v="status:${s}">${s || "All"}</button>`).join("")}</div>
  <div class="bar"><input data-af="q" type="search" placeholder="Search" value="${esc(adminF.q)}" aria-label="Search"></div><div id="admList" class="dash-main"></div>`;

DASH.admin = {
  overview() {
    const us = adminData.users, emps = us.filter((u) => u.role === "employer"), pend = pendingEmployers(), oj = jobs.filter(isOpen);
    const cats = Object.entries(oj.reduce((m, j) => ((m[j.cat] = (m[j.cat] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 6), max = cats[0] ? cats[0][1] : 1;
    const byStatus = STATUSES.map((s) => [s, apps.filter((a) => statusOf(a) === s).length]);
    return `<div class="stats">${stat(pend.length, "Pending employers")}${stat(emps.filter((e) => acctStatus(e) === "approved").length, "Approved employers")}${stat(us.filter((u) => u.role === "seeker" && u.id !== profile.id).length, "Job seekers")}${stat(oj.length, "Open jobs")}${stat(apps.length, "Applications")}${stat(jobs.filter((j) => j.status === "blocked").length, "Removed jobs")}</div>
      <div class="box">${pend.length ? `<h3>Needs your attention (${pend.length})</h3>${pend.slice(0, 5).map(empCard).join("")}<div class="acts"><button class="btn ghost sm" data-a="tab" data-v="employers">View all employers</button></div>` : `<h3>All caught up</h3><p class="muted">No employers are waiting for approval.</p>`}</div>
      <div class="box"><h3>Open jobs by category</h3>${cats.length ? cats.map(([c, n]) => `<div class="barrow"><span>${esc(c)}</span><div class="barwrap"><i style="width:${Math.round((n / max) * 100)}%"></i></div><b>${n}</b></div>`).join("") : `<p class="muted">No open jobs yet.</p>`}</div>
      <div class="box"><h3>Applications by status</h3><div class="acts">${byStatus.map(([s, n]) => `<span class="pill ${stClass(s)}">${s}: ${n}</span>`).join("")}</div></div>
      <div class="box"><h3>Latest activity</h3>${logList(adminData.logs.slice(0, 5))}</div>`;
  },
  employers() { return `<h3>Employers</h3>${filterChips(["", "pending", "review", "resubmit", "approved", "rejected", "suspended"])}`; },
  jobs() { return `<h3>All jobs</h3>${filterChips(["", "open", "unposted", "expired", "blocked"])}`; },
  seekers() { return `<h3>Job seekers</h3><div class="bar"><input data-af="q" type="search" placeholder="Search name or email" value="${esc(adminF.q)}" aria-label="Search"></div><div id="admList" class="dash-main"></div>`; },
  activity() { return `<div class="between"><h3>Activity log</h3>${adminData.logs.length ? `<button type="button" class="btn ghost sm" data-a="logclear"><i class="fa-regular fa-trash-can"></i> Clear All Activity Logs</button>` : ""}</div><div class="box">${logList(adminData.logs, true)}</div>`; },
  settings() {
    return `<h3>Site settings</h3><div class="box"><h3>Announcement banner</h3><p class="muted">Shown at the top of the site for every visitor. Visitors can dismiss it.</p>
      <textarea id="annText" rows="3" maxlength="240" placeholder="e.g. Scheduled maintenance on Sunday, 10 PM">${esc(siteSettings.text)}</textarea>
      <label class="check"><input type="checkbox" id="annOn" ${siteSettings.active ? "checked" : ""}> Show the banner</label>
      <div class="acts"><button class="btn sm" data-a="annsave">Save announcement</button></div></div>
      <div class="box"><h3>Your account</h3><p class="muted">${esc(profile.name)} · ${esc(profile.email)}</p></div>`;
  },
};
const hasProvider = (u, p) => !!u && (u.providerData || []).some((x) => x.providerId === p);
function accountTab(u) {
  const cu = auth && auth.currentUser, google = hasProvider(cu, "google.com"), pw = hasProvider(cu, "password");
  return `<h3>Account</h3>${u.role === "employer" ? logoBox(u) : ""}<div class="box"><p><b>${esc(u.name)}</b><br><small class="muted">${esc(u.email)} · ${{ employer: "Employer", seeker: "Job seeker", admin: "Administrator" }[u.role]}</small></p>
      <p class="muted">Ways you can sign in</p><div class="acts">${google ? `<span class="pill good"><i class="fa-brands fa-google"></i> Google</span>` : ""}${pw ? `<span class="pill good"><i class="fa-solid fa-key"></i> Email &amp; password</span>` : ""}</div></div>
    ${pw ? `<div class="box"><h3>Password</h3><p class="muted">Forgot it or want a new one? We'll email you a reset link.</p><div class="acts"><button class="btn ghost sm" data-a="resetpw">Email me a reset link</button></div></div>`
      : `<div class="box"><h3>Add a password</h3><p class="muted">You signed in with Google. Add a password to also log in with your email (${esc(u.email)}).</p>
        <form id="pwForm" class="pwform" novalidate><label>New password<input name="pw" type="password" autocomplete="new-password" required></label>
        <label>Confirm password<input name="pw2" type="password" autocomplete="new-password" required></label><p class="err" id="pwErr" role="alert"></p><button class="btn sm" type="submit">Add password</button></form></div>`}`;
}
DASH.employer.account = DASH.seeker.account = DASH.admin.account = accountTab;

async function addPassword(e) {
  e.preventDefault();
  const x = e.target.elements, err = $("#pwErr"), u = auth && auth.currentUser;
  err.textContent = "";
  if (!u) return;
  if (x.pw.value.length < 6) return (err.textContent = "Use at least 6 characters.");
  if (x.pw.value !== x.pw2.value) return (err.textContent = "The passwords don't match.");
  try {
    await linkWithCredential(u, EmailAuthProvider.credential(u.email, x.pw.value));
    toast("Password added. You can now log in with your email and password."); renderDash();
  } catch (ex) {
    console.error(ex);
    err.textContent = ex.code === "auth/requires-recent-login" ? "For your security, log out, sign in with Google again, then add your password."
      : ex.code === "auth/provider-already-linked" ? "This account already has a password."
      : ex.code === "auth/credential-already-in-use" ? "This email is already used by another login method." : authMessage(ex);
  }
}
async function emailResetLink() {
  try { await sendPasswordResetEmail(auth, profile.email); toast("Reset link sent. Check your email."); }
  catch (ex) { toast(VERIFY_ERRORS[ex.code] || authMessage(ex)); }
}

const logList = (rows, del) => rows.length ? `<ul class="log">${rows.map((l) => `<li><div class="logrow"><div><b>${esc(l.adminName)}</b> ${esc(l.action)}<small class="muted">${new Date(l.at).toLocaleString("en-PH")}</small></div>${del ? `<button type="button" class="btn ghost sm" data-a="logdel" data-v="${l.id}" aria-label="Delete this activity log"><i class="fa-regular fa-trash-can"></i> Delete</button>` : ""}</div></li>`).join("")}</ul>` : `<p class="muted">No activity yet.</p>`;

function renderAdminList() {
  const box = $("#admList"); if (!box || profile?.role !== "admin") return;
  const q = adminF.q.toLowerCase(), has = (...f) => !q || f.join(" ").toLowerCase().includes(q), byNew = (a, b) => (b.createdAt || 0) - (a.createdAt || 0);
  let rows = [];
  if (tab === "employers") rows = adminData.users.filter((u) => u.role === "employer" && (!adminF.status || acctStatus(u) === adminF.status) && has(u.company, u.name, u.email)).sort(byNew).map(empCard);
  else if (tab === "jobs") rows = jobs.filter((j) => (!adminF.status || jobState(j) === adminF.status) && has(j.title, j.company, j.cat, j.loc)).sort((a, b) => b.at - a.at).map(adminJobCard);
  else if (tab === "seekers") rows = adminData.users.filter((u) => u.role === "seeker" && u.id !== profile.id && has(u.name, u.email)).sort(byNew).map(seekerCard);
  box.innerHTML = rows.length ? rows.join("") : `<div class="empty">${emptyState("fa-inbox", "Nothing found", "Try a different filter or search.")}</div>`;
}

async function logAction(action, target) {
  try { await addDoc(collection(db, "auditLogs"), { at: Date.now(), adminId: profile.id, adminName: profile.name, action, target }); } catch (e) { console.error(e); }
}
async function setAcctStatus(uid, status) {
  const u = adminData.users.find((x) => x.id === uid); if (!u) return;
  const label = u.role === "employer" ? u.company : u.name, needsReason = status === "rejected" || status === "suspended" || status === "resubmit";
  const verb = { approved: u.status === "suspended" ? "Reinstate" : "Approve", rejected: "Reject", suspended: "Suspend", active: "Reactivate", review: "Mark under review", resubmit: "Request resubmission" }[status];
  let note = "";
  if (needsReason) {
    if (!(await ask(`${verb} ${label}?`, status === "resubmit" ? "They will be asked to correct or replace their documents. Explain what is needed." : status === "rejected" ? "They won't be able to post jobs. Add a reason they will see. They can correct their details and resubmit." : "They will be blocked, and their open jobs are hidden. Add a reason they will see.", verb, true))) return;
    note = $("#cReason").value.trim();
  }
  const ok = await attempt(async () => {
    const batch = writeBatch(db);
    batch.update(doc(db, "users", uid), { status, note, reviewedAt: Date.now(), reviewedBy: profile.id });
    if (u.role === "employer" && status === "suspended") jobs.filter((j) => j.owner === uid && j.status === "open").forEach((j) => batch.update(doc(db, "jobs", j.id), { status: "blocked", blockedBy: "suspension", prevStatus: "open" }));
    if (u.role === "employer" && status === "approved") jobs.filter((j) => j.owner === uid && j.status === "blocked" && j.blockedBy === "suspension").forEach((j) => batch.update(doc(db, "jobs", j.id), { status: j.prevStatus || "open", blockedBy: "", prevStatus: "" }));
    await batch.commit();
  }, "Couldn't update the account.");
  if (ok) { logAction(`${{ approved: "approved", rejected: "rejected", suspended: "suspended", active: "reactivated", review: "marked under review", resubmit: "requested resubmission from" }[status]} ${u.role} “${label}”`, uid); toast(`${label}: ${status}.`); }
}
async function setJobBlocked(id, block) {
  const j = jobs.find((x) => x.id === id); if (!j) return;
  if (block && !(await ask("Take down this job?", "It is hidden from the public and the employer can't repost it until you restore it.", "Take down"))) return;
  const ok = await attempt(() => updateDoc(doc(db, "jobs", id), block ? { status: "blocked", blockedBy: "admin", prevStatus: j.status } : { status: j.prevStatus || "open", blockedBy: "", prevStatus: "" }), "Couldn't update the job.");
  if (ok) { logAction(`${block ? "took down" : "restored"} job “${j.title}” (${j.company})`, id); toast(block ? "Job taken down." : "Job restored."); }
}
async function saveAnnouncement() {
  const text = $("#annText").value.trim(), active = $("#annOn").checked;
  if (active && !text) return toast("Write the announcement text first.");
  if (await attempt(() => setDoc(doc(db, "settings", "site"), { text, active, at: Date.now() }), "Couldn't save the announcement.")) { logAction(active ? "published an announcement" : "turned off the announcement", "site"); toast("Announcement saved."); }
}
function renderAnnouncement(d) {
  siteSettings = d || { text: "", active: false };
  let seen = ""; try { seen = sessionStorage.getItem("jc_ann") || ""; } catch { /* private mode */ }
  $("#announceText").textContent = siteSettings.text; $("#announce").hidden = !(siteSettings.active && siteSettings.text && seen !== siteSettings.text);
}

function renderDash() {
  const u = me(); if (!u) return showView("site");
  const tabs = TABS[u.role]; if (!tabs.some((t) => t[0] === tab)) tab = "overview";
  const bd = (k) => (u.role === "employer" && k === "applicants" ? myApps(u).length : u.role === "admin" && k === "employers" ? pendingEmployers().length : k === "messages" ? unreadCount(u) : 0);
  $("#dashHead").innerHTML = `<h2>${esc(u.role === "employer" ? u.company : u.name)}</h2><p class="muted">${{ employer: "Employer", seeker: "Job seeker", admin: "Administrator" }[u.role]}<span class="hide-sm"> · ${esc(u.email)}</span></p>`;
  $("#dashNav").innerHTML = tabs.map(([k, i, l]) => `<button data-a="tab" data-v="${k}" class="${k === tab ? "on" : ""}" aria-current="${k === tab}"><i class="fa-solid ${i}"></i> ${l}${bd(k) ? ` <span class="pill ${u.role === "admin" ? "new" : ""}">${bd(k)}</span>` : ""}</button>`).join("");
  $("#dashMain").innerHTML = DASH[u.role][tab](u);
  if (tab === "applicants") renderAppList();
  if (tab === "verification") renderVerDocs();
  if (tab === "messages") renderMsgs();
  if (u.role === "admin") renderAdminList();
}

/* Dashboard actions (all writes go to Firestore; the live listeners refresh the screen) */
async function setJobStatus(id, open) {
  if (!open && !(await ask("Unpost this job?", "It will be hidden from job seekers. Your applicants stay in your dashboard and you can repost it any time.", "Unpost job"))) return;
  if (await attempt(() => updateDoc(doc(db, "jobs", id), { status: open ? "open" : "closed" }), "Couldn't update the job."))
    toast(open ? "Job reposted. It is public again." : "Job unposted. Job seekers can no longer see it.");
}
async function delJob(id) {
  if (!(await ask("Delete this job permanently?", "The job and all of its applications will be removed. This can't be undone. (Use Unpost to hide it instead.)", "Delete"))) return;
  const ok = await attempt(async () => {
    const batch = writeBatch(db);
    apps.filter((a) => a.jobId === id).forEach((a) => { new Set(["resume", ...docsOf(a).map((d) => d.key)]).forEach((k) => batch.delete(doc(db, "applications", a.id, "files", k))); batch.delete(doc(db, "applications", a.id)); });
    batch.delete(doc(db, "jobs", id));
    await batch.commit();
  }, "Couldn't delete the job.");
  if (ok) { const jb = jobs.find((j) => j.id === id); jobMaps.open.delete(id); jobMaps.own.delete(id); rebuildJobs(); toast("Job deleted."); if (profile?.role === "admin" && jb) logAction(`deleted job “${jb.title}” (${jb.company})`, id); }
}
async function setAppStatus(v) {
  const [id, st] = v.split(":");
  if (await attempt(() => updateDoc(doc(db, "applications", id), { status: st }), "Couldn't update the applicant.")) toast(`Applicant marked as ${st.toLowerCase()}.`);
}
async function withdraw(id) {
  if (!(await ask("Withdraw application?", "The employer will no longer see it. You can apply again later.", "Withdraw"))) return;
  const ok = await attempt(async () => {
    const batch = writeBatch(db);
    new Set(["resume", ...docsOf(apps.find((a) => a.id === id) || {}).map((d) => d.key)]).forEach((k) => batch.delete(doc(db, "applications", id, "files", k))); batch.delete(doc(db, "applications", id));
    await batch.commit();
  }, "Couldn't withdraw the application.");
  if (ok) toast("Application withdrawn.");
}
async function removeResume() {
  if (!(await ask("Remove saved resume?", "New applications will be sent without it.", "Remove"))) return;
  if (await attempt(() => deleteDoc(doc(db, "resumes", profile.id)))) { myResume = null; renderDash(); }
}


async function pickResume(input, where) {
  const file = input.files[0]; input.value = "";
  if (!file) return;
  const fail = (m) => (where === "apply" ? ($("#resErr").textContent = m) : toast(m));
  const msg = fileProblem(file); if (msg) return fail(msg);
  let data;
  try { data = await readFile(file); } catch { return fail("Couldn't read that file. Try another one or paste a link instead."); }
  if (where === "apply") {
    pendingResume = { name: file.name, data };
    $("#resName").textContent = file.name; $("#resClear").hidden = false; $("#resErr").textContent = "";
  } else if (me() && await attempt(() => setDoc(doc(db, "resumes", profile.id), { name: file.name, data }), "Couldn't save your resume.")) {
    myResume = { name: file.name, data }; renderDash(); toast("Resume saved to your profile.");
  }
}

/* ========== DIALOGS ========== */
let currentJob = null, pendingResume = null, editingId = null, applyHTML = "", authMode = "login", pending = null;

function showDetails(id) {
  const j = jobs.find((x) => x.id === id); if (!j) return;
  if (wide() && view === "site") {
    selected = id;
    $$("#jobList .card").forEach((c) => c.classList.toggle("active", c.dataset.v === id));
    return renderPanel(true);
  }
  $("#detailBody").innerHTML = detailHTML(j, true);
  $("#detailDlg").showModal();
}

function openApply(id) {
  const j = jobs.find((x) => x.id === id), u = me(); if (!j) return;
  $("#detailDlg").close();
  if (!isOpen(j)) return toast("This job is no longer accepting applications.");
  if (!u) { pending = () => openApply(id); toast("Log in or sign up as a job seeker to apply."); return openAuth("login"); }
  if (u.role !== "seeker") return toast("Only job seeker accounts can apply.");
  if (acctStatus(u) === "suspended") return toast("Your account is suspended. Please contact support.");
  if (hasApplied(id)) return toast("You already applied to this job.");
  currentJob = j; pendingDocs = {};
  if (myResume) pendingDocs.resume = [{ ...myResume, fromProfile: true }];
  const f = $("#applyForm"); f.innerHTML = applyHTML; clearErrors(f);
  f.elements.name.value = u.name; f.elements.email.value = u.email;
  renderDocFields();
  $("#aTitle").textContent = `Apply for ${j.title}`; $("#aSub").textContent = j.company;
  $("#applyDlg").showModal();
}

async function toggleSave(id) {
  const u = me();
  if (!u) { toast("Log in to save jobs."); return openAuth("login"); }
  if (u.role !== "seeker") return toast("Only job seeker accounts can save jobs.");
  const had = mySaved().includes(id), prev = mySaved(), next = had ? prev.filter((x) => x !== id) : [...prev, id];
  u.saved = next; applyFilters(); if (view === "dash") renderDash(); // instant feedback
  if (await attempt(() => updateDoc(doc(db, "users", u.id), { saved: next }), "Couldn't update saved jobs.")) toast(had ? "Removed from saved jobs." : "Job saved.");
  else { u.saved = prev; applyFilters(); if (view === "dash") renderDash(); }
}

function openPost(id) {
  const u = me();
  if (!u) { pending = openPost; toast("Create an employer account to post jobs."); return openAuth("signup", "employer"); }
  if (u.role !== "employer") return toast("Only employer accounts can post jobs.");
  const st = acctStatus(u);
  if (st !== "approved") return toast(st === "pending" ? "Your employer account is awaiting admin approval. You can post jobs once it is approved." : st === "rejected" ? "Your employer account wasn't approved. See Dashboard → Verification." : st === "review" ? "Your documents are under review. You can post jobs once you are approved." : st === "resubmit" ? "Please resubmit your documents. See Dashboard → Verification." : "Your account is suspended. Please contact support.");
  const f = $("#postForm"), x = f.elements; f.reset(); clearErrors(f); x.deadline.min = todayStr();
  const j = typeof id === "string" ? jobs.find((k) => k.id === id && k.owner === u.id) : null;
  editingId = j ? j.id : null;
  $("#pTitle").textContent = j ? "Edit Job" : "Post a Job"; $("#postBtn").textContent = j ? "Save Changes" : "Publish Job";
  if (j) [["title", j.title], ["cat", j.cat], ["type", j.type], ["loc", j.loc], ["min", j.min], ["max", j.max], ["desc", j.desc],
    ["resp", j.resp.join("\n")], ["qual", j.qual.join("\n")], ["ben", j.ben.join("\n")], ["exp", j.exp || "Any level"], ["deadline", j.deadline || ""], ["reqdocs", (j.reqDocs || []).join("\n")]].forEach(([k, v]) => (x[k].value = v));
  $("#postDlg").showModal();
}

/* ========== AUTH ========== */
function setMode(mode, role) {
  authMode = mode;
  $("#authTitle").textContent = $("#authBtn").textContent = mode === "login" ? "Log in" : "Create account";
  $$("[data-a=mode]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === mode));
  if (role) $(`#authForm input[name=role][value=${role}]`).checked = true;
  $$("[data-signup]").forEach((el) => (el.hidden = mode !== "signup"));
  $$("[data-login]").forEach((el) => (el.hidden = mode !== "login"));
  $$("[data-company]").forEach((el) => (el.hidden = !(mode === "signup" && $("#authForm input[name=role]:checked").value === "employer")));
  $("#authForm input[name=pw]").autocomplete = mode === "login" ? "current-password" : "new-password";
  $("#authErr").textContent = ""; $("#authOk").textContent = "";
}
function openAuth(mode, role) { if (awaitingVerify) return openVerify(); if (awaitingRole) return openRole(); const f = $("#authForm"); f.reset(); clearErrors(f); setMode(mode, role); $("#authDlg").showModal(); }

/* Sign-up recovery: the email already has a sign-in record (for example, an admin deleted the profile).
   If the typed password matches and there is no profile, sign in so sign-up can rebuild the profile. */
async function recoverAccount(email, pw) {
  let user;
  try { user = (await signInWithEmailAndPassword(auth, email, pw)).user; }
  catch (e) {
    if (["auth/invalid-credential", "auth/wrong-password"].includes(e.code)) throw Object.assign(new Error("wrong password"), { code: "app/exists-wrong-pw" });
    throw e;
  }
  let snap;
  try { snap = await getDoc(doc(db, "users", user.uid)); }
  catch (e) { await signOut(auth).catch(() => {}); throw e; }
  if (snap.exists()) { await signOut(auth).catch(() => {}); throw Object.assign(new Error("exists"), { code: "app/exists" }); } // a real account: they should log in
  return user;
}

async function submitAuth(e) {
  e.preventDefault();
  const f = e.target, v = (n) => f.elements[n].value.trim(), err = $("#authErr");
  if (!validate(f)) return;
  if (!READY) return (err.textContent = notReadyMsg());
  if (authMode === "signup" && f.elements.role.value === "employer") { const miss = verMissing($("#verSlot")); if (miss) return (err.textContent = miss); }
  const btn = $("#authBtn");
  btn.disabled = true; btn.textContent = "Please wait…"; err.textContent = "";
  const email = v("email").toLowerCase(), pw = f.elements.pw.value;
  let cred = null, recovered = null, docSaved = false;
  try {
    if (authMode === "login") {
      await signInWithEmailAndPassword(auth, email, pw);
      verifyReason = "login"; await onUser(auth.currentUser);
    } else {
      const role = f.elements.role.value; signingUp = true; // keeps the auth listener from signing a profile-less user out mid-recovery
      let user;
      try { cred = await createUserWithEmailAndPassword(auth, email, pw); user = cred.user; }
      catch (e1) {
        if (e1.code !== "auth/email-already-in-use") throw e1;
        user = recovered = await recoverAccount(email, pw); // email exists: reuse it only if the password matches and no profile exists
      }
      await setDoc(doc(db, "users", user.uid), { role, name: v("name"), company: role === "employer" ? v("company") : "", email, saved: [], createdAt: Date.now(), status: role === "employer" ? "pending" : "active" });
      if (role === "employer") { try { await saveVerification(user.uid, $("#verSlot"), { company: v("company"), name: v("name"), drive: v("drive") }, 0, false); } catch (e3) { console.error(e3); toast("Your account was created, but your verification details could not be saved. Open Dashboard → Verification to send them again."); } }
      docSaved = true; signingUp = false; verifyReason = "signup";
      let sendErr = ""; // the account exists now; a failed email must not undo it, the user can resend
      if (!user.emailVerified) { try { await sendVerification(user); } catch (e2) { console.error(e2); sendErr = VERIFY_ERRORS[e2.code] || "We couldn't send the verification email. Tap Resend Verification Email."; } }
      await onUser(user);
      if (sendErr) vMsg(sendErr, "err");
    }
    if (!awaitingVerify && !awaitingRole && !profile) throw Object.assign(new Error("no profile"), { code: "app/no-profile" });
    finishAuth();
    if (profile) toast(profile.role === "employer" && acctStatus() === "pending" ? "Account created. Our team will review your employer account shortly." : `Welcome, ${profile.name || ""}!`);
  } catch (ex) {
    signingUp = false; console.error(ex);
    if (cred && !docSaved) cred.user.delete().catch(() => {}); // brand-new sign-in record: undo it
    if (recovered && !docSaved) signOut(auth).catch(() => {}); // pre-existing sign-in record: never delete it, just sign out
    if (ex.code === "app/exists") setMode("login");
    const custom = {
      "app/no-profile": userError,
      "app/exists": "An account with this email already exists. Log in instead.",
      "app/exists-wrong-pw": "An account with this email already exists, but that password doesn't match. Log in instead, tap Forgot password, or use Continue with Google.",
    }[ex.code];
    err.textContent = custom || authMessage(ex);
    if (["auth/invalid-credential", "auth/wrong-password", "app/exists-wrong-pw"].includes(ex.code)) { const g = $("#gBtn"); g.classList.add("nudge"); setTimeout(() => g.classList.remove("nudge"), 4000); }
  }
  finally { btn.disabled = false; btn.textContent = authMode === "login" ? "Log in" : "Create account"; }
}

let resetSentAt = 0;
async function forgotPassword() {
  const f = $("#authForm"), email = f.elements.email.value.trim().toLowerCase(), err = $("#authErr"), ok = $("#authOk"), b = $("#fpBtn");
  err.textContent = ""; ok.textContent = "";
  if (!email) { err.textContent = "Type your email above first, then tap Forgot password."; return f.elements.email.focus(); }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = "Enter a valid email address."; return f.elements.email.focus(); }
  if (!READY) return (err.textContent = notReadyMsg());
  const wait = Math.ceil((resetSentAt + 30000 - Date.now()) / 1000);
  if (wait > 0) { ok.textContent = `A reset link was just sent. You can ask for another in ${wait} seconds.`; return; }
  b.disabled = true; b.textContent = "Sending…";
  try {
    await sendPasswordResetEmail(auth, email);
    resetSentAt = Date.now();
    // shown inside the dialog (a toast would be hidden behind it). We never reveal whether an account exists.
    ok.innerHTML = `If a password account exists for <b>${esc(email)}</b>, a reset link is on its way. Check your inbox and spam folder.<br>Signed up with Google? Tap <b>Continue with Google</b> instead, then add a password in the Account tab.`;
  } catch (ex) {
    console.error(ex);
    err.textContent = ex.code === "auth/too-many-requests" ? "Too many requests. Please wait a few minutes and try again." : authMessage(ex);
  } finally { b.disabled = false; b.textContent = "Forgot password?"; }
}

async function logout() {
  try { if (!READY) throw new Error("offline"); await signOut(auth); toast("You have been logged out."); } catch { toast("Couldn't log out. Try again."); }
}

/* ========== FORM VALIDATION ========== */
function clearErrors(f) { $$("input,textarea,select", f).forEach((i) => i.classList.remove("bad")); $$(".err", f).forEach((e) => (e.textContent = "")); }

function fieldError(i) {
  const v = i.value.trim();
  if (!v) return i.required ? "This field is required." : "";
  if (i.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter a valid email address.";
  if (i.type === "url" && !/^https?:\/\/[^\s.]+\.\S+$/i.test(v)) return "Enter a full link starting with http:// or https://";
  if (i.type === "tel" && v.replace(/\D/g, "").length < 7) return "Enter a valid phone number.";
  if (i.name === "pw" && authMode === "signup" && v.length < 6) return "Use at least 6 characters.";
  if (i.type === "number" && Number(v) < 0) return "Enter a positive amount.";
  return "";
}

function validate(f) {
  let ok = true;
  $$("input,textarea,select", f).forEach((i) => {
    if (i.type === "radio" || i.type === "file" || i.closest("[hidden]")) return;
    const msg = fieldError(i), err = i.parentElement.querySelector(".err");
    i.classList.toggle("bad", !!msg); i.setAttribute("aria-invalid", !!msg);
    if (err) err.textContent = msg;
    if (msg) ok = false;
  });
  if (!ok) $(".bad", f).focus();
  return ok;
}

async function submitApplication(e) {
  e.preventDefault();
  const f = e.target, u = me(), x = f.elements;
  if (!u || !currentJob) return $("#applyDlg").close();
  if (hasApplied(currentJob.id)) return toast("You already applied to this job.");
  const fieldsOk = validate(f), req = docList(currentJob), missing = req.filter(([k]) => !(pendingDocs[k] && pendingDocs[k].length));
  req.forEach(([k]) => { const el = $("#de_" + k); if (el) el.textContent = missing.some((m) => m[0] === k) ? "This document is required. Please upload at least one file." : ""; });
  if (missing.length) { toast(`Missing required document${missing.length > 1 ? "s" : ""}: ${missing.map((m) => m[1]).join(", ")}.`); if (fieldsOk) $("#de_" + missing[0][0]).scrollIntoView({ block: "center" }); return; }
  if (!fieldsOk) return;
  const btn = $("button[type=submit]", f); btn.disabled = true; btn.textContent = "Submitting…";
  const id = `${currentJob.id}_${u.id}`;
  const files = req.flatMap(([k, l]) => pendingDocs[k].map((d, i) => ({ fid: i ? `${k}_${i}` : k, label: pendingDocs[k].length > 1 ? `${l} (${i + 1})` : l, name: d.name, data: d.data })));
  const docs = files.map((d) => ({ key: d.fid, label: d.label, name: d.name }));
  const ok = await attempt(async () => {
    const batch = writeBatch(db);
    batch.set(doc(db, "applications", id), { jobId: currentJob.id, jobOwner: currentJob.owner, userId: u.id, title: currentJob.title, company: currentJob.company,
      name: x.name.value.trim(), email: x.email.value.trim(), phone: x.phone.value.trim(), note: x.note.value.trim(),
      hasResume: true, resumeName: pendingDocs.resume[0].name, docs, status: "Submitted", at: Date.now() });
    files.forEach((d) => batch.set(doc(db, "applications", id, "files", d.fid), { name: d.name, data: d.data }));
    await batch.commit();
  }, "Couldn't submit your application. Check your connection and try again.");
  if (!ok) { btn.disabled = false; btn.textContent = "Submit Application"; return; }
  const nr = pendingDocs.resume.find((d) => !d.fromProfile); if (nr) setDoc(doc(db, "resumes", u.id), { name: nr.name, data: nr.data }).then(() => (myResume = { name: nr.name, data: nr.data })).catch(() => {});
  f.innerHTML = `<div class="ok"><i class="fa-solid fa-circle-check"></i><h3>Application submitted</h3>
    <p class="muted">Thanks, ${esc(u.name)}. Your application and ${plural(docs.length, "file")} for ${esc(currentJob.title)} at ${esc(currentJob.company)} have been sent.</p></div>
    <button type="button" class="btn" data-a="close">Close</button>`;
}

async function submitPost(e) {
  e.preventDefault();
  const f = e.target, x = f.elements, u = me();
  if (!u || u.role !== "employer") return $("#postDlg").close();
  if (!validate(f)) return;
  if (!allCats().includes(x.cat.value)) { x.cat.classList.add("bad"); x.cat.parentElement.querySelector(".err").textContent = "Select a category from the list."; return x.cat.focus(); }
  if (+x.min.value > +x.max.value) { x.max.classList.add("bad"); x.max.parentElement.querySelector(".err").textContent = "Maximum must be higher than minimum."; return x.max.focus(); }
  if (x.deadline.value && x.deadline.value < todayStr()) { x.deadline.classList.add("bad"); x.deadline.parentElement.querySelector(".err").textContent = "Choose today or a later date."; return x.deadline.focus(); }
  if (lines(x.reqdocs.value).length > 5) { x.reqdocs.classList.add("bad"); x.reqdocs.parentElement.querySelector(".err").textContent = "You can ask for up to 5 other documents. Remove some lines."; return x.reqdocs.focus(); }
  const canon = (v, arr) => { v = v.trim().replace(/\s+/g, " "); return arr.find((c) => c.toLowerCase() === v.toLowerCase()) || v; };
  const data = { title: x.title.value.trim(), cat: x.cat.value, type: x.type.value, loc: canon(x.loc.value, allLocs()),
    min: +x.min.value, max: +x.max.value, desc: x.desc.value.trim(), resp: lines(x.resp.value), qual: lines(x.qual.value), ben: lines(x.ben.value), exp: x.exp.value, deadline: x.deadline.value, reqDocs: lines(x.reqdocs.value) };
  const old = editingId && jobs.find((j) => j.id === editingId && j.owner === u.id);
  const btn = $("#postBtn"), label = btn.textContent; btn.disabled = true; btn.textContent = "Saving…";
  const ok = await attempt(() => old ? updateDoc(doc(db, "jobs", old.id), data)
    : addDoc(collection(db, "jobs"), { ...data, owner: u.id, company: u.company, logo: u.logo || "", status: "open", at: Date.now() }), "Couldn't save the job.");
  btn.disabled = false; btn.textContent = label;
  if (!ok) return;
  $("#postDlg").close(); editingId = null;
  toast(old ? "Job updated." : "Job published. Post another any time, or check applicants in your dashboard.");
}

/* ========== THEME, SHARE ========== */
function applyTheme(t, store = true) {
  document.documentElement.dataset.theme = t;
  if (store) { try { localStorage.setItem("jc_theme", t); } catch { /* private mode */ } }
  const b = $("#themeBtn");
  b.innerHTML = `<i class="fa-solid fa-${t === "dark" ? "sun" : "moon"}"></i>`;
  b.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
  $("meta[name=theme-color]").content = t === "dark" ? "#0B1220" : "#142B4A";
}
const toggleTheme = () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");

async function shareJob(id) {
  const j = jobs.find((x) => x.id === id); if (!j) return;
  const text = `${j.title} at ${j.company} · ${j.loc} · ${salary(j)}`;
  try {
    if (navigator.share) await navigator.share({ title: j.title, text, url: location.href.split("#")[0] });
    else { await navigator.clipboard.writeText(text); toast("Job details copied to clipboard."); }
  } catch (err) { if (err.name !== "AbortError") toast("Couldn't share this job."); }
}

/* ========== REQUIRED DOCUMENTS ========== */
let pendingDocs = {};
function dataBlob(r) { const [meta, b64] = r.data.split(","), bin = atob(b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return new Blob([arr], { type: (meta.match(/:(.*?);/) || [])[1] || "application/octet-stream" }); }
const docsOf = (a) => (a.docs && a.docs.length ? a.docs : a.hasResume ? [{ key: "resume", label: "Resume", name: a.resumeName || "Resume" }] : []);
const docList = (j) => [["resume", "Resume"], ["letter", "Application Letter"], ...(j.reqDocs || []).map((l, i) => ["x" + i, l])];

const MAXF = 5;
function renderDocFields() {
  $("#docFields").innerHTML = docList(currentJob).map(([k, l]) => { const fs = pendingDocs[k] || [];
    return `<div class="upl"><span class="lbl">${esc(l)} <em class="req">REQUIRED</em></span>
      ${fs.map((d, i) => `<div class="upl-row"><span class="fname"><i class="fa-solid fa-file-circle-check"></i> ${esc(d.name)}${d.fromProfile ? " (saved resume)" : ""}</span><button type="button" class="btn ghost sm" data-a="pickdoc" data-v="${k}:${i}">Replace</button><button type="button" class="link sm" data-a="rmdoc" data-v="${k}:${i}">Remove</button></div>`).join("")}
      ${fs.length ? "" : `<span class="muted">No file chosen</span>`}
      ${fs.length < MAXF ? `<div class="upl-row"><button type="button" class="btn ghost sm" data-a="pickdoc" data-v="${k}"><i class="fa-solid fa-upload"></i> ${fs.length ? "Add another file" : "Upload file"}</button></div>` : ""}
      <input type="file" id="doc_${k}" data-doc="${k}" class="sr" accept="${ACCEPT}" tabindex="-1"><small class="err" id="de_${k}"></small></div>`; }).join("")
    + `<small class="muted">PDF, Word, JPG or PNG, up to ${MAX_KB} KB each. You can upload up to ${MAXF} files for each document.</small>`;
}
async function pickDoc(input) {
  const k = input.dataset.doc, idx = input.dataset.idx || "", files = [...input.files]; input.value = "";
  if (!files.length) return;
  const cur = pendingDocs[k] || [], room = idx === "" ? MAXF - cur.length : 1, add = [];
  let err = files.length > room ? `You can upload up to ${MAXF} files for this document.` : "";
  for (const file of files.slice(0, room)) {
    const msg = fileProblem(file); if (msg) { err = msg; continue; }
    try { add.push({ name: file.name, data: await readFile(file) }); } catch { err = "Couldn't read that file. Try another one."; }
  }
  if (add.length) { if (idx === "") pendingDocs[k] = cur.concat(add); else { cur[+idx] = add[0]; pendingDocs[k] = cur; } }
  renderDocFields();
  if (err) $("#de_" + k).textContent = err;
}
async function openDoc(v, download) {
  const [id, key = "resume"] = v.split(":"), w = download ? null : window.open("", "_blank");
  const ok = await attempt(async () => {
    const s = await getDoc(doc(db, "applications", id, "files", key));
    if (!s.exists()) throw new Error("missing");
    const r = s.data(), blob = dataBlob(r);
    if (download || !w) saveBlob(blob, r.name); else w.location.href = URL.createObjectURL(blob);
  }, "Couldn't open this document.");
  if (!ok && w) w.close();
}

/* ========== MESSAGES ========== */
const unreadCount = (u) => threads.filter((t) => (u.role === "employer" ? t.unreadEmployer : t.unreadSeeker)).length;
const fmtDT = (t) => new Date(t).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
function updateMsgBadge() {
  const u = me(), b = $('#dashNav [data-v="messages"]'); if (!u || !b) return;
  let p = $(".pill", b), n = unreadCount(u);
  if (!n) return p && p.remove();
  if (!p) { p = document.createElement("span"); p.className = "pill"; b.append(" ", p); }
  p.textContent = n;
}
function messagesTab() {
  return `<h3>Messages</h3><small class="muted hint-hold">Press and hold a conversation to delete it.</small><div class="msgwrap ${activeThread ? "open" : ""}"><div class="tlist" id="threadList"></div>
    <div class="conv"><div id="convHead"></div><div class="msglog" id="msgLog" aria-live="polite"></div>
    <form id="msgForm" class="msgform" novalidate hidden><textarea name="text" rows="2" maxlength="1000" placeholder="Write a message…" aria-label="Message"></textarea><button class="btn" type="submit">Send</button></form></div></div>`;
}
DASH.employer.messages = DASH.seeker.messages = messagesTab;

function curThread() {
  const u = me(); if (!u || !activeThread) return null;
  const t = threads.find((x) => x.id === activeThread); if (t) return t;
  const a = u.role === "employer" && apps.find((x) => x.id === activeThread && x.jobOwner === u.id);
  return a ? { id: a.id, jobId: a.jobId, title: a.title, employerId: u.id, seekerId: a.userId, employerName: u.company, seekerName: a.name, fresh: true } : null;
}
function renderMsgs() {
  const u = me(), box = $("#threadList"); if (!u || !box) return;
  const t = curThread(), emp = u.role === "employer", unread = (x) => (emp ? x.unreadEmployer : x.unreadSeeker), other = (x) => (emp ? x.seekerName : x.employerName);
  const rows = threads.slice().sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)); if (t && t.fresh) rows.unshift(t);
  box.innerHTML = rows.length ? rows.map((x) => `<button type="button" class="thread ${x.id === activeThread ? "on" : ""}" data-a="thread" data-v="${x.id}"><b>${esc(other(x))}</b><small>${esc(x.title)}</small><small class="snip">${esc(x.lastText || "New conversation")}</small>${unread(x) ? `<span class="dot" role="img" aria-label="Unread"></span>` : ""}</button>`).join("")
    : `<div class="empty">${emptyState("fa-comments", "No messages yet", emp ? "Open Application Management and tap Message on an applicant to start a conversation." : "When an employer messages you about an application, it appears here.")}</div>`;
  $(".msgwrap").classList.toggle("open", !!t);
  $("#convHead").innerHTML = t ? `<button type="button" class="link msgback" data-a="msgback"><i class="fa-solid fa-arrow-left"></i> All conversations</button><h3>${esc(other(t))}</h3><small class="muted">${esc(t.title)}</small>` : `<p class="muted">Select a conversation.</p>`;
  $("#msgForm").hidden = !t;
  const log = $("#msgLog"), atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  log.innerHTML = !t ? "" : msgs.length ? msgs.map(msgHTML(u)).join("") : `<p class="muted">No messages yet.</p>`;
  if (atEnd) log.scrollTop = log.scrollHeight;
  if (t && !t.fresh && unread(t) && !marking.has(t.id)) {
    marking.add(t.id);
    updateDoc(doc(db, "threads", t.id), emp ? { unreadEmployer: false } : { unreadSeeker: false }).catch(() => {}).finally(() => marking.delete(t.id));
  }
}
function listenMsgs(id) {
  if (msgUnsub) msgUnsub();
  msgUnsub = onSnapshot(query(collection(db, "threads", id, "messages"), orderBy("at")),
    (s) => { if (activeThread !== id) return; rawMsgs = s.docs.map((d) => ({ id: d.id, ...d.data() })); syncMsgs(); renderMsgs(); },
    () => { msgs = []; renderMsgs(); }); // a brand-new conversation has nothing to read yet
}
function openThread(id) {
  if (!READY) return toast(notReadyMsg());
  menuMsg = null; activeThread = id; msgs = []; rawMsgs = []; listenMsgs(id);
  if (tab !== "messages") { tab = "messages"; renderDash(); } else renderMsgs();
}
async function sendMessage(e) {
  e.preventDefault();
  const f = e.target, u = me(), t = curThread(), text = f.elements.text.value.trim();
  if (!u || !t) return;
  if (!text) return toast("Type a message first.");
  const btn = $("button[type=submit]", f), emp = u.role === "employer", now = Date.now(); btn.disabled = true;
  const ok = await attempt(async () => {
    const batch = writeBatch(db);
    batch.set(doc(db, "threads", t.id), { jobId: t.jobId, title: t.title, employerId: t.employerId, seekerId: t.seekerId, employerName: t.employerName, seekerName: t.seekerName,
      lastText: text.slice(0, 120), lastAt: now, lastSender: u.id, unreadEmployer: !emp, unreadSeeker: emp }, { merge: true });
    batch.set(doc(collection(db, "threads", t.id, "messages")), { senderId: u.id, senderName: emp ? u.company : u.name, text, at: now });
    await batch.commit();
  }, "Couldn't send your message. Try again.");
  btn.disabled = false;
  if (!ok) return;
  f.reset(); if (t.fresh) listenMsgs(t.id);
}

/* ========== LOCATION SUGGESTIONS (employer post form) ========== */
function initLocSuggest() {
  const inp = $("#postForm [name=loc]"), box = $("#locSugg"); if (!inp || !box) return;
  let items = [], act = -1, idle = 0;
  const hide = () => { clearTimeout(idle); box.hidden = true; box.innerHTML = ""; act = -1; inp.setAttribute("aria-expanded", "false"); };
  const place = () => { const r = inp.getBoundingClientRect(), vh = window.visualViewport ? visualViewport.height : innerHeight; box.classList.toggle("up", vh - r.bottom < 190 && r.top > 190); };
  const draw = () => { box.innerHTML = items.map((l, i) => `<button type="button" role="option" class="${i === act ? "on" : ""}" data-i="${i}">${esc(l)}</button>`).join(""); };
  const show = () => {
    const q = inp.value.trim().toLowerCase(); act = -1;
    items = !q ? [] : allLocs().filter((l) => l.toLowerCase().includes(q) && l.toLowerCase() !== q)
      .sort((a, b) => (a.toLowerCase().startsWith(q) ? 0 : 1) - (b.toLowerCase().startsWith(q) ? 0 : 1)).slice(0, 6);
    if (!items.length) return hide();
    draw(); box.hidden = false; place(); inp.setAttribute("aria-expanded", "true");
    clearTimeout(idle); idle = setTimeout(hide, 4000); // closes by itself once typing stops
  };
  const pick = (i) => { inp.value = items[i]; inp.classList.remove("bad"); hide(); };
  inp.addEventListener("input", show);
  inp.addEventListener("blur", () => setTimeout(hide, 150));
  inp.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); act = (act + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; draw(); }
    else if (e.key === "Enter" && act >= 0) { e.preventDefault(); pick(act); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); hide(); }
  });
  box.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus so the keyboard stays open
  box.addEventListener("click", (e) => { const b = e.target.closest("button[data-i]"); if (b) pick(+b.dataset.i); });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".locwrap")) hide(); });
  $("#postDlg").addEventListener("close", hide);
  if (window.visualViewport) visualViewport.addEventListener("resize", () => { if (!box.hidden) place(); });
}

/* ========== LOCATION SEARCH IN THE FILTER BAR ========== */
function initFilterLocSearch() {
  const inp = $("#fLocQ"), box = $("#fLocSugg"); if (!inp || !box) return;
  const nz = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, " ").trim();
  let items = [], act = -1, idle = 0;
  const hide = () => { clearTimeout(idle); box.hidden = true; box.innerHTML = ""; act = -1; };
  const pool = () => { const seen = new Set(); return [...LOCATIONS, ...openJobs().map((j) => String(j.loc || "").trim().replace(/\s+/g, " "))].filter((l) => { const k = nz(l); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
  const count = (l) => openJobs().filter((j) => nz(j.loc).includes(nz(l))).length;
  const draw = () => { box.innerHTML = items.map((l, i) => `<button type="button" role="option" class="${i === act ? "on" : ""}" data-i="${i}"><span>${esc(l)}</span><small>${count(l)} job${count(l) === 1 ? "" : "s"}</small></button>`).join(""); };
  const apply = (v) => { $("#loc").value = v; refilter(); };
  const show = () => {
    const q = nz(inp.value); act = -1;
    items = !q ? [] : pool().filter((l) => nz(l).includes(q)).sort((a, b) => (nz(a).startsWith(q) ? 0 : 1) - (nz(b).startsWith(q) ? 0 : 1)).slice(0, 8);
    if (!items.length) return hide();
    draw(); box.hidden = false; clearTimeout(idle); idle = setTimeout(hide, 6000);
  };
  const pick = (i) => { inp.value = items[i]; hide(); apply(items[i]); };
  inp.addEventListener("input", () => { apply(inp.value); show(); });
  inp.addEventListener("blur", () => setTimeout(hide, 150));
  inp.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); act = (act + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; draw(); }
    else if (e.key === "Enter") { e.preventDefault(); act >= 0 ? pick(act) : hide(); }
    else if (e.key === "Escape") hide();
  });
  box.addEventListener("mousedown", (e) => e.preventDefault());
  box.addEventListener("click", (e) => { const b = e.target.closest("button[data-i]"); if (b) pick(+b.dataset.i); });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".lfbox")) hide(); });
}

/* ========== COMPANY LOGO ========== */
let pendingLogo = null;
const LOGO_ENABLED = !!(LOGO_CONFIG.cloudName && LOGO_CONFIG.uploadPreset), MAX_LOGO_KB = 1024;
async function uploadLogo(file) {
  const fd = new FormData(); fd.append("file", file); fd.append("upload_preset", LOGO_CONFIG.uploadPreset);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${LOGO_CONFIG.cloudName}/image/upload`, { method: "POST", body: fd });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.secure_url) throw new Error((d.error && d.error.message) || "The image service rejected the upload.");
  return d.secure_url;
}
function logoBox(u) {
  const prev = pendingLogo ? `<img class="logo-ph logo-img" src="${pendingLogo.preview}" alt="Logo preview">` : badge(u.company || "Company", u.logo);
  return `<div class="box"><h3>Company logo</h3><div class="logo-edit">${prev}<div>
    <p class="muted">Optional. PNG or JPG, up to ${MAX_LOGO_KB / 1024} MB. It is shown on your jobs and company profile; without one, a default badge is used.</p>
    ${LOGO_ENABLED ? "" : `<p class="muted"><b>Logo uploads are not switched on yet.</b> The site owner must finish the image storage setup first.</p>`}
    <input type="file" id="logoFile" class="sr" accept="image/png,image/jpeg" tabindex="-1">
    <div class="acts"><button type="button" class="btn ghost sm" data-a="pickfile" ${LOGO_ENABLED ? "" : "disabled"}>${u.logo || pendingLogo ? "Replace logo" : "Upload logo"}</button>
      ${pendingLogo ? `<button type="button" class="btn sm" data-a="logosave">Save logo</button><button type="button" class="btn ghost sm" data-a="logocancel">Cancel</button>` : ""}
      ${u.logo && !pendingLogo ? `<button type="button" class="btn ghost sm" data-a="logoremove">Remove logo</button>` : ""}</div>
    <small class="err" id="logoErr" role="alert"></small></div></div></div>`;
}
async function pickLogo(input) {
  const file = input.files[0]; input.value = ""; if (!file) return;
  const bad = (m) => { const e = $("#logoErr"); if (e) e.textContent = m; };
  if (!/^image\/(png|jpe?g)$/.test(file.type) || !/\.(png|jpe?g)$/i.test(file.name)) return bad("Use a PNG or JPG image.");
  if (file.size > MAX_LOGO_KB * 1024) return bad(`The image must be under ${MAX_LOGO_KB / 1024} MB.`);
  const url = URL.createObjectURL(file);
  try { await new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = no; i.src = url; }); } catch { URL.revokeObjectURL(url); return bad("That file isn't a readable image."); }
  if (pendingLogo) URL.revokeObjectURL(pendingLogo.preview);
  pendingLogo = { file, preview: url }; renderDash();
}
async function setLogo(url) {
  const u = me();
  if (!(await attempt(() => updateDoc(doc(db, "users", u.id), { logo: url }), "Couldn't save your logo."))) throw new Error("save failed");
  u.logo = url; // jobs carry a copy so listings can show it without extra reads
  const mine = jobs.filter((j) => j.owner === u.id && j.status !== "blocked");
  if (mine.length) await attempt(async () => { const b = writeBatch(db); mine.forEach((j) => b.update(doc(db, "jobs", j.id), { logo: url })); await b.commit(); }, "Logo saved, but some of your jobs couldn't be updated.");
}
async function saveLogo() {
  if (!pendingLogo || !LOGO_ENABLED) return;
  const btn = $("[data-a=logosave]"); btn.disabled = true; btn.textContent = "Uploading…";
  try {
    const url = await uploadLogo(pendingLogo.file); await setLogo(url);
    URL.revokeObjectURL(pendingLogo.preview); pendingLogo = null; renderDash(); toast("Logo saved.");
  } catch (e) {
    console.error(e); btn.disabled = false; btn.textContent = "Save logo";
    const er = $("#logoErr"); if (er) er.textContent = "The upload failed, so your logo was not changed. " + (e.message === "save failed" ? "" : e.message);
  }
}
async function removeLogo() {
  if (!(await ask("Remove your logo?", "Your jobs will show the default badge instead.", "Remove"))) return;
  try { await setLogo(""); renderDash(); toast("Logo removed."); } catch (e) { console.error(e); }
}

/* ========== ACTIVITY LOG DELETION (admin only; also enforced in firestore.rules) ========== */
async function deleteLog(id) {
  if (!profile || profile.role !== "admin") return;
  if (!(await ask("Delete activity log?", "Are you sure you want to delete this activity log?", "Delete"))) return;
  if (await attempt(() => deleteDoc(doc(db, "auditLogs", id)), "Couldn't delete the activity log. Please try again.")) {
    adminData.logs = adminData.logs.filter((l) => l.id !== id); renderAll(); toast("Activity log deleted.");
  }
}
async function clearLogs() {
  if (!profile || profile.role !== "admin") return;
  if (!(await ask("Clear all activity logs?", "Are you sure you want to permanently delete all activity logs? This action cannot be undone.", "Delete all"))) return;
  const ok = await attempt(async () => { // only the auditLogs collection is touched, in batches of 400
    for (;;) {
      const s = await getDocs(query(collection(db, "auditLogs"), limit(400)));
      if (s.empty) break;
      const b = writeBatch(db); s.docs.forEach((d) => b.delete(d.ref)); await b.commit();
    }
  }, "Couldn't clear the activity logs. Some may remain, please try again.");
  if (ok) { adminData.logs = []; renderAll(); toast("All activity logs deleted."); }
}

/* ========== EMPLOYER VERIFICATION ========== */
const VERIFY_ENABLED = VERIFY_STORAGE === "firestore";
const BIZ_TYPES = ["Sole Proprietorship", "Partnership", "Corporation", "Cooperative", "Other / Not Applicable"];
const REG_DOC = { "Sole Proprietorship": "DTI Business Name Certificate", Partnership: "SEC Certificate of Registration", Corporation: "SEC Certificate of Registration", Cooperative: "CDA Registration Certificate" };
const ST_LABEL = { pending: "Pending", review: "Under review", approved: "Approved", rejected: "Rejected", resubmit: "Resubmission required", suspended: "Suspended", active: "Active" };
const RETENTION = "Documents are kept while your employer account is active and are deleted within 90 days after your account is closed or your application is rejected.";
let verFiles = {}, myVer, myVerFor = "", loadingVer = false;
const vBlob = (r) => { const [meta, b64] = r.data.split(","), bin = atob(b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return new Blob([arr], { type: (meta.match(/:(.*?);/) || [])[1] || "application/octet-stream" }); };

function verFields(v) {
  v = v || {};
  const o = (val, cur, label) => `<option value="${esc(val)}" ${cur === val ? "selected" : ""}>${esc(label || val)}</option>`;
  return `<div class="vform-in">
    <label>Business email address *<input name="bemail" type="email" required value="${esc(v.businessEmail)}" autocomplete="email"><small class="err"></small></label>
    <label>Business contact number *<input name="vphone" type="tel" required value="${esc(v.phone)}" placeholder="0917 123 4567"><small class="err"></small></label>
    <label>Complete business address *<textarea name="addr" rows="2" required>${esc(v.address)}</textarea><small class="err"></small></label>
    <label>Business type *<select name="btype" required><option value="">Select</option>${BIZ_TYPES.map((t) => o(t, v.bizType)).join("")}</select><small class="err"></small></label>
    <label>Business description *<textarea name="bdesc" rows="3" required>${esc(v.description)}</textarea><small class="err"></small></label>
    <label>I am the *<select name="rep" required>${o("owner", v.rep || "owner", "Business owner or authorized representative")}${o("other", v.rep, "Registering on behalf of the owner")}</select><small class="err"></small></label>
    <label>Does your business have a Mayor's / Business Permit? *<select name="permit">${o("no", v.permit || "no", "No / not applicable")}${o("yes", v.permit, "Yes, I will upload it")}</select></label>
    <div class="vdocs"></div>
    <div class="vprivacy"><b><i class="fa-solid fa-lock"></i> Privacy notice</b><p>We collect these details only to confirm that your business is legitimate and that you are its owner or an authorized representative. Only you and JobConnect administrators can see them. Job seekers and the public never can. ${esc(RETENTION)}</p></div></div>`;
}
function verSlots(r) {
  const v = (n) => (r.querySelector(`[name=${n}]`) || {}).value || "", s = [];
  if (REG_DOC[v("btype")]) s.push(["reg", REG_DOC[v("btype")], "REQUIRED"]);
  if (v("permit") === "yes") s.push(["permit", "Mayor's / Business Permit", "REQUIRED (you said you have one)"]);
  s.push(["gid", "Government-issued ID of the owner or authorized representative", "REQUIRED"]);
  if (v("rep") === "other") s.push(["auth", "Authorization Letter or Board Resolution", "REQUIRED (you are registering for the owner)"]);
  return s;
}
function renderVerDocs() {
  $$(".vform").forEach((r) => {
    const box = $(".vdocs", r); if (!box) return;
    if (!VERIFY_ENABLED) { box.innerHTML = `<p class="muted"><b>Document uploads are not switched on yet.</b> Your business details will be saved, and an administrator will tell you how to send your documents.</p>`; return; }
    box.innerHTML = (r.querySelector("[name=btype]").value ? "" : `<p class="muted">Choose a business type to see which documents you need.</p>`)
      + verSlots(r).map(([k, l, t]) => { const d = verFiles[k];
        return `<div class="upl"><span class="lbl">${esc(l)} <em class="req">${esc(t)}</em></span><div class="upl-row"><button type="button" class="btn ghost sm" data-a="vpick" data-v="${k}"><i class="fa-solid fa-upload"></i> ${d ? "Replace file" : "Upload file"}</button><span class="${d ? "fname" : "muted"}">${d ? esc(d.name) : "No file chosen"}</span></div>
        <input type="file" data-vdoc="${k}" class="sr" accept="application/pdf,.pdf,image/jpeg,image/png,.jpg,.jpeg,.png" tabindex="-1"><small class="err" data-ve="${k}"></small></div>`; }).join("")
      + `<small class="muted">PDF, JPG or PNG, up to ${MAX_KB} KB each.</small>`;
  });
}
async function pickVerDoc(input) {
  const k = input.dataset.vdoc, file = input.files[0], r = input.closest(".vform"); input.value = ""; if (!file) return;
  let err = /\.(pdf|jpe?g|png)$/i.test(file.name) && /^(application\/pdf|image\/(jpeg|png))$/.test(file.type) ? (file.size > MAX_KB * 1024 ? `The file must be under ${MAX_KB} KB.` : "") : "Use a PDF, JPG or PNG file.";
  if (!err) { try { verFiles[k] = { name: file.name, data: await readFile(file) }; } catch { err = "Couldn't read that file. Try another one."; } }
  renderVerDocs(); const e = $(`[data-ve="${k}"]`, r); if (e) e.textContent = err;
}
function verMissing(r) {
  if (!VERIFY_ENABLED) return "";
  const need = verSlots(r).filter(([k]) => !verFiles[k]);
  need.forEach(([k]) => { const e = $(`[data-ve="${k}"]`, r); if (e) e.textContent = "This document is required."; });
  return need.length ? `Missing required document${need.length > 1 ? "s" : ""}: ${need.map((n) => n[1]).join("; ")}.` : "";
}
async function saveVerification(uid, r, who, prevRound, flip) {
  const g = (n) => r.querySelector(`[name=${n}]`).value.trim(), slots = VERIFY_ENABLED ? verSlots(r) : [];
  const batch = writeBatch(db);
  batch.set(doc(db, "verifications", uid), { uid, businessName: who.company, ownerName: who.name, businessEmail: g("bemail").toLowerCase(), phone: g("vphone"), address: g("addr"),
    bizType: g("btype"), description: g("bdesc"), rep: g("rep"), permit: g("permit"), docs: slots.map(([k, l]) => ({ key: k, label: l, name: verFiles[k].name })),
    storage: VERIFY_ENABLED ? "firestore" : "off", submittedAt: Date.now(), round: (prevRound || 0) + 1 });
  slots.forEach(([k]) => batch.set(doc(db, "verifications", uid, "files", k), { name: verFiles[k].name, data: verFiles[k].data }));
  if (flip) { // removes files that no longer apply and sends the submission back for review
    ["reg", "permit", "gid", "auth"].filter((k) => !slots.some((s) => s[0] === k)).forEach((k) => batch.delete(doc(db, "verifications", uid, "files", k)));
    batch.update(doc(db, "users", uid), { status: "pending" });
  }
  await batch.commit();
}
async function loadMyVer() {
  if (!READY || loadingVer || !profile) return; loadingVer = true;
  try { const s = await getDoc(doc(db, "verifications", profile.id)); myVer = s.exists() ? s.data() : null; } catch (e) { console.error(e); myVer = null; }
  loadingVer = false; if (view === "dash" && tab === "verification") renderDash();
}
DASH.employer.verification = (u) => {
  if (myVerFor !== u.id) { myVerFor = u.id; myVer = undefined; }
  if (myVer === undefined) { loadMyVer(); return `<h3>Verification</h3><p class="muted">Loading…</p>`; }
  const st = acctStatus(u), editable = !myVer || myVer.minimal || st === "rejected" || st === "resubmit", v = myVer || {};
  const row = (l, t) => `<div class="vrow"><span class="muted">${l}</span><b>${esc(t || "–")}</b></div>`;
  return `<h3>Verification</h3>${acctBanner(u)}
    <div class="box"><div class="between"><b>Verification status</b><span class="pill ${ST[st]}">${ST_LABEL[st] || st}</span></div>
    ${myVer ? row("Business", u.company) + row("Business type", v.bizType) + row("Business email", v.businessEmail) + row("Contact number", v.phone) + row("Address", v.address) + row("Submitted", when(v.submittedAt))
      + row("Documents", (v.docs || []).length ? v.docs.map((d) => `${d.label}: ${d.name}`).join(" · ") : "None uploaded") : `<p class="muted">You haven't sent your business details yet.</p>`}</div>
    ${editable ? `<form id="verForm" class="box vform" novalidate><h3>${myVer ? "Correct and resubmit" : "Submit your business details"}</h3><p class="muted">Employer: ${esc(u.name)} · Business: ${esc(u.company)}</p>${verFields(v, true)}<p class="err" id="verErr" role="alert"></p><button class="btn" type="submit">Submit for review</button></form>` : ""}`;
};
async function submitVerForm(e) {
  e.preventDefault();
  const f = e.target, u = me(), err = $("#verErr"); err.textContent = "";
  if (!u || u.role !== "employer" || !validate(f)) return;
  const miss = verMissing(f); if (miss) return (err.textContent = miss);
  const flip = ["rejected", "resubmit"].includes(acctStatus(u)), btn = $("button[type=submit]", f); btn.disabled = true; btn.textContent = "Submitting…";
  const ok = await attempt(() => saveVerification(u.id, f, u, myVer && myVer.round, flip), "Couldn't submit. Check your connection and try again.");
  if (!ok) { btn.disabled = false; btn.textContent = "Submit for review"; return; }
  verFiles = {}; myVer = undefined; toast("Submitted. An administrator will review your details."); renderDash();
}
function verifyNotice(was) {
  if (!profile || profile.role !== "employer" || was === profile.status) return;
  const m = { approved: "Your employer account is approved. You can now post jobs.", review: "An administrator is now reviewing your documents.", rejected: "Your verification wasn't approved. See Dashboard → Verification.", resubmit: "Please correct and resubmit your documents. See Dashboard → Verification." }[profile.status];
  if (m) toast(m);
}

/* ---------- administrator review ---------- */
async function openVerReview(uid) {
  const u = adminData.users.find((x) => x.id === uid), dlg = $("#verRevDlg"), body = $("#verRevBody"); if (!u || profile?.role !== "admin") return;
  body.innerHTML = `<button class="x" data-a="close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button><h3 id="vrTitle">${esc(u.company || "Employer")}</h3><p class="muted">Loading…</p>`;
  if (!dlg.open) dlg.showModal();
  let v = null;
  try { const s = await getDoc(doc(db, "verifications", uid)); v = s.exists() ? s.data() : null; }
  catch (e) { console.error(e); body.innerHTML += `<p class="err">Couldn't load the submission.</p>`; return; }
  const st = acctStatus(u), row = (l, t) => `<div class="vrow"><span class="muted">${l}</span><b>${esc(t || "–")}</b></div>`, d = v || {};
  const btn = (s, label, cls = "ghost") => `<button type="button" class="btn ${cls} sm" data-a="vrset" data-v="${uid}:${s}">${label}</button>`;
  body.innerHTML = `<button class="x" data-a="close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
    <h3 id="vrTitle">${esc(u.company || "Employer")}</h3><div><span class="pill ${ST[st]}">${ST_LABEL[st] || st}</span></div>
    ${v ? row("Employer's full name", d.ownerName || u.name) + row("Account email", u.email) + row("Business name", d.businessName) + row("Business type", d.bizType) + row("Business email", d.businessEmail) + row("Contact number", d.phone)
      + row("Address", d.address) + row("Description", d.description) + row("Registering as", d.rep === "other" ? "On behalf of the owner (needs authorization)" : "Owner / authorized representative") + row("Mayor's permit", d.permit === "yes" ? "Yes" : "No / not applicable")
      + row("Submitted", `${when(d.submittedAt)} (submission ${d.round || 1})`) + row("Last note sent", u.note)
      + `<h4>Documents</h4>` + ((d.docs || []).length ? d.docs.map((x) => `<div class="docrow"><i class="fa-regular fa-file"></i><span><b>${esc(x.label)}:</b> ${esc(x.name)}</span><span class="acts"><button type="button" class="btn ghost sm" data-a="vdview" data-v="${uid}:${x.key}">View</button><button type="button" class="btn ghost sm" data-a="vddl" data-v="${uid}:${x.key}">Download</button></span></div>`).join("")
        : `<p class="muted">No documents were uploaded${d.storage === "off" ? " (document uploads were switched off)" : ""}.</p>`)
      : `<p class="muted">This employer hasn't sent business details yet.</p>`}
    <div class="actbar">${st !== "review" && st !== "approved" ? btn("review", "Mark under review") : ""}${st !== "approved" ? btn("approved", "Approve", "") : ""}${st !== "resubmit" ? btn("resubmit", "Request resubmission") : ""}${st !== "rejected" ? btn("rejected", "Reject") : ""}</div>`;
}
async function openVerDoc(v, download) {
  const [uid, key] = v.split(":"), w = download ? null : window.open("", "_blank");
  const ok = await attempt(async () => {
    const s = await getDoc(doc(db, "verifications", uid, "files", key)); if (!s.exists()) throw new Error("missing");
    const r = s.data(), blob = vBlob(r); if (download || !w) saveBlob(blob, r.name); else w.location.href = URL.createObjectURL(blob);
  }, "Couldn't open this document.");
  if (!ok && w) w.close();
}

/* ========== INIT ========== */
const ACTIONS = {
  details: (v) => showDetails(v), apply: (v) => openApply(v), save: (v) => toggleSave(v), post: openPost, logout,
  dash: () => { if (!me()) return openAuth("login"); tab = "overview"; showView("dash"); },
  tab: (v) => { tab = v; adminF = { q: "", status: "" }; renderDash(); }, mode: (v) => setMode(v), close: (v, t) => t.closest("dialog").close(),
  auth: (v, t) => { const u = me(); if (u && t.closest(".cta-btns")) { if (t.dataset.role === "employer") return u.role === "employer" ? openPost() : toast("You're logged in as " + (u.role === "admin" ? "an administrator" : "a job seeker") + ". Hiring needs an employer account."); showView("site"); return go(); } openAuth(v, t.dataset.role); }, findjobs: () => { showView("site"); go(); }, forgot: forgotPassword,
  cat: (v) => { showView("site"); resetFilters(); $("#fCat").value = v; applyFilters(); go(); },
  company: (v) => { showView("site"); resetFilters(); $("#q").value = v; applyFilters(); go(); },
  editjob: (v) => openPost(v), closejob: (v) => setJobStatus(v, false), reopen: (v) => setJobStatus(v, true), deljob: (v) => delJob(v),
  jobapps: (v) => { appF = { job: v, status: "", q: "" }; tab = "applicants"; renderDash(); },
  appstatus: setAppStatus, withdraw: (v) => withdraw(v),
  pickdoc: (v) => { const [k, i] = v.split(":"), el = $("#doc_" + k); if (!el) return; el.dataset.idx = i ?? ""; el.multiple = i === undefined; el.click(); },
  rmdoc: (v) => { const [k, i] = v.split(":"); pendingDocs[k].splice(+i, 1); renderDocFields(); }, pickprofile: () => $("#resumeUp").click(),
  msgapp: (v) => openThread(v), thread: (v) => openThread(v), msgback: () => { activeThread = null; msgs = []; if (msgUnsub) msgUnsub(); msgUnsub = null; renderMsgs(); },
  dlresume: (v) => openDoc(v, true), viewdoc: (v) => openDoc(v, false), dlmine: () => downloadFile(myResume), rmresume: removeResume,
  theme: toggleTheme, pickfile: () => $("#logoFile").click(), logosave: saveLogo, logoremove: removeLogo,
  logocancel: () => { if (pendingLogo) URL.revokeObjectURL(pendingLogo.preview); pendingLogo = null; renderDash(); }, share: (v) => shareJob(v), top: () => scrollTo({ top: 0, behavior: "smooth" }),
  chip: (v) => { $("#" + v).value = ""; refilter(); }, clearall: resetFilters,
  more: () => { visible += PAGE; applyFilters(); }, morecomps: () => { compVisible += 12; renderStatic(); }, filters: () => $("#filtersBar").classList.toggle("open"),
  empapprove: (v) => setAcctStatus(v, "approved"), empreject: (v) => setAcctStatus(v, "rejected"), empsuspend: (v) => setAcctStatus(v, "suspended"),
  usersuspend: (v) => setAcctStatus(v, "suspended"), userreactivate: (v) => setAcctStatus(v, "active"),
  jobtakedown: (v) => setJobBlocked(v, true), jobrestore: (v) => setJobBlocked(v, false), annsave: saveAnnouncement, verview: (v) => openVerReview(v), vdview: (v) => openVerDoc(v, false), vddl: (v) => openVerDoc(v, true),
  vpick: (v, t) => t.closest(".vdocs").querySelector(`[data-vdoc="${v}"]`).click(),
  vrset: async (v) => { const [id, st] = v.split(":"); await setAcctStatus(id, st); setTimeout(() => { if ($("#verRevDlg").open) openVerReview(id); }, 700); }, logdel: (v) => deleteLog(v), logclear: clearLogs,
  resetpw: emailResetLink, google: googleSignIn, vresend: resendVerification, vcheck: checkVerified, vopen: () => openVerify(), ropen: () => openRole(), rcancel: () => $("#roleDlg").close(),
  afilter: (v) => { const [k, val] = v.split(":"); adminF[k] = val; renderDash(); },
  dismissann: () => { try { sessionStorage.setItem("jc_ann", siteSettings.text); } catch { /* private mode */ } $("#announce").hidden = true; },
};

/* ===== EMPLOYER VERIFICATION v2: admin review system + verification bug fixes ===== */
const REVIEWER_EMAIL = "rennorcrisgallarde@gmail.com"; // the Google account employers share their Drive folder with
$$(".vadmin").forEach((el) => (el.textContent = REVIEWER_EMAIL || "the JobConnect reviewer account"));
Object.assign(ST_LABEL, { approved: "Verified", resubmit: "Additional Information Required", review: "Under review" });
TABS.admin.splice(2, 0, ["verifications", "fa-user-check", "Employer Verification"]);
const vOpened = new Set();
const verRows = () => adminData.users.filter((u) => u.role === "employer").map((u) => ({ u, v: (adminData.vers || []).find((x) => x.id === u.id) })).filter((r) => r.v);

DASH.admin.verifications = () => `<h3>Employer Verification</h3><div class="chips">${["", "pending", "review", "resubmit", "approved", "rejected"].map((s) => `<button class="chip ${adminF.status === s ? "on" : ""}" data-a="afilter" data-v="status:${s}">${s ? ST_LABEL[s] : "All"}</button>`).join("")}</div>
  <div class="bar"><input data-af="q" type="search" placeholder="Search name, company, email, phone or address" value="${esc(adminF.q)}" aria-label="Search"></div><div id="admList" class="dash-main"></div>`;

function renderAdminList() {
  const box = $("#admList"); if (!box || profile?.role !== "admin") return;
  const q = adminF.q.toLowerCase(), has = (...f) => !q || f.join(" ").toLowerCase().includes(q), byNew = (a, b) => (b.createdAt || 0) - (a.createdAt || 0);
  let rows = [];
  if (tab === "verifications") {
    const r = verRows().filter(({ u, v }) => (!adminF.status || acctStatus(u) === adminF.status) && has(u.name, v.ownerName, u.company, v.businessName, u.email, v.businessEmail, v.phone, v.address)).sort((a, b) => (b.v.submittedAt || 0) - (a.v.submittedAt || 0));
    box.innerHTML = r.length ? `<div class="table-scroll"><table class="vtable"><thead><tr>${["Employer", "Company", "Email", "Contact", "Business address", "Registered", "Submitted", "Status", ""].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${r.map(({ u, v }) => { const st = acctStatus(u);
      return `<tr><td>${esc(v.ownerName || u.name)}</td><td>${esc(v.businessName || u.company)}</td><td>${esc(u.email)}</td><td>${esc(v.phone || "–")}</td><td>${esc(v.address || "–")}</td><td>${when(u.createdAt)}</td><td>${when(v.submittedAt)}</td><td><span class="pill ${ST[st]}">${ST_LABEL[st] || st}</span></td><td><button class="btn sm" data-a="verview" data-v="${u.id}">Review</button></td></tr>`; }).join("")}</tbody></table></div>`
      : `<div class="empty">${emptyState("fa-inbox", "No submissions found", "Employers appear here once they submit their verification details.")}</div>`;
    return;
  }
  if (tab === "employers") rows = adminData.users.filter((u) => u.role === "employer" && (!adminF.status || acctStatus(u) === adminF.status) && has(u.company, u.name, u.email)).sort(byNew).map(empCard);
  else if (tab === "jobs") rows = jobs.filter((j) => (!adminF.status || jobState(j) === adminF.status) && has(j.title, j.company, j.cat, j.loc)).sort((a, b) => b.at - a.at).map(adminJobCard);
  else if (tab === "seekers") rows = adminData.users.filter((u) => u.role === "seeker" && u.id !== profile.id && has(u.name, u.email)).sort(byNew).map(seekerCard);
  box.innerHTML = rows.length ? rows.join("") : `<div class="empty">${emptyState("fa-inbox", "Nothing found", "Try a different filter or search.")}</div>`;
}

function empCard(e) {
  const st = acctStatus(e), mj = jobs.filter((j) => j.owner === e.id), ap = apps.filter((a) => a.jobOwner === e.id);
  return `<article class="card jobrow"><div class="between"><div><h3>${esc(e.company || "(no company)")}</h3><small class="muted">${esc(e.name)} · ${esc(e.email)} · joined ${when(e.createdAt)}</small></div><span class="pill ${ST[st]}">${ST_LABEL[st] || st}</span></div>
    <small class="muted">${plural(mj.length, "job")} · ${plural(ap.length, "applicant")}${e.note ? ` · Note: ${esc(e.note)}` : ""}</small>
    <div class="acts"><button class="btn sm" data-a="verview" data-v="${e.id}"><i class="fa-solid fa-id-card"></i> Review details</button>${st === "suspended" ? `<button class="btn ghost sm" data-a="empapprove" data-v="${e.id}">Reinstate</button>` : ""}${st === "approved" ? `<button class="btn ghost sm" data-a="empsuspend" data-v="${e.id}">Suspend</button>` : ""}</div></article>`;
}

function acctBanner(u) {
  const st = acctStatus(u);
  if (st === "active") return "";
  if (st === "approved") return u.role === "employer" ? `<div class="notice good"><i class="fa-solid fa-circle-check"></i><div><b>Verified employer</b><p>${u.verifiedAt ? `Verified on ${when(u.verifiedAt)}. ` : ""}You can post jobs.</p></div></div>` : "";
  const map = {
    pending: ["fa-hourglass-half", "Verification pending", "Waiting for administrator review. You can post jobs once you are verified."],
    review: ["fa-magnifying-glass", "Verification under review", "An administrator is checking your details. You can post jobs once you are verified."],
    rejected: ["fa-circle-xmark", "Verification rejected", u.note ? "Reason: " + u.note + " Open the Verification tab to correct your details and resubmit." : "Open the Verification tab to correct your details and resubmit."],
    resubmit: ["fa-file-circle-exclamation", "Additional information required", u.note ? "Requested: " + u.note : "An administrator asked for more information. Open the Verification tab."],
    suspended: ["fa-ban", "Your account is suspended", u.note || "Please contact support."],
  };
  const [i, t, p] = map[st] || map.pending;
  return `<div class="notice ${st}"><i class="fa-solid ${i}"></i><div><b>${t}</b><p>${esc(p)}</p></div></div>`;
}

async function setAcctStatus(uid, status) {
  const u = adminData.users.find((x) => x.id === uid); if (!u || profile?.role !== "admin") return;
  const label = u.role === "employer" ? u.company : u.name, needsReason = ["rejected", "suspended", "resubmit"].includes(status);
  const verb = { approved: u.status === "suspended" ? "Reinstate" : "Verify", rejected: "Reject", suspended: "Suspend", active: "Reactivate", review: "Mark under review", resubmit: "Request information from" }[status];
  const msg = { approved: "This marks the employer as Verified and lets them post jobs. Only continue if you have inspected their details and documents.", rejected: "They can't post jobs. Enter the reason they will see. They can correct their details and resubmit.", resubmit: "Explain exactly what information or documents are missing. The employer is asked to update their submission.", suspended: "They will be blocked and their open jobs hidden. Add a reason they will see." }[status];
  let note = status === "review" ? u.note || "" : "";
  if (msg) for (;;) {
    if (!(await ask(`${verb} ${label}?`, msg, verb === "Request information from" ? "Send request" : verb, needsReason))) return;
    note = needsReason ? $("#cReason").value.trim() : "";
    if (!needsReason || note) break;
    toast("Please enter a reason first.");
  }
  const now = Date.now();
  const ok = await attempt(async () => {
    const batch = writeBatch(db);
    batch.update(doc(db, "users", uid), { status, note, reviewedAt: now, reviewedBy: profile.id, reviewedByName: profile.name, ...(status === "approved" ? { verifiedAt: now, verifiedBy: profile.id, verifiedByName: profile.name } : {}) });
    if (u.role === "employer" && status === "suspended") jobs.filter((j) => j.owner === uid && j.status === "open").forEach((j) => batch.update(doc(db, "jobs", j.id), { status: "blocked", blockedBy: "suspension", prevStatus: "open" }));
    if (u.role === "employer" && status === "approved") jobs.filter((j) => j.owner === uid && j.status === "blocked" && j.blockedBy === "suspension").forEach((j) => batch.update(doc(db, "jobs", j.id), { status: j.prevStatus || "open", blockedBy: "", prevStatus: "" }));
    await batch.commit();
  }, "Couldn't update the account.");
  if (ok) { logAction(`set ${u.role} “${label}” to ${ST_LABEL[status] || status}`, uid); toast(`${label}: ${ST_LABEL[status] || status}.`); }
}

function verFields(v, full) {
  v = v || {};
  const o = (val, cur, label) => `<option value="${esc(val)}" ${cur === val ? "selected" : ""}>${esc(label || val)}</option>`;
  const t = (n, l, val, a = "") => `<label>${l}<input name="${n}" value="${esc(val)}" ${a}><small class="err"></small></label>`;
  return `<div class="vform-in">
    ${t("position", "Your position or job title *", v.position, "required")}
    ${t("bemail", "Business email address *", v.businessEmail, 'type="email" required autocomplete="email"')}
    ${t("vphone", "Business contact number *", v.phone, 'type="tel" required placeholder="0917 123 4567"')}
    <label>Complete business address *<textarea name="addr" rows="2" required>${esc(v.address)}</textarea><small class="err"></small></label>
    <label>Business type *<select name="btype" required><option value="">Select</option>${BIZ_TYPES.map((x) => o(x, v.bizType)).join("")}</select><small class="err"></small></label>
    ${t("website", "Company website (optional)", v.website, 'type="url" inputmode="url" placeholder="https://"')}
    <label>Business description *<textarea name="bdesc" rows="3" required>${esc(v.description)}</textarea><small class="err"></small></label>
    <label>I am the *<select name="rep" required>${o("owner", v.rep || "owner", "Business owner or authorized representative")}${o("other", v.rep, "Registering on behalf of the owner")}</select><small class="err"></small></label>
    <label>Government-issued ID you will submit *<select name="idtype" required><option value="">Select</option>${["Passport", "Driver's License", "UMID", "PhilSys National ID", "Postal ID", "Other"].map((x) => o(x, v.idType)).join("")}</select><small class="err"></small></label>
    ${t("regno", "Business registration number (DTI / SEC / CDA, optional)", v.regNo)}
    <label>Does your business have a Mayor's / Business Permit? *<select name="permit">${o("no", v.permit || "no", "No / not applicable")}${o("yes", v.permit, "Yes")}</select></label>
    ${t("permitno", "Business permit number (optional)", v.permitNo)}
    ${full ? t("vdrive", "Google Drive folder link *", v.driveLink, 'type="url" inputmode="url" required placeholder="https://drive.google.com/drive/folders/…"') : ""}
    <div class="vdocs"></div>
    <div class="vprivacy"><b><i class="fa-solid fa-lock"></i> Privacy notice</b><p>Never type ID numbers here. We collect these details only to confirm your business is legitimate. Only you and JobConnect administrators can see them. ${esc(RETENTION)}</p></div></div>`;
}

async function saveVerification(uid, r, who, prevRound, flip) {
  const g = (n) => { const el = r.querySelector(`[name=${n}]`); return el ? el.value.trim() : ""; }, slots = VERIFY_ENABLED ? verSlots(r) : [], batch = writeBatch(db);
  batch.set(doc(db, "verifications", uid), { uid, businessName: who.company, ownerName: who.name, position: g("position"), businessEmail: g("bemail").toLowerCase(), phone: g("vphone"), address: g("addr"),
    bizType: g("btype"), website: g("website"), description: g("bdesc"), rep: g("rep"), idType: g("idtype"), regNo: g("regno"), permit: g("permit"), permitNo: g("permitno"), driveLink: who.drive || g("vdrive"),
    docs: slots.map(([k, l]) => ({ key: k, label: l, name: verFiles[k].name })), storage: VERIFY_ENABLED ? "firestore" : "off", submittedAt: Date.now(), round: (prevRound || 0) + 1, minimal: false });
  slots.forEach(([k]) => batch.set(doc(db, "verifications", uid, "files", k), { name: verFiles[k].name, data: verFiles[k].data }));
  if (flip) {
    ["reg", "permit", "gid", "auth"].filter((k) => !slots.some((s) => s[0] === k)).forEach((k) => batch.delete(doc(db, "verifications", uid, "files", k)));
    batch.update(doc(db, "users", uid), { status: "pending" });
  }
  await batch.commit();
}

async function submitRole(e) {
  e.preventDefault();
  const f = e.target, x = f.elements, u = awaitingRole, err = $("#roleErr");
  if (!u || roleSubmitting || !validate(f)) return;
  const role = x.role.value === "employer" ? "employer" : "seeker";
  roleSubmitting = true; const btn = $("#roleBtn"); btn.disabled = true; btn.textContent = "Saving…"; err.textContent = "";
  try {
    const ref = doc(db, "users", u.uid);
    if (!(await getDoc(ref)).exists()) {
      await setDoc(ref, { role, name: x.name.value.trim(), company: role === "employer" ? x.company.value.trim() : "", email: (u.email || "").toLowerCase(), saved: [], createdAt: Date.now(), status: role === "employer" ? "pending" : "active" });
      if (role === "employer") { // keep the Drive link: without this record the admin never sees Google sign-ups
        try { await setDoc(doc(db, "verifications", u.uid), { uid: u.uid, businessName: x.company.value.trim(), ownerName: x.name.value.trim(), businessEmail: (u.email || "").toLowerCase(), driveLink: x.drive.value.trim(), docs: [], storage: "off", submittedAt: Date.now(), round: 1, minimal: true }); }
        catch (e3) { console.error(e3); toast("Account created, but your Drive link wasn't saved. Open Dashboard → Verification to send it."); }
      }
    }
    awaitingRole = null; $("#roleDlg").close();
    userPromiseUid = null; userPromise = null; await onUser(u);
    if (profile) toast(profile.role === "employer" && acctStatus() === "pending" ? "Account created. Our team will review your employer account shortly." : `Welcome, ${profile.name}!`);
  } catch (ex) { console.error(ex); err.textContent = ex.code === "permission-denied" ? "We couldn't create your account. Please try again." : authMessage(ex); }
  finally { roleSubmitting = false; btn.disabled = false; btn.textContent = "Continue"; }
}

async function openVerReview(uid) {
  const u = adminData.users.find((x) => x.id === uid), dlg = $("#verRevDlg"), body = $("#verRevBody"); if (!u || profile?.role !== "admin") return;
  const X = `<button class="x" data-a="close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>`, head = `<h3 id="vrTitle">${esc(u.company || "Employer")}</h3>`;
  body.innerHTML = X + head + `<p class="muted">Loading…</p>`; if (!dlg.open) dlg.showModal();
  let v = (adminData.vers || []).find((x) => x.id === uid) || null;
  try { const s = await getDoc(doc(db, "verifications", uid)); v = s.exists() ? s.data() : null; }
  catch (e) { console.error(e); if (!v) { body.innerHTML = X + head + `<p class="err">Couldn't load the submission.</p>`; return; } }
  const st = acctStatus(u), d = v || {}, row = (l, t) => `<div class="vrow"><span class="muted">${l}</span><b>${t ? esc(t) : `<span class="vmiss">Not provided</span>`}</b></div>`;
  const link = d.driveLink || "", web = /^https?:\/\//i.test(link), gd = /^https:\/\/(drive|docs)\.google\.com\//i.test(link);
  const drive = !link ? `<div class="notice rejected"><i class="fa-solid fa-triangle-exclamation"></i><div><b>No Google Drive link submitted</b><p>The documents are missing. Use Request Additional Information.</p></div></div>`
    : `<div class="docrow"><i class="fa-brands fa-google-drive"></i><span><b>Verification folder (Google Drive)</b><br><small class="muted">${esc(link)}</small>${!web ? `<br><span class="vmiss">This is not a valid web link.</span>` : !gd ? `<br><span class="vmiss">This does not look like a Google Drive link.</span>` : ""}</span>
      ${web ? `<span class="acts"><a class="btn sm" href="${esc(link)}" target="_blank" rel="noopener noreferrer" data-a="vmark" data-href="${esc(link)}">Open folder</a></span>` : ""}<small class="vstate">${vOpened.has(link) ? "Opened by you this session. Check the contents before deciding." : "Not opened yet"}</small></div>
      <small class="muted">If Drive asks for access, the employer has not shared the folder${REVIEWER_EMAIL ? " with " + esc(REVIEWER_EMAIL) : ""}. Use Request Additional Information.</small>`;
  const files = (d.docs || []).map((x) => `<div class="docrow"><i class="fa-regular fa-file"></i><span><b>${esc(x.label)}:</b> ${esc(x.name)}</span><span class="acts"><button type="button" class="btn ghost sm" data-a="vdview" data-v="${uid}:${x.key}">View</button><button type="button" class="btn ghost sm" data-a="vddl" data-v="${uid}:${x.key}">Download</button></span></div>`).join("");
  const btn = (s, label, cls) => `<button type="button" class="btn ${cls} sm" data-a="vrset" data-v="${uid}:${s}">${label}</button>`;
  body.innerHTML = X + head + `<div><span class="pill ${ST[st]}">${ST_LABEL[st] || st}</span></div>` + (v ? `
    <section class="vsec"><h4>A. Personal information</h4>${row("Full name", d.ownerName || u.name)}${row("Account email", u.email)}${row("Contact number", d.phone)}${row("Position / job title", d.position)}${row("Registering as", d.rep === "other" ? "On behalf of the owner (needs authorization)" : d.rep ? "Owner / authorized representative" : "")}</section>
    <section class="vsec"><h4>B. Company information</h4>${u.logo ? badge(u.company, u.logo) : ""}${row("Company name", d.businessName || u.company)}${row("Business type", d.bizType)}${row("Business email", d.businessEmail)}${row("Business address", d.address)}${row("Website", d.website)}${row("Description", d.description)}</section>
    <section class="vsec"><h4>C. Verification documents and requirements</h4>${row("Government ID type", d.idType)}${row("Business registration no.", d.regNo)}${row("Mayor's / business permit", d.permit === "yes" ? "Yes" + (d.permitNo ? " (no. " + d.permitNo + ")" : "") : "No / not applicable")}${row("Registered", when(u.createdAt))}${row("Submitted", `${when(d.submittedAt)} (submission ${d.round || 1})`)}${row("Last note sent", u.note)}${u.verifiedAt ? row("Verified", `${when(u.verifiedAt)} by ${u.verifiedByName || "an administrator"}`) : ""}
      <h4>Documents</h4>${drive}${files}</section>` : `<p class="muted">This employer hasn't submitted verification details yet.</p>`)
    + `<div class="actbar">${st !== "approved" ? btn("approved", "Approve / Verify", "") : ""}${st !== "rejected" ? btn("rejected", "Reject", "danger") : ""}${st !== "resubmit" ? btn("resubmit", "Request Additional Information", "ghost") : ""}${st !== "review" && st !== "approved" ? btn("review", "Mark under review", "ghost") : ""}</div>`;
}
Object.assign(ACTIONS, { vmark: (v, t) => { vOpened.add(t.dataset.href); const s = t.closest(".docrow")?.querySelector(".vstate"); if (s) s.textContent = "Opened by you this session. Check the contents before deciding."; } });


/* ========== UNSEND MESSAGE ========== */
let menuMsg = null;
const msgHTML = (u) => (m) => {
  const mine = m.senderId === u.id;
  if (m.unsent) return `<div class="msg unsent ${mine ? "mine" : ""}"><p><i class="fa-solid fa-ban"></i> ${mine ? "You unsent a message" : "This message was unsent."}</p></div>`;
  return `<div class="msg ${mine ? "mine" : ""}"><div class="msghead"><small><b>${esc(m.senderName)}</b> · ${fmtDT(m.at)}</small>${mine
    ? `<span class="msgmenu-wrap"><button type="button" class="msgdots" data-a="msgmenu" data-v="${m.id}" aria-haspopup="menu" aria-expanded="${menuMsg === m.id}" aria-label="Message options"><i class="fa-solid fa-ellipsis-vertical"></i></button><div class="msgmenu" role="menu" ${menuMsg === m.id ? "" : "hidden"}><button type="button" role="menuitem" data-a="msgunsend" data-v="${m.id}"><i class="fa-regular fa-trash-can"></i> Unsend</button></div></span>` : ""}</div><p>${esc(m.text)}</p></div>`;
};
function closeMsgMenu() {
  menuMsg = null;
  $$(".msgmenu").forEach((m) => (m.hidden = true));
  $$(".msgdots[aria-expanded=true]").forEach((b) => b.setAttribute("aria-expanded", "false"));
}
function toggleMsgMenu(id, btn) {
  const was = menuMsg === id; closeMsgMenu(); if (was) return;
  menuMsg = id; const menu = btn.nextElementSibling; if (!menu) return;
  menu.hidden = false; btn.setAttribute("aria-expanded", "true"); menu.scrollIntoView({ block: "nearest" });
}
async function unsendMessage(id) {
  closeMsgMenu();
  const u = me(), t = curThread(), m = msgs.find((x) => x.id === id);
  if (!u || !t || t.fresh || !m || m.unsent) return;
  if (m.senderId !== u.id) return toast("You can only unsend your own messages.");
  if (!(await ask("Unsend message?", "Are you sure you want to unsend this message?", "Unsend"))) return;
  const tid = t.id, isLast = activeThread === tid && msgs.length && msgs[msgs.length - 1].id === id;
  const ok = await attempt(async () => {
    const batch = writeBatch(db);
    batch.update(doc(db, "threads", tid, "messages", id), { text: "", unsent: true, unsentAt: Date.now() });
    if (isLast) batch.update(doc(db, "threads", tid), { lastText: "This message was unsent" });
    await batch.commit();
  }, "Couldn't unsend the message. Please try again.");
  if (ok) toast("Message unsent.");
}
Object.assign(ACTIONS, { msgmenu: (v, t) => toggleMsgMenu(v, t), msgunsend: (v) => unsendMessage(v) });

/* ========== DELETE CONVERSATION (for me only) ========== */
let allThreads = [], rawMsgs = [];
const myClear = (t) => { const u = me(); return (u && (u.role === "employer" ? t.clearedEmployer : t.clearedSeeker)) || 0; };
const threadVisible = (t) => !myClear(t) || (t.lastAt || 0) > myClear(t);
function syncMsgs() { const t = allThreads.find((x) => x.id === activeThread), c = t ? myClear(t) : 0; msgs = c ? rawMsgs.filter((m) => m.at > c) : rawMsgs; }
function syncThreads() { threads = allThreads.filter(threadVisible); syncMsgs(); }
async function deleteConversation(id) {
  const sh = $("#threadSheet"); if (sh && sh.open) sh.close();
  const u = me(), t = threads.find((x) => x.id === id);
  if (!u || !t) return;
  const emp = u.role === "employer", tid = t.id, who = emp ? t.seekerName : t.employerName, now = Date.now();
  if (!(await ask("Delete conversation?", `This removes your conversation with ${who} from your messages. ${who} keeps their own copy, and a new message from them starts a fresh conversation.`, "Delete"))) return;
  const key = emp ? "clearedEmployer" : "clearedSeeker", unread = emp ? "unreadEmployer" : "unreadSeeker";
  const ok = await attempt(() => updateDoc(doc(db, "threads", tid), { [key]: now, [unread]: false }), "Couldn't delete the conversation. Please try again.");
  if (!ok) return;
  if (activeThread === tid) { activeThread = null; msgs = []; rawMsgs = []; if (msgUnsub) msgUnsub(); msgUnsub = null; }
  const th = allThreads.find((x) => x.id === tid); if (th) th[key] = now;
  syncThreads(); renderMsgs(); toast("Conversation deleted.");
}
Object.assign(ACTIONS, { delconv: deleteConversation });

/* ===== Press and hold a conversation to delete it ===== */
let lpTimer = 0, lpStart = null, lpFired = false;
function threadSheet(id) {
  const u = me(), t = threads.find((x) => x.id === id); if (!u || !t) return;
  let d = $("#threadSheet");
  if (d && d.open) return;
  if (!d) {
    d = document.createElement("dialog"); d.id = "threadSheet"; d.setAttribute("aria-labelledby", "tsTitle"); document.body.append(d);
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  }
  const who = u.role === "employer" ? t.seekerName : t.employerName;
  d.innerHTML = `<div class="dlg"><h3 id="tsTitle">${esc(who)}</h3><p class="muted">${esc(t.title)}</p><button type="button" class="btn ghost delconv" data-a="delconv" data-v="${esc(id)}"><i class="fa-regular fa-trash-can"></i> Delete conversation</button><button type="button" class="btn ghost" data-a="close">Cancel</button></div>`;
  d.showModal();
}
const lpCancel = () => { clearTimeout(lpTimer); lpStart = null; };
document.addEventListener("pointerdown", (e) => {
  lpFired = false;
  const th = e.target.closest(".thread"); if (!th || e.button > 0) return;
  lpStart = { x: e.clientX, y: e.clientY }; clearTimeout(lpTimer);
  lpTimer = setTimeout(() => { lpFired = true; try { navigator.vibrate && navigator.vibrate(15); } catch { /* unsupported */ } threadSheet(th.dataset.v); }, 550);
});
document.addEventListener("pointermove", (e) => { if (lpStart && Math.hypot(e.clientX - lpStart.x, e.clientY - lpStart.y) > 10) lpCancel(); });
["pointerup", "pointercancel"].forEach((n) => document.addEventListener(n, lpCancel));
document.addEventListener("click", (e) => { if (lpFired) { lpFired = false; if (e.target.closest(".thread")) { e.stopPropagation(); e.preventDefault(); } } }, true);
document.addEventListener("contextmenu", (e) => { const th = e.target.closest(".thread"); if (!th) return; e.preventDefault(); lpCancel(); lpFired = true; threadSheet(th.dataset.v); });
document.addEventListener("keydown", (e) => { const th = e.target.closest && e.target.closest(".thread"); if (th && e.key === "Delete") { e.preventDefault(); threadSheet(th.dataset.v); } });/* ========== ADMIN: DELETE AN ACCOUNT ========== */
let deletingAcct = false;
async function commitDeletes(groups) { // each group (an application with its files and thread) stays in one batch
  let batch = writeBatch(db), n = 0;
  for (const g of groups) {
    if (n && n + g.length > 400) { await batch.commit(); batch = writeBatch(db); n = 0; }
    g.forEach((r) => batch.delete(r)); n += g.length;
  }
  if (n) await batch.commit();
}
async function deleteAccount(uid) {
  if (!profile || profile.role !== "admin" || deletingAcct) return;
  const u = adminData.users.find((x) => x.id === uid);
  if (!u || !["seeker", "employer"].includes(u.role) || uid === profile.id) return;
  const emp = u.role === "employer", label = (emp ? u.company : u.name) || u.email;
  const theirApps = apps.filter((a) => (emp ? a.jobOwner === uid : a.userId === uid)), theirJobs = emp ? jobs.filter((j) => j.owner === uid) : [];
  const what = emp ? `${plural(theirJobs.length, "job")} and ${plural(theirApps.length, "application")}` : `their saved resumes and ${plural(theirApps.length, "application")}`;
  if (!(await ask(`Delete ${label}?`, `This permanently deletes the ${emp ? "employer" : "job seeker"} account, ${what}, with all submitted documents. This can't be undone. Their sign-in record stays in Firebase Authentication until you remove it there.`, "Delete account"))) return;
  deletingAcct = true; toast("Deleting account…");
  const ok = await attempt(async () => {
    const groups = [];
    theirApps.forEach((a) => groups.push([...new Set(["resume", ...docsOf(a).map((d) => d.key)])].map((k) => doc(db, "applications", a.id, "files", k)).concat([doc(db, "threads", a.id), doc(db, "applications", a.id)])));
    theirJobs.forEach((j) => groups.push([doc(db, "jobs", j.id)]));
    if (emp) groups.push(["reg", "permit", "gid", "auth"].map((k) => doc(db, "verifications", uid, "files", k)).concat([doc(db, "verifications", uid)]));
    await commitDeletes(groups);
    if (!emp) { try { await commitDeletes([["r1", "r2", "r3", "r4", "r5"].map((k) => doc(db, "resumes", uid, "files", k)).concat([doc(db, "resumes", uid)])]); } catch (e) { console.warn("Resume cleanup skipped:", e.code); } }
    await commitDeletes([[doc(db, "users", uid)]]);
  }, "Couldn't delete the account. Some data may already be removed, so try again.");
  deletingAcct = false;
  if (ok) { logAction(`deleted ${u.role} account “${label}”`, uid); adminData.users = adminData.users.filter((x) => x.id !== uid); renderAll(); toast(`${label} was deleted.`); }
}
const addDel = (html, id) => html.replace(/<\/div><\/article>\s*$/, `<button class="btn ghost sm" data-a="acctdel" data-v="${esc(id)}">Delete account</button></div></article>`);
const baseEmpCard = empCard, baseSeekerCard = seekerCard;
empCard = (e) => addDel(baseEmpCard(e), e.id);
seekerCard = (u) => addDel(baseSeekerCard(u), u.id);
Object.assign(ACTIONS, { acctdel: (v) => deleteAccount(v) });

/* ===== PRESENCE v1: online status and last seen (Firebase Realtime Database) =====
   /presence/<uid>/c/<connectionId> = true   one key per open tab or device, removed by the server on disconnect
   /presence/<uid>/l                = server time of the last disconnect
   A user is online while at least one connection key exists, so several tabs and devices stay in sync. */
const PRESENCE_DB_URL = "https://jobconnect-8b9a1-default-rtdb.firebaseio.com";
let RT = null, rtLoading = null, presUid = null, presConnected = false, presUnsubs = [], presConn = null, presSrvOff = 0, presWanted = [];
const presMap = new Map(), presWatch = new Map();
const presNow = () => Date.now() + presSrvOff;

async function loadRT() {
  if (RT) return RT;
  if (!PRESENCE_DB_URL || !READY) return null;
  if (!rtLoading) rtLoading = import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js")
    .then((m) => (RT = { m, db: m.getDatabase(auth.app, PRESENCE_DB_URL) }))
    .catch((e) => { console.warn("Presence unavailable:", e); rtLoading = null; return null; });
  return rtLoading;
}

function openConn(R, uid) {
  const m = R.m, cRef = m.push(m.ref(R.db, `presence/${uid}/c`)), lRef = m.ref(R.db, `presence/${uid}/l`);
  // register the server-side cleanup first, then mark this connection online
  const ready = m.onDisconnect(cRef).remove()
    .then(() => m.onDisconnect(lRef).set(m.serverTimestamp()))
    .then(() => m.set(cRef, true))
    .catch((e) => console.warn("Presence write failed:", e));
  presConn = { cRef, lRef, R, ready };
}

async function startPresence() {
  if (!profile || profile.role === "admin" || presUid === profile.id) return;
  stopPresence();
  const uid = profile.id; presUid = uid;
  const R = await loadRT(); if (!R || presUid !== uid) return;
  presUnsubs.push(
    R.m.onValue(R.m.ref(R.db, ".info/connected"), (s) => {
      presConnected = s.val() === true;
      if (presConnected) openConn(R, uid); else presConn = null; // the server removes the old key by itself
      paintPresence();
    }),
    R.m.onValue(R.m.ref(R.db, ".info/serverTimeOffset"), (s) => { presSrvOff = Number(s.val()) || 0; })
  );
  syncPresenceWatch(presWanted);
}

function stopPresence() {
  presUnsubs.forEach((u) => { try { u(); } catch { /* already closed */ } }); presUnsubs = [];
  presWatch.forEach((u) => { try { u(); } catch { /* already closed */ } }); presWatch.clear(); presMap.clear();
  presUid = null; presConnected = false; presConn = null;
}

/* Log out: go offline and record last seen while still signed in (rules need the login) */
async function presenceOffline() {
  const c = presConn; presConn = null;
  if (c) {
    const m = c.R.m;
    try {
      await Promise.race([(async () => {
        await c.ready;
        await Promise.all([m.onDisconnect(c.cRef).cancel(), m.onDisconnect(c.lRef).cancel()]);
        await Promise.all([m.remove(c.cRef), m.set(c.lRef, m.serverTimestamp())]);
      })(), new Promise((r) => setTimeout(r, 2500))]);
    } catch (e) { console.warn("Presence logout:", e); }
  }
  stopPresence();
}

/* Closing or leaving this tab: remove only THIS tab's key, so other tabs and devices keep the user online */
function endConn() {
  const c = presConn; if (!c) return; presConn = null;
  c.R.m.remove(c.cRef).catch(() => {}); c.R.m.set(c.lRef, c.R.m.serverTimestamp()).catch(() => {});
}
function reopenConn() { if (presUid && presConnected && !presConn && RT && auth.currentUser) openConn(RT, presUid); }
addEventListener("pagehide", endConn);
addEventListener("pageshow", reopenConn);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { reopenConn(); paintPresence(); } });

/* Listen only to the people shown in the open conversation list (no other reads) */
function syncPresenceWatch(uids) {
  if (uids) presWanted = uids;
  const R = RT; if (!R || !presUid) return;
  const want = new Set(presWanted.filter(Boolean));
  presWatch.forEach((un, id) => { if (!want.has(id)) { un(); presWatch.delete(id); presMap.delete(id); } });
  want.forEach((id) => {
    if (presWatch.has(id)) return;
    presWatch.set(id, R.m.onValue(R.m.ref(R.db, `presence/${id}`), (s) => {
      const v = s.val() || {};
      presMap.set(id, { online: !!v.c && Object.keys(v.c).length > 0, last: Number(v.l) || 0 });
      paintPresence();
    }, (e) => console.warn("Presence read failed:", e.code)));
  });
}

function lastSeenText(t) {
  const now = presNow(), min = Math.floor(Math.max(0, now - t) / 6e4);
  if (min < 1) return "Last seen just now";
  if (min < 60) return `Last seen ${min} minute${min === 1 ? "" : "s"} ago`;
  const a = new Date(t), b = new Date(now), day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(b) - day(a)) / 864e5);
  if (days === 0) { const h = Math.floor(min / 60); return `Last seen ${h} hour${h === 1 ? "" : "s"} ago`; }
  if (days === 1) return "Last seen yesterday";
  const date = a.toLocaleDateString("en-US", a.getFullYear() === b.getFullYear() ? { month: "long", day: "numeric" } : { month: "long", day: "numeric", year: "numeric" });
  return `Last seen ${date} at ${a.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}

/* Updates only the small dots and labels, never re-renders the page */
function paintPresence() {
  $$("[data-pu]").forEach((el) => {
    const p = presMap.get(el.dataset.pu), live = presConnected && !!p, on = live && p.online; // if WE are offline, nobody is shown as online
    const txt = !live ? "" : on ? "Online" : p.last ? lastSeenText(p.last) : "Offline";
    if (el.classList.contains("pdot")) { el.classList.toggle("on", on); el.title = txt; el.setAttribute("aria-label", txt || "Status unavailable"); }
    else { el.textContent = txt; el.classList.toggle("on", on); }
  });
}
setInterval(() => { if (!document.hidden && presWatch.size) paintPresence(); }, 30000);

/* ----- hooks into the existing app (original functions are wrapped, not rewritten) ----- */
const _startUserListeners = startUserListeners;
startUserListeners = function () { _startUserListeners(); startPresence(); };

const _onUser = onUser;
onUser = function (user) { if (!user) stopPresence(); return _onUser(user); };

const _logout = logout;
logout = async function () { await presenceOffline(); return _logout(); };
ACTIONS.logout = logout;

const _renderMsgs = renderMsgs;
renderMsgs = function () {
  _renderMsgs();
  const u = me(); if (!u || u.role === "admin" || !$("#threadList")) return;
  const emp = u.role === "employer", cur = curThread(), other = (t) => (t ? (emp ? t.seekerId : t.employerId) : ""), ids = [];
  const dot = (id) => `<i class="pdot" data-pu="${esc(id)}" role="img"></i>`;
  $$("#threadList .thread").forEach((el) => {
    const t = threads.find((x) => x.id === el.dataset.v) || (cur && cur.id === el.dataset.v ? cur : null), id = other(t), b = el.querySelector("b");
    if (id && b) { b.insertAdjacentHTML("beforeend", dot(id)); ids.push(id); }
  });
  const h = $("#convHead h3"), cid = other(cur);
  if (h && cid) { h.insertAdjacentHTML("beforeend", dot(cid)); h.insertAdjacentHTML("afterend", `<small class="pstat" data-pu="${esc(cid)}"></small>`); ids.push(cid); }
  syncPresenceWatch([...new Set(ids)]); paintPresence();
};

const _renderDash = renderDash;
renderDash = function () { _renderDash(); if (tab !== "messages") syncPresenceWatch([]); };

/* ===== PRESENCE v2: admin sees every account's online status ===== */
let presAdminReady = false;

/* The admin listens once to /presence (one read stream for all accounts) and never writes presence itself */
async function startAdminPresence() {
  if (!profile || profile.role !== "admin" || presUid === profile.id) return;
  stopPresence();
  const uid = profile.id; presUid = uid;
  const R = await loadRT(); if (!R || presUid !== uid) return;
  presUnsubs.push(
    R.m.onValue(R.m.ref(R.db, ".info/connected"), (s) => { presConnected = s.val() === true; paintPresence(); }),
    R.m.onValue(R.m.ref(R.db, ".info/serverTimeOffset"), (s) => { presSrvOff = Number(s.val()) || 0; }),
    R.m.onValue(R.m.ref(R.db, "presence"), (s) => {
      presMap.clear();
      s.forEach((c) => { const v = c.val() || {}; presMap.set(c.key, { online: !!v.c && Object.keys(v.c).length > 0, last: Number(v.l) || 0 }); });
      presAdminReady = true; paintPresence();
    }, (e) => console.warn("Admin presence read failed (check the Realtime Database rules):", e.code))
  );
}

const _startPresence = startPresence;
startPresence = function () { return profile && profile.role === "admin" ? startAdminPresence() : _startPresence(); };
const _stopPresence = stopPresence;
stopPresence = function () { presAdminReady = false; _stopPresence(); };

/* Accounts with no presence record have never been seen online, so the admin sees them as Offline */
paintPresence = function () {
  $$("[data-pu]").forEach((el) => {
    const p = presMap.get(el.dataset.pu) || (presAdminReady ? { online: false, last: 0 } : null), live = presConnected && !!p, on = live && p.online;
    const txt = !live ? "" : on ? "Online" : p.last ? lastSeenText(p.last) : "Offline";
    if (el.classList.contains("pdot")) { el.classList.toggle("on", on); el.title = txt; el.setAttribute("aria-label", txt || "Status unavailable"); }
    else { el.textContent = txt; el.classList.toggle("on", on); }
  });
  const n = $("#onlineNow");
  if (n) n.textContent = adminData.users.filter((u) => u.role !== "admin" && (presMap.get(u.id) || {}).online).length;
};
setInterval(() => { if (!document.hidden && presAdminReady) paintPresence(); }, 30000);

/* dots on the admin account cards */
const addPres = (html, id) => html.replace("</h3>", `<i class="pdot" data-pu="${esc(id)}" role="img"></i></h3><small class="pstat" data-pu="${esc(id)}"></small>`);
const _empCard2 = empCard; empCard = (e) => addPres(_empCard2(e), e.id);
const _seekerCard2 = seekerCard; seekerCard = (u) => addPres(_seekerCard2(u), u.id);

const _adminOverview = DASH.admin.overview;
DASH.admin.overview = function () {
  return _adminOverview().replace('<div class="stats">', '<div class="stats"><div class="stat"><b id="onlineNow">0</b><span>Online now</span></div>');
};

const _renderAdminList = renderAdminList;
renderAdminList = function () { _renderAdminList(); paintPresence(); };
const _renderDash2 = renderDash;
renderDash = function () { _renderDash2(); paintPresence(); };

function init() {
  applyHTML = $("#applyForm").innerHTML;
  applyTheme(document.documentElement.dataset.theme || "light", false);
  renderAll();
  addEventListener("scroll", () => { $("#toTop").hidden = scrollY < 600; }, { passive: true });
  ["#q", "#loc"].forEach((id) => $(id).addEventListener("input", debounce(refilter, 200)));

  $("#searchForm").addEventListener("submit", (e) => { e.preventDefault(); refilter(); go(); });
  $$(".filters select").forEach((s) => s.addEventListener("change", refilter));
  $("#reset").addEventListener("click", resetFilters);
  $("#verSlot").innerHTML = verFields({}); renderVerDocs();
  document.addEventListener("change", (e) => { if (e.target.dataset.vdoc) pickVerDoc(e.target); else if (e.target.matches(".vform [name=btype], .vform [name=rep], .vform [name=permit]")) renderVerDocs(); });
  document.addEventListener("submit", (e) => { if (e.target.id === "verForm") submitVerForm(e); });
  $("#authDlg").addEventListener("close", () => { verFiles = {}; renderVerDocs(); });
  document.addEventListener("change", (e) => { if (e.target.id === "logoFile") pickLogo(e.target); });
  initFilterLocSearch();
  document.addEventListener("click", (e) => { if (menuMsg && !e.target.closest(".msgmenu-wrap")) closeMsgMenu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menuMsg) closeMsgMenu(); });
  matchMedia("(min-width:900px)").addEventListener("change", applyFilters);

  document.addEventListener("click", (e) => {
    if (view === "dash" && e.target.closest("#menu a, .logo, .foot a[href^='#']")) showView("site");
    const t = e.target.closest("[data-a]");
    if (t) ACTIONS[t.dataset.a]?.(t.dataset.v, t);
    $("#menu").classList.remove("open"); $("#burger").setAttribute("aria-expanded", "false");
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.doc) pickDoc(t);
    else if (t.dataset.st) setAppStatus(t.dataset.st + ":" + t.value);
    else if (t.id === "resumeUp") pickResume(t, "profile");
    else if (t.dataset.f) { appF[t.dataset.f] = t.value; renderAppList(); }
  });
  document.addEventListener("input", (e) => {
    if (e.target.dataset.f === "q") { appF.q = e.target.value; renderAppList(); }
    else if (e.target.dataset.af === "q") { adminF.q = e.target.value; renderAdminList(); }
  });

  $$("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));
  $("#authDlg").addEventListener("close", () => { pending = null; });
  $("#roleForm").addEventListener("submit", submitRole);
  $("#roleForm").addEventListener("change", (e) => { if (e.target.name === "role") syncRoleForm(); });
  $("#roleDlg").addEventListener("close", cancelRole);
  $("#applyForm").addEventListener("submit", submitApplication);
  $("#authForm").addEventListener("submit", submitAuth);
  $("#postForm").addEventListener("submit", submitPost);
  initLocSuggest();
  document.addEventListener("submit", (e) => { if (e.target.id === "pwForm") addPassword(e); else if (e.target.id === "msgForm") sendMessage(e); });
  $("#authForm").addEventListener("change", (e) => { if (e.target.name === "role") setMode(authMode); });
  $("#burger").addEventListener("click", (e) => {
    e.stopPropagation();
    $("#burger").setAttribute("aria-expanded", $("#menu").classList.toggle("open"));
  });

  if (location.hash === "#admin") { openAuth("login"); $("#authTitle").textContent = "Staff sign in"; } // unlisted entry point for staff
  const showSetup = () => { $("#setupMsg").textContent = notReadyMsg(); $("#setupBanner").hidden = false; jobsLoaded = true; renderAll(); };
  if (!CONFIGURED) return showSetup();
  loadFirebase().then(() => {
    listenPublic();
    if (!authBound) { // one single auth listener
      authBound = true;
      onAuthStateChanged(auth, (u) => { if (!signingUp) onUser(u); });
    }
    getRedirectResult(auth).then(async (res) => { if (res && res.user) { verifyReason = "return"; await onUser(res.user); finishAuth(); } })
      .catch((e) => { console.error(e); if (e.code !== "auth/no-auth-event") toast(authMessage(e)); });
    handleActionLink();
  }).catch((err) => { console.error(err); showSetup(); });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
