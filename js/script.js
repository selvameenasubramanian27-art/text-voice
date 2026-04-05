const API_URL = "http://127.0.0.1:5000/api";

// --- DOM Elements & Global State ---
let synth = window.speechSynthesis;
let voices = [];
let currentTab = 'text';

// Speech Recognition Initialization
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';
}

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
  checkAuth();
  populateVoices();

  if (synth !== undefined) {
    synth.onvoiceschanged = populateVoices;
  }

  // Setup Event Listeners based on current page
  if (document.getElementById("loginForm")) {
    document.getElementById("loginForm").addEventListener("submit", handleLogin);
  }

  if (document.getElementById("signupForm")) {
    document.getElementById("signupForm").addEventListener("submit", handleSignup);
  }

  if (document.getElementById("logoutBtn")) {
    document.getElementById("logoutBtn").addEventListener("click", handleLogout);
  }

  if (document.getElementById("historyListContainer")) {
    fetchHistory();
  }

  setupTTSControls();
});

// --- Auth Functions ---
function checkAuth() {
  // Handle OAuth callback tokens in URL hash
  const hash = window.location.hash;
  if (hash && hash.includes("token=")) {
    const params = new URLSearchParams(hash.substring(1));
    const token = params.get("token");
    const email = params.get("email");
    const name = params.get("name") || email;
    const avatar = params.get("avatar");

    if (token) {
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify({ email, name, avatar }));
      window.location.hash = ""; // Clear hash for security
    }
  }

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  const isAuthPage = window.location.pathname.includes("login.html") ||
    window.location.pathname.includes("signup.html") ||
    window.location.pathname.endsWith("/") ||
    window.location.pathname.includes("landing.html");

  if (!token && !isAuthPage) {
    window.location.href = "login.html";
  } else if (token && isAuthPage) {
    window.location.href = "dashboard.html";
  }

  // Set User Profile Display
  if (user && document.getElementById("userEmailDisplay")) {
    document.getElementById("userEmailDisplay").innerText = user.name || user.email;
    const avatarImg = document.getElementById("userAvatarImage");
    const avatarText = document.getElementById("userAvatarText");

    if (user.avatar && avatarImg) {
      avatarImg.src = user.avatar;
      avatarImg.style.display = "block";
      if (avatarText) avatarText.style.display = "none";
    } else if (avatarText) {
      avatarText.innerText = (user.name || user.email).charAt(0).toUpperCase();
    }
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const errorMsg = document.getElementById("errorMsg");

  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (res.ok) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data));
      window.location.href = "dashboard.html";
    } else {
      errorMsg.innerText = data.message;
      errorMsg.style.display = "block";
    }
  } catch (err) {
    console.error("Login Error:", err);
    errorMsg.innerText = "Network error. Please try again. (" + err.message + ")";
    errorMsg.style.display = "block";
  }
}

