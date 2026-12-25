const SUPABASE_URL = "https://aazlsduaxmyqwddhgkgt.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_8nfzHamXEcXQXNj0Nxic8Q_7gAjkpt_";
const SITE_URL = "https://ravikumarsingh8434723562-rgb.github.io/Akhiri-Pukar/";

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
const installBtn = document.getElementById("btn-install");

const reportForm = document.getElementById("report-form");
const reportTitleInput = document.getElementById("report-title");
const reportDescInput = document.getElementById("report-desc");
const reportFeedback = document.getElementById("report-feedback");
const reportsList = document.getElementById("reports-list");

let currentUser = null;
let deferredInstallPrompt = null;

function hideSplashScreen() {
  const splashNodes = document.querySelectorAll(
    "#splash, #splash-screen, #preloader, #loader, .splash, .splash-screen, .preloader, .loader"
  );
  splashNodes.forEach((el) => {
    el.style.display = "none";
    el.style.opacity = "0";
    el.style.pointerEvents = "none";
    el.classList.add("hidden", "is-hidden", "fade-out");
  });
}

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
  hideSplashScreen();

  if (authPanel) {
    authPanel.style.display = "block";
    authPanel.hidden = false;
  }

  if (user) {
    if (loginForm) loginForm.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "inline-block";
    if (appContent) {
      appContent.style.display = "block";
      appContent.hidden = false;
    }
    setStatus(`Logged in as ${user.email}`);
    loadReports(user.id);
  } else {
    if (loginForm) {
      loginForm.style.display = "block";
      loginForm.hidden = false;
    }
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
  setStatus("Logging in...");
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
  setStatus("Creating account...");
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: SITE_URL },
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
  setStatus("Logging out...");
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
    await loginUser(emailInput?.value.trim() || "", passwordInput?.value || "");
  });
}

document.addEventListener("click", async (e) => {
  const target = e.target.closest("#btn-signup, #btn-logout, #btn-install");
  if (!target) return;

  if (target.id === "btn-signup") {
    e.preventDefault();
    const email = emailInput?.value.trim() || "";
    const password = passwordInput?.value || "";
    if (!email || !password) {
      setStatus("Email aur password dono bharo.", true);
      return;
    }
    await signupUser(email, password);
  } else if (target.id === "btn-logout") {
    e.preventDefault();
    await logoutUser();
  } else if (target.id === "btn-install") {
    e.preventDefault();
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    if (installBtn) installBtn.style.display = "none";
  }
});

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (installBtn) installBtn.style.display = "inline-block";
});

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

async function initAuth() {
  hideSplashScreen();
  setTimeout(hideSplashScreen, 1200);

  if (!sb) {
    toggleAuthenticatedUI(null);
    setStatus("Supabase SDK load nahi hua.", true);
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

window.addEventListener("DOMContentLoaded", hideSplashScreen);
window.addEventListener("load", hideSplashScreen);
initAuth();
