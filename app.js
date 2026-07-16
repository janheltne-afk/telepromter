/* =====================================================================
   Podcast Teleprompter
   All lagring skjer lokalt i nettleseren (localStorage) – ingen server.
   ===================================================================== */

(() => {
  "use strict";

  // ---------------- Lagring ----------------
  const SCRIPTS_KEY  = "teleprompter.scripts.v1";
  const SETTINGS_KEY = "teleprompter.settings.v1";
  const CURRENT_KEY  = "teleprompter.currentId.v1";

  const defaultSettings = {
    wpm: 130,        // taletempo (ord per minutt)
    fontSize: 48,    // px i prompter
    speed: 1.0,      // fartsmultiplikator
    mirrored: false,
  };

  let scripts  = loadJSON(SCRIPTS_KEY, []);
  let settings = Object.assign({}, defaultSettings, loadJSON(SETTINGS_KEY, {}));
  let currentId = localStorage.getItem(CURRENT_KEY) || null;

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch {
      return fallback;
    }
  }

  function persistScripts() {
    try {
      localStorage.setItem(SCRIPTS_KEY, JSON.stringify(scripts));
      setSaveStatus("Lagret ✓");
    } catch (e) {
      setSaveStatus("⚠ Kunne ikke lagre (lagringen er full?)");
      console.error(e);
    }
  }

  function persistSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {}
  }

  function persistCurrent() {
    try { localStorage.setItem(CURRENT_KEY, currentId || ""); } catch {}
  }

  // ---------------- Elementer ----------------
  const $ = (id) => document.getElementById(id);

  const editorView   = $("editor-view");
  const prompterView = $("prompter-view");

  const scriptList  = $("script-list");
  const titleInput  = $("script-title");
  const textInput   = $("script-text");
  const saveStatus  = $("save-status");
  const statWords   = $("stat-words");
  const statDur     = $("stat-duration");
  const statUpdated = $("stat-updated");
  const wpmInput    = $("wpm-input");

  const scrollBox   = $("prompter-scroll");
  const contentBox  = $("prompter-content");
  const hud         = $("prompter-hud");
  const hint        = $("prompter-hint");

  // ---------------- Hjelpere ----------------
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function countWords(text) {
    const m = text.trim().match(/\S+/g);
    return m ? m.length : 0;
  }

  function fmtClock(totalSeconds) {
    totalSeconds = Math.max(0, Math.round(totalSeconds));
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    const mm = String(m).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function fmtDate(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return d.toLocaleDateString("nb-NO", { day: "numeric", month: "short" }) +
      " " + d.toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit" });
  }

  function estimateMinutes(words) {
    return words / Math.max(60, settings.wpm);
  }

  function getCurrent() {
    return scripts.find((s) => s.id === currentId) || null;
  }

  function setSaveStatus(text) {
    saveStatus.textContent = text;
  }

  // ---------------- Manusliste ----------------
  function renderList() {
    scriptList.innerHTML = "";
    const sorted = [...scripts].sort((a, b) => b.updatedAt - a.updatedAt);
    for (const s of sorted) {
      const li = document.createElement("li");
      li.className = s.id === currentId ? "active" : "";
      li.dataset.id = s.id;

      const t = document.createElement("span");
      t.className = "li-title";
      t.textContent = s.title || "Uten tittel";

      const meta = document.createElement("span");
      meta.className = "li-meta";
      const words = countWords(s.text);
      meta.textContent = `${words} ord · ca. ${Math.max(1, Math.round(estimateMinutes(words)))} min · ${fmtDate(s.updatedAt)}`;

      li.appendChild(t);
      li.appendChild(meta);
      li.addEventListener("click", () => selectScript(s.id));
      scriptList.appendChild(li);
    }
  }

  function selectScript(id) {
    currentId = id;
    persistCurrent();
    const s = getCurrent();
    titleInput.value = s ? s.title : "";
    textInput.value = s ? s.text : "";
    updateStats();
    renderList();
  }

  function newScript() {
    const s = { id: uid(), title: "", text: "", updatedAt: Date.now() };
    scripts.push(s);
    persistScripts();
    selectScript(s.id);
    titleInput.focus();
  }

  function deleteCurrent() {
    const s = getCurrent();
    if (!s) return;
    const name = s.title || "Uten tittel";
    if (!confirm(`Slette «${name}»? Dette kan ikke angres.`)) return;
    scripts = scripts.filter((x) => x.id !== s.id);
    persistScripts();
    const next = [...scripts].sort((a, b) => b.updatedAt - a.updatedAt)[0];
    if (next) {
      selectScript(next.id);
    } else {
      newScript();
    }
  }

  // ---------------- Autolagring ----------------
  let saveTimer = null;
  function scheduleSave() {
    setSaveStatus("Lagrer …");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const s = getCurrent();
      if (!s) return;
      s.title = titleInput.value;
      s.text = textInput.value;
      s.updatedAt = Date.now();
      persistScripts();
      renderList();
      statUpdated.textContent = "Sist endret " + fmtDate(s.updatedAt);
    }, 400);
  }

  function updateStats() {
    const words = countWords(textInput.value);
    statWords.textContent = `${words} ord`;
    const min = estimateMinutes(words);
    statDur.textContent = min >= 1
      ? `ca. ${Math.round(min)} min lesetid`
      : `under 1 min lesetid`;
    const s = getCurrent();
    statUpdated.textContent = s && s.updatedAt ? "Sist endret " + fmtDate(s.updatedAt) : "";
  }

  titleInput.addEventListener("input", scheduleSave);
  textInput.addEventListener("input", () => { scheduleSave(); updateStats(); });

  wpmInput.addEventListener("change", () => {
    const v = parseInt(wpmInput.value, 10);
    settings.wpm = isNaN(v) ? defaultSettings.wpm : Math.min(250, Math.max(60, v));
    wpmInput.value = settings.wpm;
    persistSettings();
    updateStats();
    renderList();
  });

  // ---------------- Eksport / import ----------------
  $("btn-export").addEventListener("click", () => {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), scripts }, null, 2)],
      { type: "application/json" }
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "teleprompter-manus.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("btn-import").addEventListener("click", () => $("import-file").click());

  $("import-file").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        const incoming = Array.isArray(data) ? data : data.scripts;
        if (!Array.isArray(incoming)) throw new Error("Ukjent format");
        let added = 0;
        for (const item of incoming) {
          if (typeof item.text !== "string") continue;
          scripts.push({
            id: uid(),
            title: String(item.title || "Importert manus"),
            text: item.text,
            updatedAt: Date.now(),
          });
          added++;
        }
        persistScripts();
        renderList();
        alert(`Importerte ${added} manus.`);
      } catch (err) {
        alert("Kunne ikke lese filen. Er dette en eksportfil fra denne appen?");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  });

  // ---------------- Knapper i editor ----------------
  $("btn-new").addEventListener("click", newScript);
  $("btn-delete").addEventListener("click", deleteCurrent);
  $("btn-start").addEventListener("click", startPrompter);

  document.addEventListener("keydown", (e) => {
    if (!prompterView.classList.contains("hidden")) return; // håndteres av prompteren
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      startPrompter();
    }
  });

  // =====================================================================
  //  PROMPTER
  // =====================================================================
  let playing = false;
  let scrollPos = 0;          // flyttall-posisjon (scrollTop avrundes av nettleseren)
  let basePxPerSec = 60;      // beregnes ut fra tekstlengde og taletempo
  let rafId = null;
  let lastFrame = null;
  let elapsedSec = 0;         // tid brukt (kun mens den ruller)
  let wakeLock = null;

  const hudPlay      = $("hud-play");
  const hudSpeedVal  = $("hud-speed-value");
  const hudFontVal   = $("hud-font-value");
  const hudClock     = $("hud-clock");
  const hudProgress  = $("hud-progress-bar");
  const hudMirrorBtn = $("hud-mirror");

  function startPrompter() {
    // Lagre eventuelle ventende endringer umiddelbart
    clearTimeout(saveTimer);
    const s = getCurrent();
    if (s) {
      s.title = titleInput.value;
      s.text = textInput.value;
      s.updatedAt = Date.now();
      persistScripts();
    }

    const text = textInput.value;
    if (!text.trim()) {
      alert("Manuset er tomt – lim inn eller skriv tekst først.");
      return;
    }

    contentBox.textContent = text;
    contentBox.style.fontSize = settings.fontSize + "px";
    hudFontVal.textContent = settings.fontSize;
    hudSpeedVal.textContent = settings.speed.toFixed(1);
    prompterView.classList.toggle("mirrored", settings.mirrored);
    hudMirrorBtn.classList.toggle("active", settings.mirrored);

    editorView.classList.add("hidden");
    prompterView.classList.remove("hidden");

    // Grunnfart: hele teksten skal ta (ord / wpm) minutter ved fart 1.0
    recalcBaseSpeed();

    scrollPos = 0;
    scrollBox.scrollTop = 0;
    elapsedSec = 0;
    playing = false;
    updatePlayButton();
    updateClock();
    updateProgress();
    showHud();
    hint.classList.remove("faded");
    setTimeout(() => hint.classList.add("faded"), 6000);

    requestWakeLock();
    startLoop();
  }

  function recalcBaseSpeed() {
    const words = countWords(contentBox.textContent);
    const totalSec = (words / Math.max(60, settings.wpm)) * 60;
    const scrollable = Math.max(1, scrollBox.scrollHeight - scrollBox.clientHeight);
    basePxPerSec = totalSec > 0 ? scrollable / totalSec : 60;
  }

  function exitPrompter() {
    stopLoop();
    playing = false;
    releaseWakeLock();
    prompterView.classList.add("hidden");
    editorView.classList.remove("hidden");
    textInput.focus();
  }

  // ---------- Rulle-loop ----------
  function startLoop() {
    lastFrame = null;
    if (rafId == null) rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId != null) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    if (lastFrame == null) { lastFrame = now; return; }
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;

    if (playing) {
      elapsedSec += dt;
      scrollPos += basePxPerSec * settings.speed * dt;
      const max = scrollBox.scrollHeight - scrollBox.clientHeight;
      if (scrollPos >= max) {
        scrollPos = max;
        setPlaying(false); // ferdig
      }
      scrollBox.scrollTop = scrollPos;
      updateClock();
      updateProgress();
    }
  }

  function setPlaying(value) {
    playing = value;
    updatePlayButton();
    if (playing) {
      hideHudSoon();
    } else {
      showHud();
    }
  }

  function updatePlayButton() {
    hudPlay.textContent = playing ? "⏸" : "▶";
  }

  function updateClock() {
    const max = Math.max(1, scrollBox.scrollHeight - scrollBox.clientHeight);
    const remainingPx = Math.max(0, max - scrollPos);
    const remainingSec = remainingPx / (basePxPerSec * settings.speed);
    hudClock.textContent = fmtClock(elapsedSec) + " / −" + fmtClock(remainingSec);
  }

  function updateProgress() {
    const max = Math.max(1, scrollBox.scrollHeight - scrollBox.clientHeight);
    hudProgress.style.width = Math.min(100, (scrollPos / max) * 100) + "%";
  }

  // ---------- Kontroller ----------
  function changeSpeed(delta) {
    settings.speed = Math.min(5, Math.max(0.1, Math.round((settings.speed + delta) * 10) / 10));
    hudSpeedVal.textContent = settings.speed.toFixed(1);
    persistSettings();
    updateClock();
  }

  function changeFont(delta) {
    settings.fontSize = Math.min(120, Math.max(20, settings.fontSize + delta));
    contentBox.style.fontSize = settings.fontSize + "px";
    hudFontVal.textContent = settings.fontSize;
    persistSettings();
    // Tekststørrelsen endrer total høyde – behold relativ posisjon og fart
    keepRelativePosition();
  }

  function keepRelativePosition() {
    const prevMax = Math.max(1, scrollBox.scrollHeight - scrollBox.clientHeight);
    const rel = scrollPos / prevMax;
    requestAnimationFrame(() => {
      recalcBaseSpeed();
      const newMax = Math.max(1, scrollBox.scrollHeight - scrollBox.clientHeight);
      scrollPos = rel * newMax;
      scrollBox.scrollTop = scrollPos;
      updateClock();
      updateProgress();
    });
  }

  function toggleMirror() {
    settings.mirrored = !settings.mirrored;
    prompterView.classList.toggle("mirrored", settings.mirrored);
    hudMirrorBtn.classList.toggle("active", settings.mirrored);
    persistSettings();
  }

  function restart() {
    scrollPos = 0;
    scrollBox.scrollTop = 0;
    elapsedSec = 0;
    updateClock();
    updateProgress();
  }

  function jump(px) {
    const max = Math.max(0, scrollBox.scrollHeight - scrollBox.clientHeight);
    scrollPos = Math.min(max, Math.max(0, scrollPos + px));
    scrollBox.scrollTop = scrollPos;
    updateClock();
    updateProgress();
  }

  $("hud-back").addEventListener("click", exitPrompter);
  $("hud-restart").addEventListener("click", restart);
  hudPlay.addEventListener("click", () => setPlaying(!playing));
  $("hud-speed-down").addEventListener("click", () => changeSpeed(-0.1));
  $("hud-speed-up").addEventListener("click", () => changeSpeed(+0.1));
  $("hud-font-down").addEventListener("click", () => changeFont(-4));
  $("hud-font-up").addEventListener("click", () => changeFont(+4));
  hudMirrorBtn.addEventListener("click", toggleMirror);

  // Manuell rulling med musehjul / styreflate
  scrollBox.addEventListener("wheel", (e) => {
    e.preventDefault();
    jump(e.deltaY);
  }, { passive: false });

  // Berøring: synkroniser posisjonen når brukeren drar
  let touchActive = false;
  scrollBox.addEventListener("touchstart", () => { touchActive = true; }, { passive: true });
  scrollBox.addEventListener("touchend", () => {
    touchActive = false;
    scrollPos = scrollBox.scrollTop;
  }, { passive: true });
  scrollBox.addEventListener("scroll", () => {
    if (touchActive) scrollPos = scrollBox.scrollTop;
  }, { passive: true });

  // Tastatur i prompteren
  document.addEventListener("keydown", (e) => {
    if (prompterView.classList.contains("hidden")) return;
    switch (e.key) {
      case " ":
        e.preventDefault();
        setPlaying(!playing);
        break;
      case "Escape":
        exitPrompter();
        break;
      case "ArrowUp":
        e.preventDefault();
        changeSpeed(+0.1);
        break;
      case "ArrowDown":
        e.preventDefault();
        changeSpeed(-0.1);
        break;
      case "+":
      case "=":
        changeFont(+4);
        break;
      case "-":
      case "_":
        changeFont(-4);
        break;
      case "m":
      case "M":
        toggleMirror();
        break;
      case "Home":
        e.preventDefault();
        restart();
        break;
      case "PageUp":
        e.preventDefault();
        jump(-scrollBox.clientHeight * 0.8);
        break;
      case "PageDown":
        e.preventDefault();
        jump(scrollBox.clientHeight * 0.8);
        break;
    }
  });

  // ---------- HUD-synlighet ----------
  let hudTimer = null;
  function showHud() {
    hud.classList.add("hud-visible");
    clearTimeout(hudTimer);
    if (playing) hideHudSoon();
  }
  function hideHudSoon() {
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => {
      if (playing) hud.classList.remove("hud-visible");
    }, 3000);
  }
  prompterView.addEventListener("mousemove", showHud);

  // ---------- Hold skjermen våken under opptak ----------
  async function requestWakeLock() {
    try {
      if ("wakeLock" in navigator) {
        wakeLock = await navigator.wakeLock.request("screen");
      }
    } catch {}
  }
  function releaseWakeLock() {
    try { wakeLock && wakeLock.release(); } catch {}
    wakeLock = null;
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && !prompterView.classList.contains("hidden")) {
      requestWakeLock();
    }
  });

  // Vinduet endrer størrelse → fart og posisjon må regnes om
  window.addEventListener("resize", () => {
    if (!prompterView.classList.contains("hidden")) keepRelativePosition();
  });

  // ---------------- Oppstart ----------------
  wpmInput.value = settings.wpm;

  if (scripts.length === 0) {
    scripts.push({
      id: uid(),
      title: "Velkommen 👋",
      text:
`Velkommen til teleprompteren din!

Slik bruker du den:

1. Lim inn manuset til podcast-episoden i dette feltet – teksten lagres automatisk mens du skriver.

2. Gi episoden en tittel øverst.

3. Trykk «Start prompter» (eller Ctrl+Enter) når du er klar til å ta opp.

I promptervisningen:
• Mellomrom starter og pauser rullingen.
• Piltast opp/ned justerer farten.
• Pluss og minus endrer tekststørrelsen.
• M speilvender teksten (for teleprompterglass).
• Esc tar deg tilbake hit.

Farten beregnes automatisk ut fra taletempoet du setter nederst (ord per minutt), slik at tidsestimatet stemmer med episodelengden.

Du kan lage så mange manus du vil med «+ Nytt manus», og ta sikkerhetskopi med «Eksporter».

Lykke til med innspillingen! 🎙️`,
      updatedAt: Date.now(),
    });
    persistScripts();
    currentId = scripts[0].id;
    persistCurrent();
  }

  if (!getCurrent()) currentId = scripts[0] && scripts[0].id;
  selectScript(currentId);
})();