async function handleSignup(e) {
  e.preventDefault();
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  const errorMsg = document.getElementById("errorMsg");

  if (password !== confirmPassword) {
    errorMsg.innerText = "Passwords do not match.";
    errorMsg.style.display = "block";
    return;
  }

  try {
    const res = await fetch(`${API_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (res.ok) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data));
      window.location.href = "dashboard.html";
    } else {
      errorMsg.innerText = data.message;
      errorMsg.style.display = "block";
    }
  } catch (err) {
    console.error("Signup Error:", err);
    errorMsg.innerText = "Network error. Please try again. (" + err.message + ")";
    errorMsg.style.display = "block";
  }
}

function handleLogout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
}


// --- Dashboard / TTS Functions ---

function switchTab(tabName) {
  currentTab = tabName;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

  const activeTab = Array.from(document.querySelectorAll('.tab')).find(t => t.innerText.toLowerCase().includes(tabName));
  if (activeTab) activeTab.classList.add('active');

  const targetTabContent = document.getElementById(`${tabName}Tab`);
  if (targetTabContent) targetTabContent.classList.add('active');

  if (tabName === 'text') {
    synth.cancel(); // Stop playing if switching tabs
    updateStatus('speakStatus', false);
  }
}

function updateStatus(elementId, isActive) {
  const el = document.getElementById(elementId);
  if (el) {
    if (isActive) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  }
}

function showLoader(show) {
  const loader = document.getElementById('loader');
  if (loader) loader.style.display = show ? 'flex' : 'none';
}

function showDashboardMessage(msg, isError = false) {
  const errEl = document.getElementById("dashboardErrorMsg");
  const succEl = document.getElementById("dashboardSuccessMsg");
  if (errEl && succEl) {
    if (isError) {
      errEl.innerText = msg;
      errEl.style.display = "block";
      succEl.innerText = "";
    } else {
      succEl.innerText = msg;
      errEl.style.display = "none";
      setTimeout(() => { succEl.innerText = ""; }, 3000);
    }
  }
}

// Populate Voice List
function populateVoices() {
  const voiceSelect = document.getElementById('voiceSelect');
  if (!voiceSelect) return;

  voices = synth.getVoices();
  voiceSelect.innerHTML = '';

  if (voices.length === 0) {
    console.log("No voices found yet, retrying in 100ms...");
    setTimeout(populateVoices, 100);
    return;
  }

  console.log(`Populated ${voices.length} voices.`);
  voices.forEach((voice, i) => {
    const option = document.createElement('option');
    option.textContent = `${voice.name} (${voice.lang})`;
    option.setAttribute('data-lang', voice.lang);
    option.setAttribute('data-name', voice.name);
    voiceSelect.appendChild(option);
  });
}

function setupTTSControls() {
  const playBtn = document.getElementById('playBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const resumeBtn = document.getElementById('resumeBtn');
  const stopBtn = document.getElementById('stopSpeakBtn');
  const rateInput = document.getElementById('rate');
  const pitchInput = document.getElementById('pitch');
  const volumeInput = document.getElementById('volume');
  const exportBtn = document.getElementById('exportBtn');
  const saveHistoryBtn = document.getElementById('saveHistoryBtn');

  if (rateInput) {
    rateInput.addEventListener('input', (e) => {
      document.getElementById('rateValue').innerText = e.target.value;
      if (synth.speaking) speakFn();
    });
  }

  if (pitchInput) {
    pitchInput.addEventListener('input', (e) => {
      document.getElementById('pitchValue').innerText = e.target.value;
      if (synth.speaking) speakFn();
    });
  }

  if (volumeInput) {
    volumeInput.addEventListener('input', (e) => {
      document.getElementById('volumeValue').innerText = e.target.value;
      if (synth.speaking) speakFn();
    });
  }

  if (playBtn) playBtn.addEventListener('click', speakFn);

  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      synth.pause();
      pauseBtn.style.display = 'none';
      resumeBtn.style.display = 'inline-flex';
    });
  }

  if (resumeBtn) {
    resumeBtn.addEventListener('click', () => {
      synth.resume();
      resumeBtn.style.display = 'none';
      pauseBtn.style.display = 'inline-flex';
      updateStatus('speakStatus', true);
    });
  }

  const stopSpeakBtn = document.getElementById('stopSpeakBtn');
  if (stopSpeakBtn) {
    stopSpeakBtn.addEventListener('click', () => {
      synth.cancel();
      updateStatus('speakStatus', false);
      if (pauseBtn && resumeBtn) {
        pauseBtn.style.display = 'inline-flex';
        resumeBtn.style.display = 'none';
      }
    });
  }

  // --- Voice Presets Logic ---
  const presetBtns = document.querySelectorAll('.preset-voice');
  presetBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const type = e.target.getAttribute('data-type');
      selectPresetVoice(type);
    });
  });

  // --- Speech Recognition Logic Setup ---
  const startListenBtn = document.getElementById('startListenBtn');
  const stopListenBtn = document.getElementById('stopListenBtn');
  const resetBtn = document.getElementById('resetBtn');
  const textInput = document.getElementById('textInput');

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (textInput) textInput.value = '';
    });
  }

  if (startListenBtn && stopListenBtn && recognition) {
    startListenBtn.addEventListener('click', () => {
      try {
        recognition.start();
        startListenBtn.style.display = 'none';
        stopListenBtn.style.display = 'inline-flex';
        updateStatus('listenStatus', true);
      } catch (e) {
        console.error("Recognition start error (might already be running)", e);
      }
    });

    stopListenBtn.addEventListener('click', () => {
      recognition.stop();
      stopListenBtn.style.display = 'none';
      startListenBtn.style.display = 'inline-flex';
      updateStatus('listenStatus', false);
    });

    recognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      if (finalTranscript !== '') {
        textInput.value += (textInput.value ? ' ' : '') + finalTranscript;
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error", event.error);
      stopListenBtn.style.display = 'none';
      startListenBtn.style.display = 'inline-flex';
      updateStatus('listenStatus', false);
      if (event.error === 'not-allowed') {
        showDashboardMessage("Microphone access denied. Please allow permissions.", true);
      }
    };

    recognition.onend = () => {
      stopListenBtn.style.display = 'none';
      startListenBtn.style.display = 'inline-flex';
      updateStatus('listenStatus', false);
    };
  } else if (startListenBtn) {
    startListenBtn.addEventListener('click', () => {
      showDashboardMessage("Speech Recognition is not supported in your browser (try Chrome/Edge).", true);
    });
  }

  if (saveHistoryBtn) {
    saveHistoryBtn.addEventListener('click', saveToHistory);
  }

  if (exportBtn) {
    exportBtn.addEventListener('click', exportAudio);
  }
}

function getActiveText() {
  if (currentTab === 'text') {
    return document.getElementById('textInput').value;
  } else {
    return document.getElementById('pdfTextInput').value;
  }
}

function selectPresetVoice(type) {
  if (!voices.length) return;

  const voiceSelect = document.getElementById('voiceSelect');
  const pitchInput = document.getElementById('pitch');
  const rateInput = document.getElementById('rate');

  // Best effort matching based on voice names
  let targetVoice = null;

  if (type === 'male') {
    targetVoice = voices.find(v => v.name.includes('Male') || v.name.includes('David') || v.name.includes('Mark') || v.name.includes('Guy')) || voices[0];
    pitchInput.value = 0.8;
    rateInput.value = 1.0;
  } else if (type === 'female') {
    targetVoice = voices.find(v => v.name.includes('Female') || v.name.includes('Zira') || v.name.includes('Serena') || v.name.includes('Aria')) || voices[0];
    pitchInput.value = 1.2;
    rateInput.value = 1.0;
  } else if (type === 'kid') {
    targetVoice = voices.find(v => v.name.includes('Female') || v.name.includes('Zira') || v.name.includes('Aria')) || voices[0];
    pitchInput.value = 1.8; // High pitch simulates kid
    rateInput.value = 1.2;  // Slightly faster
  }

  if (targetVoice) {
    for (let i = 0; i < voiceSelect.options.length; i++) {
      if (voiceSelect.options[i].getAttribute('data-name') === targetVoice.name) {
        voiceSelect.selectedIndex = i;
        break;
      }
    }
    document.getElementById('pitchValue').innerText = pitchInput.value;
    document.getElementById('rateValue').innerText = rateInput.value;
  }
}

function speakFn() {
  console.log("speakFn triggered. Current Tab:", currentTab);

  if (synth.speaking) {
    console.log("Already speaking, cancelling...");
    synth.cancel();
    // Small delay to ensure cancel is processed before new speak
    setTimeout(startSpeech, 50);
  } else {
    startSpeech();
  }
}

function startSpeech() {
  // Ensure voices are populated if they weren't before
  if (voices.length === 0) {
    voices = synth.getVoices();
  }

  const textToSpeak = getActiveText();
  console.log("Text to speak length:", textToSpeak.length);

  if (textToSpeak !== '') {
    const utterThis = new SpeechSynthesisUtterance(textToSpeak);

    utterThis.onstart = function () {
      updateStatus('speakStatus', true);
    }

    utterThis.onend = function (event) {
      updateStatus('speakStatus', false);
    };

    const voiceSelectEl = document.getElementById('voiceSelect');
    const selectedOption = voiceSelectEl.selectedOptions && voiceSelectEl.selectedOptions.length > 0
      ? voiceSelectEl.selectedOptions[0].getAttribute('data-name')
      : null;

    console.log("Selected voice option:", selectedOption);

    if (selectedOption) {
      for (let i = 0; i < voices.length; i++) {
        if (voices[i].name === selectedOption) {
          utterThis.voice = voices[i];
          break;
        }
      }
    }

    const pitch = parseFloat(document.getElementById('pitch').value);
    const rate = parseFloat(document.getElementById('rate').value);
    const volume = parseFloat(document.getElementById('volume').value);

    console.log(`TTS Settings - Pitch: ${pitch}, Rate: ${rate}, Volume: ${volume}`);

    utterThis.pitch = pitch;
    utterThis.rate = rate;
    utterThis.volume = volume;

    synth.speak(utterThis);
  } else {
    showDashboardMessage("Please enter some text to speak.", true);
  }
}


// --- PDF Handling ---
async function handlePdfUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (file.type !== "application/pdf") {
    showDashboardMessage("Please select a valid PDF file", true);
    return;
  }

  const formData = new FormData();
  formData.append("pdf", file);

  const token = localStorage.getItem("token");

  try {
    showLoader(true);
    updateStatus('processStatus', true);
    const res = await fetch(`${API_URL}/pdf/extract`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`
      },
      body: formData
    });

    const data = await res.json();

    if (res.ok) {
      document.getElementById("pdfPreviewContainer").style.display = "block";
      document.getElementById("pdfTextInput").value = data.text;
      showDashboardMessage("PDF Extracted Successfully!", false);
    } else {
      showDashboardMessage(data.message || "Failed to extract PDF", true);
    }
  } catch (err) {
    showDashboardMessage("Network error during upload", true);
  } finally {
    showLoader(false);
    updateStatus('processStatus', false);
  }
}


