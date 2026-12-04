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

/* ========== FIREBASE LOADER ========== */
const CONFIGURED = !!firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_");
let READY = false, auth, db;
let onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail;
let collection, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, query, where, onSnapshot, writeBatch, orderBy, limit;
const notReadyMsg = () => CONFIGURED
  ? "Can't reach Firebase. Check your internet connection and open the site from an https address (see SETUP.md)."
  : "Database not connected. Paste your Firebase settings at the top of script.js (see SETUP.md).";

async function loadFirebase() {
  const base = "https://www.gstatic.com/firebasejs/10.12.2/";
  const [appM, authM, fsM] = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")]);
  ({ onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } = authM);
  ({ collection, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, query, where, onSnapshot, writeBatch, orderBy, limit } = fsM);
  const fb = appM.initializeApp(firebaseConfig);
  auth = authM.getAuth(fb); db = fsM.getFirestore(fb); READY = true;
}

/* ========== DATA ========== */
const COLORS = ["#142B4A", "#2563EB", "#0F766E", "#7C3AED", "#B45309", "#BE123C"];
const CATEGORIES = [
  ["Information Technology", "fa-laptop-code"], ["Business and Management", "fa-chart-line"], ["Marketing", "fa-bullhorn"], ["Engineering", "fa-gears"],
  ["Education", "fa-graduation-cap"], ["Healthcare", "fa-heart-pulse"], ["Customer Service", "fa-headset"], ["Finance and Accounting", "fa-coins"],
  ["Sales", "fa-handshake"], ["Human Resources", "fa-users"], ["Design and Creative", "fa-palette"], ["Hospitality and Tourism", "fa-hotel"],
  ["Construction", "fa-helmet-safety"], ["Manufacturing", "fa-industry"], ["Logistics and Transport", "fa-truck"], ["Admin and Office Support", "fa-folder-open"],
  ["BPO and Call Center", "fa-phone-volume"], ["Legal", "fa-scale-balanced"], ["Agriculture", "fa-seedling"], ["Retail", "fa-store"],
];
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
  if (!CEBU_PLACES.includes(value)) return jobLoc === value;
  const l = jobLoc.toLowerCase(), v = value.toLowerCase();
  return l.includes(v) && (l.includes("cebu") || l === v || l === v + " city");
}
const ACCEPT = "application/pdf,.pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png";
const MAX_KB = 700; // resumes are stored in Firestore documents (1 MB limit), so keep files small
const AUTH_ERRORS = {
  "auth/invalid-credential": "Account not found or incorrect password.", "auth/wrong-password": "Account not found or incorrect password.", "auth/user-not-found": "Account not found. Check your email or sign up.",
  "auth/email-already-in-use": "An account with this email already exists. Log in instead.", "auth/weak-password": "Use at least 6 characters.",
  "auth/invalid-email": "Enter a valid email address.", "auth/network-request-failed": "No internet connection. Try again.",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/unauthorized-domain": "This website's domain isn't authorized in Firebase yet. See SETUP.md.",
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
const badge = (n) => `<span class="logo-ph" style="background:${colorFor(n)}" aria-hidden="true">${esc(n.split(" ").map((w) => w[0]).slice(0, 2).join(""))}</span>`;
const lines = (t) => t.split("\n").map((s) => s.trim()).filter(Boolean);
const list = (a) => `<ul>${(a || []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
const options = (first, arr) => `<option value="">${first}</option>` + arr.map((x) => `<option>${esc(x)}</option>`).join("");
const stClass = (s) => (s === "Shortlisted" ? "good" : s === "Rejected" ? "bad" : "");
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
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove("show"), 3400);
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
    const [meta, b64] = r.data.split(","), bin = atob(b64), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    saveBlob(new Blob([arr], { type: (meta.match(/:(.*?);/) || [])[1] || "application/octet-stream" }), r.name);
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

const me = () => profile;
const mySaved = () => profile?.saved || [];
const openJobs = () => jobs.filter(isOpen);
const allCats = () => { const d = CATEGORIES.map((c) => c[0]); return [...d, ...[...new Set(jobs.map((j) => j.cat))].filter((c) => !d.includes(c)).sort()]; };
const catIcon = (n) => (CATEGORIES.find((c) => c[0] === n) || [0, "fa-tag"])[1];
const allLocs = () => [...new Set([...LOCATIONS, ...jobs.map((j) => j.loc)])];
const hasApplied = (id) => !!profile && apps.some((a) => a.userId === profile.id && a.jobId === id);
const myJobs = (u) => jobs.filter((j) => j.owner === u.id);
const myApps = (u) => apps.filter((a) => a.jobOwner === u.id);
const statusOf = (a) => a.status || "Pending";
const mapDocs = (snap) => new Map(snap.docs.map((d) => [d.id, { id: d.id, ...d.data() }]));

function rebuildJobs() { jobs = [...new Map([...jobMaps.open, ...jobMaps.own]).values()]; renderAll(); }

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
    unsubs.push(onSnapshot(collection(db, "jobs"), (s) => { jobMaps.own = mapDocs(s); rebuildJobs(); }, onErr));
    unsubs.push(onSnapshot(collection(db, "applications"), (s) => { apps = [...mapDocs(s).values()]; renderAll(); }, onErr));
    unsubs.push(onSnapshot(query(collection(db, "auditLogs"), orderBy("at", "desc"), limit(100)), (s) => { adminData.logs = s.docs.map((d) => ({ id: d.id, ...d.data() })); renderAll(); }, onErr));
    return;
  }
  // live updates to my own account (e.g. an admin approves my employer account)
  unsubs.push(onSnapshot(doc(db, "users", profile.id), (s) => { if (s.exists()) { profile = { ...profile, ...s.data(), id: profile.id }; renderAll(); } }, onErr));
  if (profile.role === "employer") {
    unsubs.push(onSnapshot(query(collection(db, "jobs"), where("owner", "==", profile.id)), (s) => { jobMaps.own = mapDocs(s); rebuildJobs(); }, onErr));
    unsubs.push(onSnapshot(query(collection(db, "applications"), where("jobOwner", "==", profile.id)), (s) => { apps = [...mapDocs(s).values()]; renderAll(); }, onErr));
  } else {
    unsubs.push(onSnapshot(query(collection(db, "applications"), where("userId", "==", profile.id)), (s) => { apps = [...mapDocs(s).values()]; renderAll(); }, onErr));
  }
}
function stopUserListeners() { unsubs.forEach((u) => u()); unsubs = []; jobMaps.own = new Map(); apps = []; adminData = { users: [], logs: [] }; }

/* Called whenever the signed-in user changes (idempotent per user) */
function onUser(user) {
  if (!user) {
    userPromiseUid = null; userPromise = null; profile = null; myResume = null; stopUserListeners();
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
      let snap = null;
      try { snap = await getDoc(doc(db, "users", user.uid)); } catch (e) { console.warn("Profile read failed:", e.code); if (!isAdm) throw e; }
      if (isAdm) {
        const nm = snap && snap.exists() ? snap.data().name : "";
        profile = { id: user.uid, role: "admin", name: nm || (user.email || "Admin").split("@")[0], email: user.email, saved: [] }; myResume = null;
        startUserListeners(); renderAll(); return;
      }
      if (!snap.exists()) {
        userPromiseUid = null; userError = "Account not found. Please sign up first.";
        await signOut(auth); return;
      }
      profile = { id: user.uid, saved: [], ...snap.data() };
      myResume = profile.role === "seeker" ? (await getDoc(doc(db, "resumes", user.uid))).data() || null : null;
      startUserListeners(); renderAll();
    } catch (e) {
      console.error(e); userPromiseUid = null; userError = "We couldn't sign you in right now. Please try again.";
    }
  })();
  return userPromise;
}

/* ========== PUBLIC SITE ========== */
let view = "site", selected = null;
const PAGE = 8; let visible = PAGE;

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
      <div class="job-top">${badge(j.company)}<div><h3>${esc(j.title)}</h3><small>${esc(j.company)}</small></div>
        <button class="save ${sv.includes(j.id) ? "on" : ""}" data-a="save" data-v="${j.id}" aria-label="Save job" aria-pressed="${sv.includes(j.id)}"><i class="fa-${sv.includes(j.id) ? "solid" : "regular"} fa-bookmark"></i></button></div>
      <div class="meta"><span><i class="fa-solid fa-location-dot"></i>${esc(j.loc)}</span><span><i class="fa-solid fa-clock"></i>${esc(j.type)}</span><span><i class="fa-solid fa-peso-sign"></i>${salary(j)}</span>${j.exp && j.exp !== "Any level" ? `<span><i class="fa-solid fa-layer-group"></i>${esc(j.exp)}</span>` : ""}</div>
      <p>${esc(j.desc)}</p>
      <div class="job-foot">${Date.now() - j.at < 2 * 864e5 ? `<span class="pill new">New</span>` : ""}<span class="pill">${esc(j.cat)}</span>${hasApplied(j.id) ? `<button class="btn sm" disabled>Applied ✓</button>` : `<button class="btn sm" data-a="apply" data-v="${j.id}">Apply Now</button>`}<span class="date">${ago(j.at)}</span></div>
    </article>`).join("");
  const empty = $("#empty"), total = openJobs().length;
  empty.hidden = items.length > 0;
  if (!items.length) empty.innerHTML = !jobsLoaded ? emptyState("fa-solid fa-spinner fa-spin", "Loading jobs", "One moment…")
    : total ? emptyState("fa-face-frown", "No jobs match your search", "Try different keywords or clear a filter.")
    : emptyState("fa-folder-open", "No jobs posted yet", "JobConnect is brand new. Employers can post the first job in a minute.", `<button class="btn" data-a="post">Post a Job</button>`);
  $("#count").textContent = items.length ? `Showing ${shown.length} of ${items.length} job${items.length > 1 ? "s" : ""}` : "";
  const more = $("#more"); more.hidden = items.length <= shown.length; more.textContent = `Load more jobs (${items.length - shown.length} left)`;
  renderPanel(items.length > 0); renderChips();
}

