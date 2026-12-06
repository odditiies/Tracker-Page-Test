// =========================================================
// CONFIGURATION (Replace before final public launch)
// =========================================================
const CONFIG = {
  // Set to true during GitHub Pages staging test; set to false when real API is live
  USE_MOCK_MODE: true,
  // Your future backend JSON endpoint (must return CORS headers)
  STATUS_API_URL: "https://api.yourdomain.com/status.json",
  POLL_INTERVAL_MS: 3000,
  FREE_DELAY_SECONDS: 10,
  KOFI_URL: "https://ko-fi.com/yourhandle"
};

// =========================================================
// STATE
// =========================================================
let currentAdminData = null;
let countdownTimer = null;
let currentJoinUrl = null;

// Saved user perks in browser storage (later sync via Discord OAuth / Ko-fi webhook)
function getPerks() {
  return {
    fastPass: localStorage.getItem("bp_fast_pass") === "true",
    adFreeVip: localStorage.getItem("bp_ad_free_vip") === "true"
  };
}

function setPerks({ fastPass, adFreeVip }) {
  if (typeof fastPass === "boolean") localStorage.setItem("bp_fast_pass", String(fastPass));
  if (typeof adFreeVip === "boolean") localStorage.setItem("bp_ad_free_vip", String(adFreeVip));
  applyPerkUI();
  if (currentAdminData && currentAdminData.active) {
    renderAdminState(currentAdminData);
  }
}

// =========================================================
// DOM ELEMENTS
// =========================================================
const statusCard = document.getElementById("statusCard");
const statusPill = document.getElementById("statusPill");
const lastUpdated = document.getElementById("lastUpdated");
const adminHeadline = document.getElementById("adminHeadline");
const adminSubtext = document.getElementById("adminSubtext");
const joinBtn = document.getElementById("joinBtn");
const unlockPrompt = document.getElementById("unlockPrompt");
const vipBadge = document.getElementById("vipBadge");
const leftAdRail = document.getElementById("leftAdRail");
const rightAdRail = document.getElementById("rightAdRail");
const mobileAnchorAd = document.getElementById("mobileAnchorAd");

// Modal elements
const modalBackdrop = document.getElementById("modalBackdrop");
const modalTitle = document.getElementById("modalTitle");
const modalBody = document.getElementById("modalBody");
const modalProgressArea = document.getElementById("modalProgressArea");
const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");
const kofiExternalLink = document.getElementById("kofiExternalLink");
const simulateKofiSuccessBtn = document.getElementById("simulateKofiSuccessBtn");

// =========================================================
// UI & PERK RENDERING
// =========================================================
function applyPerkUI() {
  const { fastPass, adFreeVip } = getPerks();

  if (fastPass || adFreeVip) {
    vipBadge.classList.remove("hidden");
    vipBadge.textContent = adFreeVip ? "☕ KO-FI VIP ACTIVE" : "⚡ FAST PASS ACTIVE";
    unlockPrompt.classList.add("hidden");
  } else {
    vipBadge.classList.add("hidden");
    unlockPrompt.classList.remove("hidden");
  }

  // Hide banner ads if user has Ko-fi VIP
  if (adFreeVip) {
    leftAdRail.classList.add("hidden");
    rightAdRail.classList.add("hidden");
    mobileAnchorAd.classList.add("hidden");
  } else {
    leftAdRail.classList.remove("hidden");
    rightAdRail.classList.remove("hidden");
    mobileAnchorAd.classList.remove("hidden");
  }
}

function clearCountdown() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

function renderAdminState(data) {
  clearCountdown();
  currentAdminData = data;
  lastUpdated.textContent = `Updated ${new Date().toLocaleTimeString()}`;

  if (!data || !data.active) {
    statusCard.classList.remove("live-alert");
    statusPill.className = "pill pill-idle";
    statusPill.textContent = "● SCANNING SERVERS";
    adminHeadline.textContent = "No Admin Currently In-Game";
    adminSubtext.textContent = "Monitoring Roblox event games every 3 seconds. Keep this tab open for live alerts.";
    joinBtn.disabled = true;
    joinBtn.textContent = "Waiting for Admin Sighting...";
    currentJoinUrl = null;
    return;
  }

  // Admin is LIVE
  statusCard.classList.add("live-alert");
  statusPill.className = "pill pill-live";
  statusPill.textContent = "🔴 LIVE ADMIN DETECTED";
  adminHeadline.textContent = `${data.adminName} joined ${data.gameName}!`;
  adminSubtext.textContent = data.note || "Free item or event activity detected — join before server fills.";
  currentJoinUrl = data.joinUrl;

  const { fastPass, adFreeVip } = getPerks();
  if (fastPass || adFreeVip) {
    enableJoinButton();
    return;
  }

  // Free user: start 10-second countdown from detection timestamp
  const detectedAt = data.detectedAt || Date.now();
  const unlockAt = detectedAt + CONFIG.FREE_DELAY_SECONDS * 1000;

  function tick() {
    const remainingMs = unlockAt - Date.now();
    if (remainingMs <= 0) {
      clearCountdown();
      enableJoinButton();
    } else {
      const secs = (remainingMs / 1000).toFixed(1);
      joinBtn.disabled = true;
      joinBtn.textContent = `🔒 Free Tier Unlocking in ${secs}s...`;
    }
  }

  tick();
  countdownTimer = setInterval(tick, 100);
}

