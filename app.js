const SUPABASE_URL = "https://aazlsduaxmyqwddhgkgt.supabase.co";[span_1](start_span)[span_1](end_span)[span_2](start_span)[span_2](end_span)
const SUPABASE_ANON_KEY = "sb_publishable_8nfzHamXEcXQXNj0Nxic8Q_7gAjkpt_";
const SITE_URL = "https://ravikumarsingh8434723562-rgb.github.io/Akhiri-Pukar/";[span_3](start_span)[span_3](end_span)[span_4](start_span)[span_4](end_span)

const sb =
  window.supabase && typeof window.supabase.createClient === "function"
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;

const authPanel = document.getElementById("auth-panel");
const appContent = document.getElementById("app-content");
const authStatus = document.getElementById("auth-status");
const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("auth-email");
const passwordInput = document.getElementById("auth-password");
const signupBtn = document.getElementById("btn-signup");
const logoutBtn = document.getElementById("btn-logout");

const reportForm = document.getElementById("report-form");
const reportTitleInput = document.getElementById("report-title");
const reportDescInput = document.getElementById("report-desc");
const reportFeedback = document.getElementById("report-feedback");
const reportsList = document.getElementById("reports-list");

let currentUser = null;
let deferredInstallPrompt = null;

function setStatus(message, isError = false) {
  if (!authStatus) return;
  authStatus.textContent = message;
  authStatus.style.color = isError ? "#ff6b6b" : "#d1fae5";
}

function setReportFeedback(message, isError = false) {
  if (!reportFeedback) return;
  reportFeedback.textContent = message;
  reportFeedback.style.color = isError ? "#ff6b6b" : "#d1fae5";
}

function setAuthButtonsDisabled(disabled) {
  const loginBtn = document.getElementById("btn-login");
  if (loginBtn) loginBtn.disabled = disabled;
  if (signupBtn) signupBtn.disabled = disabled;
  if (logoutBtn) logoutBtn.disabled = disabled;
}

function toggleAuthenticatedUI(user) {
  currentUser = user || null;

  if (authPanel) authPanel.style.display = "block";

  if (user) {
    if (loginForm) loginForm.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "inline-block";
    if (appContent) appContent.style.display = "block";
    setStatus(`Logged in as ${user.email}`);
    loadReports(user.id);
  } else {
    if (loginForm) loginForm.style.display = "block";
    if (logoutBtn) logoutBtn.style.display = "none";
    if (appContent) appContent.style.display = "none";
    if (reportsList) reportsList.innerHTML = "";
    setStatus("Please log in to continue.");
  }
}

async function loginUser(email, password) {
  if (!sb) {
    setStatus("Supabase SDK load nahi hua.", true);
    return null;
  }
  setAuthButtonsDisabled(true);
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  setAuthButtonsDisabled(false);

  if (error) {
    setStatus(`Login failed: ${error.message}`, true);
    return null;
  }
  return data.user;
}

async function signupUser(email, password) {
  if (!sb) {
    setStatus("Supabase SDK load nahi hua.", true);
    return null;
  }
  setAuthButtonsDisabled(true);
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: SITE_URL,
    },
  });
  setAuthButtonsDisabled(false);

  if (error) {
    setStatus(`Signup failed: ${error.message}`, true);
    return null;
  }
  setStatus("Signup successful. Email verification check karo (agar enabled hai).");
  return data.user;
}

async function logoutUser() {
  if (!sb) return;
  setAuthButtonsDisabled(true);
  const { error } = await sb.auth.signOut();
  setAuthButtonsDisabled(false);

  if (error) {
    setStatus(`Logout failed: ${error.message}`, true);
  }
}

function renderReports(rows) {
  if (!reportsList) return;
  reportsList.innerHTML = "";

  if (!rows || rows.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "Abhi koi report nahi hai.";
    reportsList.appendChild(empty);
    return;
  }

  for (const row of rows) {
    const li = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = row.title || "Untitled";
    const desc = document.createElement("p");
    desc.textContent = row.description || "";
    li.appendChild(title);
    li.appendChild(desc);
    reportsList.appendChild(li);
  }
}

async function loadReports(userId) {
  if (!sb || !userId) return;
  setReportFeedback("Loading reports...");

  const { data, error } = await sb
    .from("reports")
    .select("id, title, description, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    setReportFeedback(`Reports load nahi hue: ${error.message}`, true);
    return;
  }

  setReportFeedback("");
  renderReports(data);
}

async function submitReport(title, description) {
  if (!sb || !currentUser) {
    setReportFeedback("Pehle login karo.", true);
    return;
  }

  setReportFeedback("Submitting...");
  const { error } = await sb.from("reports").insert({
    user_id: currentUser.id,
    title,
    description,
  });

  if (error) {
    setReportFeedback(`Submit failed: ${error.message}`, true);
    return;
  }

  if (reportForm) reportForm.reset();
  setReportFeedback("Report save ho gayi.");
  await loadReports(currentUser.id);
}

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = emailInput?.value.trim() || "";
    const password = passwordInput?.value || "";
    setStatus("Logging in...");
    await loginUser(email, password);
  });
}

if (signupBtn) {
  signupBtn.addEventListener("click", async () => {
    const email = emailInput?.value.trim() || "";
    const password = passwordInput?.value || "";
    if (!email || !password) {
      setStatus("Email aur password dono bharo.", true);
      return;
    }
    setStatus("Creating account...");
    await signupUser(email, password);
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    setStatus("Logging out...");
    await logoutUser();
  });
}

if (reportForm) {
  reportForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = reportTitleInput?.value.trim() || "";
    const description = reportDescInput?.value.trim() || "";
    if (!title || !description) {
      setReportFeedback("Title aur details dono bharo.", true);
      return;
    }
    await submitReport(title, description);
  });
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  window.installAkhiriPukar = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
  };
});

async function initAuth() {
  if (!sb) {
    toggleAuthenticatedUI(null);
    setStatus("Supabase SDK load nahi hua — CDN ya sw.js check karo.", true);
    return;
  }

  try {
    const { data, error } = await sb.auth.getSession();
    if (error) {
      toggleAuthenticatedUI(null);
      setStatus(`Session error: ${error.message}`, true);
      return;
    }
    toggleAuthenticatedUI(data?.session?.user || null);

    sb.auth.onAuthStateChange((_event, session) => {
      toggleAuthenticatedUI(session?.user || null);
    });
  } catch (err) {
    toggleAuthenticatedUI(null);
    setStatus(`Auth init failed: ${err?.message || err}`, true);
  }
}

initAuth();