function renderChips() {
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
    <div class="job-top">${badge(j.company)}<div><h3 ${dlg ? 'id="dTitle"' : ""}>${esc(j.title)}</h3><small class="muted">${esc(j.company)} · ${esc(j.loc)}</small></div></div>
    <div class="meta"><span><i class="fa-solid fa-clock"></i>${esc(j.type)}</span><span><i class="fa-solid fa-peso-sign"></i>${salary(j)}</span><span><i class="fa-solid fa-calendar"></i>${ago(j.at)}</span>${j.exp ? `<span><i class="fa-solid fa-layer-group"></i>${esc(j.exp)}</span>` : ""}${j.deadline ? `<span><i class="fa-solid fa-hourglass-half"></i>Apply by ${fmtDate(j.deadline)}</span>` : ""}</div>
    <span class="pill">${esc(j.cat)}</span><p class="muted">${esc(j.desc)}</p>
    <h4>Responsibilities</h4>${list(j.resp)}<h4>Qualifications and requirements</h4>${list(j.qual)}<h4>Benefits</h4>${list(j.ben)}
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
  const names = [...new Set(openJobs().map((j) => j.company))];
  $("#compList").innerHTML = names.map((n) => {
    const mine = openJobs().filter((j) => j.company === n);
    return `<article class="card comp">${badge(n)}<div><h3>${esc(n)}</h3><small>${esc(mine[0].cat)}</small></div>
      <span class="pill">${mine.length} open position${mine.length > 1 ? "s" : ""}</span>
      <button class="btn ghost sm" data-a="company" data-v="${esc(n)}">View Jobs</button></article>`;
  }).join("");
  $("#compEmpty").hidden = names.length > 0;
}