function enableJoinButton() {
  joinBtn.disabled = false;
  joinBtn.textContent = "🚀 JOIN ADMIN SERVER NOW";
}

joinBtn.addEventListener("click", () => {
  if (!joinBtn.disabled && currentJoinUrl) {
    window.open(currentJoinUrl, "_blank", "noopener");
  }
});

// =========================================================
// REWARDED AD & KO-FI MODALS
// =========================================================
document.getElementById("watchAdUnlockBtn").addEventListener("click", () => {
  modalTitle.textContent = "Watch Rewarded Ad for Fast Pass";
  modalBody.textContent = "In production, your LootLabs or rewarded video modal opens here. Simulating a 5-second test unlock:";
  modalProgressArea.classList.remove("hidden");
  kofiExternalLink.classList.add("hidden");
  simulateKofiSuccessBtn.classList.add("hidden");
  modalBackdrop.classList.remove("hidden");

  let elapsed = 0;
  const total = 5000;
  progressFill.style.width = "0%";

  const simInterval = setInterval(() => {
    elapsed += 250;
    const pct = Math.min(100, (elapsed / total) * 100);
    progressFill.style.width = `${pct}%`;
    const left = Math.max(0, Math.ceil((total - elapsed) / 1000));
    progressText.textContent = `Simulating rewarded ad: ${left}s remaining...`;

    if (elapsed >= total) {
      clearInterval(simInterval);
      setPerks({ fastPass: true });
      modalBackdrop.classList.add("hidden");
    }
  }, 250);
});

function openKofiModal() {
  modalTitle.textContent = "Support on Ko-fi — Ad-Free + Instant Access";
  modalBody.textContent = "Supporters automatically remove all banner ads and skip the 10-second join delay forever.";
  modalProgressArea.classList.add("hidden");
  kofiExternalLink.href = CONFIG.KOFI_URL;
  kofiExternalLink.classList.remove("hidden");
  simulateKofiSuccessBtn.classList.remove("hidden");
  modalBackdrop.classList.remove("hidden");
}

document.getElementById("openKofiBtn").addEventListener("click", openKofiModal);
document.getElementById("kofiUnlockBtn").addEventListener("click", openKofiModal);

simulateKofiSuccessBtn.addEventListener("click", () => {
  setPerks({ fastPass: true, adFreeVip: true });
  modalBackdrop.classList.add("hidden");
});

document.getElementById("closeModalBtn").addEventListener("click", () => {
  modalBackdrop.classList.add("hidden");
});

// =========================================================
// STAGING TEST CONTROLS & POLLING LOOP
// =========================================================
document.getElementById("simAdminJoinBtn").addEventListener("click", () => {
  renderAdminState({
    active: true,
    adminName: "Builderman",
    gameName: "Roblox Event Hub",
    note: "Admin spotted in public server — free UGC launcher active!",
    joinUrl: "https://www.roblox.com/games/start?placeId=1818",
    detectedAt: Date.now()
  });
});

document.getElementById("simAdminLeaveBtn").addEventListener("click", () => {
  renderAdminState({ active: false });
});

document.getElementById("resetPerksBtn").addEventListener("click", () => {
  setPerks({ fastPass: false, adFreeVip: false });
});

async function fetchLiveStatus() {
  if (CONFIG.USE_MOCK_MODE) return;
  try {
    const res = await fetch(CONFIG.STATUS_API_URL, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    renderAdminState(data);
  } catch (err) {
    console.warn("Tracker status fetch failed:", err);
  }
}

// Initialize
applyPerkUI();
renderAdminState({ active: false });
setInterval(fetchLiveStatus, CONFIG.POLL_INTERVAL_MS);