// --- History API ---
async function saveToHistory() {
  const textContent = getActiveText();
  if (!textContent.trim()) {
    showDashboardMessage("No text to save.", true);
    return;
  }

  const title = prompt("Enter a title for this snippet:");
  if (!title) return;

  const token = localStorage.getItem("token");

  try {
    const res = await fetch(`${API_URL}/history`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        title,
        textContent,
        sourceType: currentTab
      })
    });

    if (res.ok) {
      showDashboardMessage("Saved to history successfully!", false);
    } else {
      const data = await res.json();
      showDashboardMessage(data.message, true);
    }
  } catch (err) {
    showDashboardMessage("Failed to save history", true);
  }
}

async function fetchHistory() {
  const token = localStorage.getItem("token");
  const container = document.getElementById("historyListContainer");

  try {
    const res = await fetch(`${API_URL}/history`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    const data = await res.json();

    if (res.ok) {
      container.innerHTML = "";
      if (data.length === 0) {
        container.innerHTML = "<p style='color: var(--text-secondary);'>No saved histories yet.</p>";
        return;
      }

      data.forEach(item => {
        const div = document.createElement("div");
        div.className = "history-item";

        const date = new Date(item.createdAt).toLocaleString();
        const badgeClass = item.sourceType === 'pdf' ? 'badge-pdf' : 'badge-text';

        div.innerHTML = `
                    <div class="history-content">
                        <h4>${item.title}</h4>
                        <p>
                            <span class="badge ${badgeClass}">${item.sourceType}</span>
                            <span>${date}</span>
                        </p>
                    </div>
                    <div>
                        <button class="btn btn-primary" onclick="loadHistoryItem('${encodeURIComponent(item.textContent)}', '${item.sourceType}')">Load</button>
                        <button class="btn btn-danger" onclick="deleteHistoryItem('${item._id}')" style="margin-left:8px;">Delete</button>
                    </div>
                `;
        container.appendChild(div);
      });
    } else {
      const errorData = await res.json().catch(() => ({}));
      console.error("Fetch history failed:", errorData);
      container.innerHTML = `<p style='color: var(--danger-color);'>Failed to load history: ${errorData.message || res.statusText}</p>`;
    }
  } catch (err) {
    console.error("Error in fetchHistory:", err);
    container.innerHTML = "<p style='color: var(--danger-color);'>Failed to load history. Please check your connection.</p>";
  }
}

function loadHistoryItem(encodedText, type) {
  const decodedText = decodeURIComponent(encodedText);
  // Store in localStorage temporarily to pass data between pages
  localStorage.setItem("loadedHistoryText", decodedText);
  localStorage.setItem("loadedHistoryType", type);
  window.location.href = "dashboard.html";
}

// On Dashboard load, check if there's a loaded history item
document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("textInput")) {
    const loadedText = localStorage.getItem("loadedHistoryText");
    const loadedType = localStorage.getItem("loadedHistoryType");

    if (loadedText) {
      if (loadedType === 'pdf') {
        switchTab('pdf');
        document.getElementById("pdfPreviewContainer").style.display = "block";
        document.getElementById("pdfTextInput").value = loadedText;
      } else {
        switchTab('text');
        document.getElementById("textInput").value = loadedText;
      }
      // Clear so it doesn't stay stuck
      localStorage.removeItem("loadedHistoryText");
      localStorage.removeItem("loadedHistoryType");
    }
  }
});

async function deleteHistoryItem(id) {
  if (!confirm("Are you sure you want to delete this item?")) return;

  const token = localStorage.getItem("token");
  try {
    const res = await fetch(`${API_URL}/history/${id}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    if (res.ok) {
      fetchHistory(); // Refresh
    }
  } catch (err) {
    alert("Failed to delete item");
  }
}

// --- Audio Export ---
async function exportAudio() {
  const textContent = getActiveText();
  if (!textContent.trim()) {
    showDashboardMessage("No text to export.", true);
    return;
  }

  try {
    showLoader(true);
    const res = await fetch(`${API_URL}/tts/export`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ text: textContent })
    });

    if (res.ok) {
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = "speech.mp3";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      showDashboardMessage("Audio downloaded successfully!", false);
    } else {
      showDashboardMessage("Failed to download audio", true);
    }
  } catch (err) {
    showDashboardMessage("Network error during export", true);
  } finally {
    showLoader(false);
  }
}