function renderFilters() {
  const keep = (s, html) => { const v = s.value; s.innerHTML = html; s.value = [...s.options].some((o) => o.value === v) ? v : ""; };
  keep($("#fCat"), options("All categories", allCats()));
  const cnt = (n) => openJobs().filter((j) => locMatches(j.loc, n)).length;
  const grp = (label, arr) => `<optgroup label="${label}">${arr.map((n) => `<option value="${esc(n)}">${esc(cebuLabel(n))}${cnt(n) ? ` (${cnt(n)})` : ""}</option>`).join("")}</optgroup>`;
  const other = [...new Set(openJobs().map((j) => j.loc))].filter((l) => !CEBU_PLACES.some((n) => locMatches(l, n))).sort();
  keep($("#fLoc"), `<option value="">All locations</option>${grp("Cebu – Cities", CEBU_CITIES)}${grp("Cebu – Municipalities", CEBU_MUNICIPALITIES)}${other.length ? `<optgroup label="Elsewhere">${other.map((l) => `<option value="${esc(l)}">${esc(l)}</option>`).join("")}</optgroup>` : ""}`);
  $("#catData").innerHTML = allCats().map((c) => `<option value="${esc(c)}">`).join("");
  $("#locList").innerHTML = allLocs().map((l) => `<option value="${esc(l)}">`).join("");
}

function renderAuth() {
  const u = me();
  $("#authArea").innerHTML = u
    ? `<span class="who"><i class="fa-${u.role === "admin" ? "solid fa-user-shield" : "regular fa-circle-user"}"></i> ${esc(u.role === "employer" ? u.company : u.role === "admin" ? "Admin" : u.name)}</span>
       <button class="btn ghost sm" data-a="dash">${u.role === "admin" ? "Admin Console" : "Dashboard"}</button><button class="btn sm" data-a="logout">Log out</button>`
    : `<button class="btn ghost" data-a="auth" data-v="login">Login</button><button class="btn" data-a="auth" data-v="signup">Sign Up</button>`;
}

function renderAll() {
  renderStatic(); renderHeroStats(); renderFilters(); renderAuth(); applyFilters();
  if (view === "dash" && !document.activeElement?.closest?.("#dashMain input, #dashMain textarea")) renderDash();
}

function applyFilters() {
  const q = $("#q").value.trim().toLowerCase(), loc = $("#loc").value.trim().toLowerCase();
  const cat = $("#fCat").value, type = $("#fType").value, fLoc = $("#fLoc").value, so = $("#fSort").value;
  const [lo, hi] = $("#fSal").value ? $("#fSal").value.split("-").map(Number) : [0, Infinity];
  renderJobs(openJobs().filter((j) =>
    (!q || [j.title, j.company, j.desc, j.cat].join(" ").toLowerCase().includes(q)) &&
    (!loc || j.loc.toLowerCase().includes(loc)) && (!cat || j.cat === cat) &&
    (!type || j.type === type) && (!fLoc || locMatches(j.loc, fLoc)) && j.max > lo && j.min < hi
  ).sort((a, b) => (so === "hi" ? b.max - a.max : so === "lo" ? a.min - b.min : b.at - a.at)));
}
function refilter() { visible = PAGE; applyFilters(); }
function resetFilters() { visible = PAGE; $("#searchForm").reset(); $$(".filters select").forEach((s) => (s.value = "")); applyFilters(); }
const go = () => $("#jobs").scrollIntoView();

/* ========== DASHBOARD ========== */
let tab = "overview", appF = { job: "", status: "", q: "" };
const TABS = {
  admin: [["overview", "fa-gauge", "Overview"], ["employers", "fa-building-circle-check", "Employers"], ["jobs", "fa-briefcase", "Jobs"], ["seekers", "fa-users", "Job Seekers"], ["activity", "fa-clock-rotate-left", "Activity"], ["settings", "fa-sliders", "Settings"]],
  employer: [["overview", "fa-gauge", "Overview"], ["jobs", "fa-briefcase", "My Jobs"], ["applicants", "fa-users", "Applicants"]],
  seeker: [["overview", "fa-gauge", "Overview"], ["applications", "fa-paper-plane", "Applications"], ["saved", "fa-bookmark", "Saved Jobs"], ["resume", "fa-file-lines", "Resume"]],
};
const stat = (n, label) => `<div class="stat"><b>${n}</b><span>${label}</span></div>`;

function resumeLinks(a) {
  const out = [];
  if (a.hasResume) out.push(`<button class="link" data-a="dlresume" data-v="${a.id}"><i class="fa-regular fa-file"></i> ${esc(a.resumeName || "Resume")}</button>`);
  if (a.rlink && /^https?:\/\//i.test(a.rlink)) out.push(`<a href="${esc(a.rlink)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-link"></i> Resume link</a>`);
  return out.length ? out.join(" · ") : `<span class="muted">No resume provided</span>`;
}

function appCard(a) {
  const st = statusOf(a);
  return `<article class="card appl">
    <div class="between"><div><h3>${esc(a.name)}</h3><small class="muted">Applied for <b>${esc(a.title)}</b> · ${ago(a.at)}</small></div><span class="pill ${stClass(st)}">${st}</span></div>
    <div class="meta"><span><i class="fa-solid fa-envelope"></i><a href="mailto:${esc(a.email)}">${esc(a.email)}</a></span><span><i class="fa-solid fa-phone"></i><a href="tel:${esc(a.phone)}">${esc(a.phone)}</a></span></div>
    ${a.note ? `<p class="muted">“${esc(a.note)}”</p>` : ""}
    <div class="between"><span>${resumeLinks(a)}</span><div class="acts">
      ${[["Shortlisted", "Shortlist"], ["Rejected", "Reject"], ["Pending", "Reset"]].map(([s, l]) => `<button class="btn ${s === "Shortlisted" ? "" : "ghost"} sm" data-a="appstatus" data-v="${a.id}:${s}" ${s === st ? "disabled" : ""}>${l}</button>`).join("")}</div></div>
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
      return acctBanner(u) + `<div class="stats">${stat(mj.filter(isOpen).length, "Open jobs")}${stat(mj.filter((j) => !isOpen(j)).length, "Closed jobs")}${stat(ma.length, "Total applicants")}${stat(ma.filter((a) => statusOf(a) === "Pending").length, "Awaiting review")}${stat(ma.filter((a) => statusOf(a) === "Shortlisted").length, "Shortlisted")}</div>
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
        <select data-f="status" aria-label="Filter by status"><option value="">All statuses</option>${["Pending", "Shortlisted", "Rejected"].map((s) => `<option ${appF.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>
        <input data-f="q" type="search" placeholder="Search name or email" value="${esc(appF.q)}" aria-label="Search applicants"></div><div id="appList" class="dash-main"></div>`;
    },
  },
  seeker: {
    overview(u) {
      const mine = apps.filter((a) => a.userId === u.id);
      return acctBanner(u) + `<div class="stats">${stat(mine.length, "Applications")}${stat(mine.filter((a) => statusOf(a) === "Shortlisted").length, "Shortlisted")}${stat(mySaved().length, "Saved jobs")}${stat(myResume ? "Yes" : "No", "Resume saved")}</div>
        <div class="box"><h3>Ready for your next role?</h3><p class="muted">Browse the latest jobs, save the ones you like and apply in a few taps. A resume is optional.</p><div class="acts"><button class="btn" data-a="findjobs">Find Jobs</button></div></div>`;
    },
    applications(u) {
      const mine = apps.filter((a) => a.userId === u.id).sort((a, b) => b.at - a.at);
      return `<h3>My Applications (${mine.length})</h3>` + (mine.length ? mine.map((a) => {
        const j = jobs.find((x) => x.id === a.jobId), st = statusOf(a);
        return `<article class="card jobrow"><div class="between"><div><h3>${esc(a.title)}</h3><small class="muted">${esc(a.company)} · applied ${ago(a.at)}</small></div>
          <span class="pill ${stClass(st)}">${st}</span></div>${!j ? `<span class="pill gray">Job no longer available</span>` : !isOpen(j) ? `<span class="pill gray">Job closed</span>` : ""}
          <div class="acts">${j ? `<button class="btn ghost sm" data-a="details" data-v="${j.id}">View job</button>` : ""}<button class="btn ghost sm" data-a="withdraw" data-v="${a.id}">Withdraw</button></div></article>`;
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
        : `<p class="muted">No resume saved yet. It is optional, but employers like to see one.</p><div class="acts"><button class="btn sm" data-a="pickprofile"><i class="fa-solid fa-upload"></i> Upload resume</button></div>`}
        <input type="file" id="resumeUp" class="sr" accept="${ACCEPT}" tabindex="-1"><small class="muted">PDF, Word, JPG or PNG, up to ${MAX_KB} KB. Your saved resume is attached to new applications automatically.</small></div>`;
    },
  },
};

/* ---------- Admin console ---------- */
let adminF = { q: "", status: "" };
const ST = { approved: "good", active: "good", pending: "new", rejected: "bad", suspended: "bad", open: "good", blocked: "bad" };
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
    const byStatus = ["Pending", "Shortlisted", "Rejected"].map((s) => [s, apps.filter((a) => statusOf(a) === s).length]);
    return `<div class="stats">${stat(pend.length, "Pending employers")}${stat(emps.filter((e) => acctStatus(e) === "approved").length, "Approved employers")}${stat(us.filter((u) => u.role === "seeker" && u.id !== profile.id).length, "Job seekers")}${stat(oj.length, "Open jobs")}${stat(apps.length, "Applications")}${stat(jobs.filter((j) => j.status === "blocked").length, "Removed jobs")}</div>
      <div class="box">${pend.length ? `<h3>Needs your attention (${pend.length})</h3>${pend.slice(0, 5).map(empCard).join("")}<div class="acts"><button class="btn ghost sm" data-a="tab" data-v="employers">View all employers</button></div>` : `<h3>All caught up</h3><p class="muted">No employers are waiting for approval.</p>`}</div>
      <div class="box"><h3>Open jobs by category</h3>${cats.length ? cats.map(([c, n]) => `<div class="barrow"><span>${esc(c)}</span><div class="barwrap"><i style="width:${Math.round((n / max) * 100)}%"></i></div><b>${n}</b></div>`).join("") : `<p class="muted">No open jobs yet.</p>`}</div>
      <div class="box"><h3>Applications by status</h3><div class="acts">${byStatus.map(([s, n]) => `<span class="pill ${stClass(s)}">${s}: ${n}</span>`).join("")}</div></div>
      <div class="box"><h3>Latest activity</h3>${logList(adminData.logs.slice(0, 5))}</div>`;
  },
  employers() { return `<h3>Employers</h3>${filterChips(["", "pending", "approved", "rejected", "suspended"])}`; },
  jobs() { return `<h3>All jobs</h3>${filterChips(["", "open", "unposted", "expired", "blocked"])}`; },
  seekers() { return `<h3>Job seekers</h3><div class="bar"><input data-af="q" type="search" placeholder="Search name or email" value="${esc(adminF.q)}" aria-label="Search"></div><div id="admList" class="dash-main"></div>`; },
  activity() { return `<h3>Activity log</h3><div class="box">${logList(adminData.logs)}</div>`; },
  settings() {
    return `<h3>Site settings</h3><div class="box"><h3>Announcement banner</h3><p class="muted">Shown at the top of the site for every visitor. Visitors can dismiss it.</p>
      <textarea id="annText" rows="3" maxlength="240" placeholder="e.g. Scheduled maintenance on Sunday, 10 PM">${esc(siteSettings.text)}</textarea>
      <label class="check"><input type="checkbox" id="annOn" ${siteSettings.active ? "checked" : ""}> Show the banner</label>
      <div class="acts"><button class="btn sm" data-a="annsave">Save announcement</button></div></div>
      <div class="box"><h3>Your account</h3><p class="muted">${esc(profile.name)} · ${esc(profile.email)}</p></div>`;
  },
};
const logList = (rows) => rows.length ? `<ul class="log">${rows.map((l) => `<li><b>${esc(l.adminName)}</b> ${esc(l.action)}<small class="muted">${new Date(l.at).toLocaleString("en-PH")}</small></li>`).join("")}</ul>` : `<p class="muted">No activity yet.</p>`;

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
  const label = u.role === "employer" ? u.company : u.name, needsReason = status === "rejected" || status === "suspended";
  const verb = { approved: u.status === "suspended" ? "Reinstate" : "Approve", rejected: "Reject", suspended: "Suspend", active: "Reactivate" }[status];
  let note = "";
  if (needsReason) {
    if (!(await ask(`${verb} ${label}?`, status === "rejected" ? "They won't be able to post jobs. Add a reason they will see." : "They will be blocked, and their open jobs are hidden. Add a reason they will see.", verb, true))) return;
    note = $("#cReason").value.trim();
  }
  const ok = await attempt(async () => {
    const batch = writeBatch(db);
    batch.update(doc(db, "users", uid), { status, note, reviewedAt: Date.now(), reviewedBy: profile.id });
    if (u.role === "employer" && status === "suspended") jobs.filter((j) => j.owner === uid && j.status === "open").forEach((j) => batch.update(doc(db, "jobs", j.id), { status: "blocked", blockedBy: "suspension", prevStatus: "open" }));
    if (u.role === "employer" && status === "approved") jobs.filter((j) => j.owner === uid && j.status === "blocked" && j.blockedBy === "suspension").forEach((j) => batch.update(doc(db, "jobs", j.id), { status: j.prevStatus || "open", blockedBy: "", prevStatus: "" }));
    await batch.commit();
  }, "Couldn't update the account.");
  if (ok) { logAction(`${{ approved: "approved", rejected: "rejected", suspended: "suspended", active: "reactivated" }[status]} ${u.role} “${label}”`, uid); toast(`${label}: ${status}.`); }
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
  const bd = (k) => (u.role === "employer" && k === "applicants" ? myApps(u).length : u.role === "admin" && k === "employers" ? pendingEmployers().length : 0);
  $("#dashHead").innerHTML = `<h2>${esc(u.role === "employer" ? u.company : u.name)}</h2><p class="muted">${{ employer: "Employer", seeker: "Job seeker", admin: "Administrator" }[u.role]}<span class="hide-sm"> · ${esc(u.email)}</span></p>`;
  $("#dashNav").innerHTML = tabs.map(([k, i, l]) => `<button data-a="tab" data-v="${k}" class="${k === tab ? "on" : ""}" aria-current="${k === tab}"><i class="fa-solid ${i}"></i> ${l}${bd(k) ? ` <span class="pill ${u.role === "admin" ? "new" : ""}">${bd(k)}</span>` : ""}</button>`).join("");
  $("#dashMain").innerHTML = DASH[u.role][tab](u);
  if (tab === "applicants") renderAppList();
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
    apps.filter((a) => a.jobId === id).forEach((a) => { batch.delete(doc(db, "applications", a.id, "files", "resume")); batch.delete(doc(db, "applications", a.id)); });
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
    batch.delete(doc(db, "applications", id, "files", "resume")); batch.delete(doc(db, "applications", id));
    await batch.commit();
  }, "Couldn't withdraw the application.");
  if (ok) toast("Application withdrawn.");
}
async function removeResume() {
  if (!(await ask("Remove saved resume?", "New applications will be sent without it.", "Remove"))) return;
  if (await attempt(() => deleteDoc(doc(db, "resumes", profile.id)))) { myResume = null; renderDash(); }
}
async function downloadApplicantResume(appId) {
  if (!(await attempt(async () => {
    const snap = await getDoc(doc(db, "applications", appId, "files", "resume"));
    snap.exists() ? downloadFile(snap.data()) : toast("This applicant didn't attach a resume file.");
  }, "Couldn't download the resume."))) return;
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
  currentJob = j; pendingResume = null;
  const f = $("#applyForm"); f.innerHTML = applyHTML; clearErrors(f);
  f.elements.name.value = u.name; f.elements.email.value = u.email;
  $("#resNote").textContent = myResume ? `Saved resume: ${myResume.name}. It will be attached unless you upload another.` : `PDF, Word, JPG or PNG, up to ${MAX_KB} KB. A resume is optional.`;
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
  if (st !== "approved") return toast(st === "pending" ? "Your employer account is awaiting admin approval. You can post jobs once it is approved." : st === "rejected" ? "Your employer account wasn't approved. See your dashboard for details." : "Your account is suspended. Please contact support.");
  const f = $("#postForm"), x = f.elements; f.reset(); clearErrors(f); x.deadline.min = todayStr();
  const j = typeof id === "string" ? jobs.find((k) => k.id === id && k.owner === u.id) : null;
  editingId = j ? j.id : null;
  $("#pTitle").textContent = j ? "Edit Job" : "Post a Job"; $("#postBtn").textContent = j ? "Save Changes" : "Publish Job";
  if (j) [["title", j.title], ["cat", j.cat], ["type", j.type], ["loc", j.loc], ["min", j.min], ["max", j.max], ["desc", j.desc],
    ["resp", j.resp.join("\n")], ["qual", j.qual.join("\n")], ["ben", j.ben.join("\n")], ["exp", j.exp || "Any level"], ["deadline", j.deadline || ""]].forEach(([k, v]) => (x[k].value = v));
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
  $("#authErr").textContent = "";
}
function openAuth(mode, role) { const f = $("#authForm"); f.reset(); clearErrors(f); setMode(mode, role); $("#authDlg").showModal(); }

async function submitAuth(e) {
  e.preventDefault();
  const f = e.target, v = (n) => f.elements[n].value.trim(), err = $("#authErr");
  if (!validate(f)) return;
  if (!READY) return (err.textContent = notReadyMsg());
  const btn = $("#authBtn"), label = btn.textContent;
  btn.disabled = true; btn.textContent = "Please wait…"; err.textContent = "";
  const email = v("email").toLowerCase(), pw = f.elements.pw.value;
  let cred = null, docSaved = false;
  try {
    if (authMode === "login") {
      await signInWithEmailAndPassword(auth, email, pw);
      await onUser(auth.currentUser);
    } else {
      const role = f.elements.role.value; signingUp = true;
      cred = await createUserWithEmailAndPassword(auth, email, pw);
      await setDoc(doc(db, "users", cred.user.uid), { role, name: v("name"), company: role === "employer" ? v("company") : "", email, saved: [], createdAt: Date.now(), status: role === "employer" ? "pending" : "active" });
      docSaved = true; signingUp = false; await onUser(cred.user);
    }
    if (!profile) throw Object.assign(new Error("no profile"), { code: "app/no-profile" });
    $("#authDlg").close();
    if (profile?.role === "admin") { tab = "overview"; showView("dash"); }
    toast(profile?.role === "employer" && acctStatus() === "pending" ? "Account created. Our team will review your employer account shortly." : `Welcome, ${profile?.name || ""}!`);
    const next = pending; pending = null;
    if (next && !(next === openPost && profile?.role !== "employer")) next();
  } catch (ex) { signingUp = false; console.error(ex); if (cred && !docSaved) cred.user.delete().catch(() => {}); err.textContent = ex.code === "app/no-profile" ? userError : authMessage(ex); }
  finally { btn.disabled = false; btn.textContent = label; }
}

async function forgotPassword() {
  const f = $("#authForm"), email = f.elements.email.value.trim(), err = $("#authErr");
  if (!email) { err.textContent = "Type your email above first."; return f.elements.email.focus(); }
  if (!READY) return (err.textContent = notReadyMsg());
  try { await sendPasswordResetEmail(auth, email); err.textContent = ""; toast("If that email has an account, a reset link is on its way."); }
  catch (ex) { err.textContent = authMessage(ex); }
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
  if (!validate(f)) return;
  const btn = $("button[type=submit]", f); btn.disabled = true; btn.textContent = "Submitting…";
  const file = pendingResume || myResume, id = `${currentJob.id}_${u.id}`;
  const ok = await attempt(async () => {
    const batch = writeBatch(db);
    batch.set(doc(db, "applications", id), { jobId: currentJob.id, jobOwner: currentJob.owner, userId: u.id, title: currentJob.title, company: currentJob.company,
      name: x.name.value.trim(), email: x.email.value.trim(), phone: x.phone.value.trim(), note: x.note.value.trim(), rlink: x.rlink.value.trim(),
      hasResume: !!file, resumeName: file ? file.name : "", status: "Pending", at: Date.now() });
    if (file) batch.set(doc(db, "applications", id, "files", "resume"), { name: file.name, data: file.data });
    await batch.commit();
  }, "Couldn't submit your application. Check your connection and try again.");
  if (!ok) { btn.disabled = false; btn.textContent = "Submit Application"; return; }
  if (pendingResume) { setDoc(doc(db, "resumes", u.id), pendingResume).then(() => (myResume = pendingResume)).catch(() => {}); }
  f.innerHTML = `<div class="ok"><i class="fa-solid fa-circle-check"></i><h3>Application submitted</h3>
    <p class="muted">Thanks, ${esc(u.name)}. Your application for ${esc(currentJob.title)} at ${esc(currentJob.company)} has been sent.</p></div>
    <button type="button" class="btn" data-a="close">Close</button>`;
}

async function submitPost(e) {
  e.preventDefault();
  const f = e.target, x = f.elements, u = me();
  if (!u || u.role !== "employer") return $("#postDlg").close();
  if (!validate(f)) return;
  if (+x.min.value > +x.max.value) { x.max.classList.add("bad"); x.max.parentElement.querySelector(".err").textContent = "Maximum must be higher than minimum."; return x.max.focus(); }
  if (x.deadline.value && x.deadline.value < todayStr()) { x.deadline.classList.add("bad"); x.deadline.parentElement.querySelector(".err").textContent = "Choose today or a later date."; return x.deadline.focus(); }
  const canon = (v, arr) => { v = v.trim().replace(/\s+/g, " "); return arr.find((c) => c.toLowerCase() === v.toLowerCase()) || v; };
  const data = { title: x.title.value.trim(), cat: canon(x.cat.value, allCats()), type: x.type.value, loc: canon(x.loc.value, allLocs()),
    min: +x.min.value, max: +x.max.value, desc: x.desc.value.trim(), resp: lines(x.resp.value), qual: lines(x.qual.value), ben: lines(x.ben.value), exp: x.exp.value, deadline: x.deadline.value };
  const old = editingId && jobs.find((j) => j.id === editingId && j.owner === u.id);
  const btn = $("#postBtn"), label = btn.textContent; btn.disabled = true; btn.textContent = "Saving…";
  const ok = await attempt(() => old ? updateDoc(doc(db, "jobs", old.id), data)
    : addDoc(collection(db, "jobs"), { ...data, owner: u.id, company: u.company, status: "open", at: Date.now() }), "Couldn't save the job.");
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

/* ========== INIT ========== */
const ACTIONS = {
  details: (v) => showDetails(v), apply: (v) => openApply(v), save: (v) => toggleSave(v), post: openPost, logout,
  dash: () => { if (!me()) return openAuth("login"); tab = "overview"; showView("dash"); },
  tab: (v) => { tab = v; adminF = { q: "", status: "" }; renderDash(); }, mode: (v) => setMode(v), close: (v, t) => t.closest("dialog").close(),
  auth: (v, t) => openAuth(v, t.dataset.role), findjobs: () => { showView("site"); go(); }, forgot: forgotPassword,
  cat: (v) => { showView("site"); resetFilters(); $("#fCat").value = v; applyFilters(); go(); },
  company: (v) => { showView("site"); resetFilters(); $("#q").value = v; applyFilters(); go(); },
  editjob: (v) => openPost(v), closejob: (v) => setJobStatus(v, false), reopen: (v) => setJobStatus(v, true), deljob: (v) => delJob(v),
  jobapps: (v) => { appF = { job: v, status: "", q: "" }; tab = "applicants"; renderDash(); },
  appstatus: setAppStatus, withdraw: (v) => withdraw(v),
  pickresume: () => $("#resFile").click(), pickprofile: () => $("#resumeUp").click(),
  clearpick: () => { pendingResume = null; $("#resName").textContent = "No file chosen"; $("#resClear").hidden = true; },
  dlresume: (v) => downloadApplicantResume(v), dlmine: () => downloadFile(myResume), rmresume: removeResume,
  theme: toggleTheme, share: (v) => shareJob(v), top: () => scrollTo({ top: 0, behavior: "smooth" }),
  chip: (v) => { $("#" + v).value = ""; refilter(); }, clearall: resetFilters,
  more: () => { visible += PAGE; applyFilters(); }, filters: () => $("#filtersBar").classList.toggle("open"),
  empapprove: (v) => setAcctStatus(v, "approved"), empreject: (v) => setAcctStatus(v, "rejected"), empsuspend: (v) => setAcctStatus(v, "suspended"),
  usersuspend: (v) => setAcctStatus(v, "suspended"), userreactivate: (v) => setAcctStatus(v, "active"),
  jobtakedown: (v) => setJobBlocked(v, true), jobrestore: (v) => setJobBlocked(v, false), annsave: saveAnnouncement,
  afilter: (v) => { const [k, val] = v.split(":"); adminF[k] = val; renderDash(); },
  dismissann: () => { try { sessionStorage.setItem("jc_ann", siteSettings.text); } catch { /* private mode */ } $("#announce").hidden = true; },
};

function init() {
  applyHTML = $("#applyForm").innerHTML;
  applyTheme(document.documentElement.dataset.theme || "light", false);
  renderAll();
  addEventListener("scroll", () => { $("#toTop").hidden = scrollY < 600; }, { passive: true });
  ["#q", "#loc"].forEach((id) => $(id).addEventListener("input", debounce(refilter, 200)));

  $("#searchForm").addEventListener("submit", (e) => { e.preventDefault(); refilter(); go(); });
  $$(".filters select").forEach((s) => s.addEventListener("change", refilter));
  $("#reset").addEventListener("click", resetFilters);
  matchMedia("(min-width:900px)").addEventListener("change", applyFilters);

  document.addEventListener("click", (e) => {
    if (view === "dash" && e.target.closest("#menu a, .logo, .foot a[href^='#']")) showView("site");
    const t = e.target.closest("[data-a]");
    if (t) ACTIONS[t.dataset.a]?.(t.dataset.v, t);
    $("#menu").classList.remove("open"); $("#burger").setAttribute("aria-expanded", "false");
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "resFile") pickResume(t, "apply");
    else if (t.id === "resumeUp") pickResume(t, "profile");
    else if (t.dataset.f) { appF[t.dataset.f] = t.value; renderAppList(); }
  });
  document.addEventListener("input", (e) => {
    if (e.target.dataset.f === "q") { appF.q = e.target.value; renderAppList(); }
    else if (e.target.dataset.af === "q") { adminF.q = e.target.value; renderAdminList(); }
  });

  $$("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));
  $("#authDlg").addEventListener("close", () => { pending = null; });
  $("#applyForm").addEventListener("submit", submitApplication);
  $("#authForm").addEventListener("submit", submitAuth);
  $("#postForm").addEventListener("submit", submitPost);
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
    onAuthStateChanged(auth, (u) => { if (!signingUp) onUser(u); });
  }).catch((err) => { console.error(err); showSetup(); });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
