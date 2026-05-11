(function () {
  /* ---- Constants ---- */
  const CIRCUMFERENCE = 2 * Math.PI * 88;
  const FOCUS_COLOR = { h: 0, s: 70, l: 50 };
  const BREAK_COLOR = { h: 140, s: 55, l: 42 };
  const SWITCH_DURATION = 1000;

  const CHIME_NOTES = [523.25, 659.25, 783.99];
  const CHIME_STAGGER = 0.15;
  const CHIME_DURATION = 0.4;
  const CHIME_VOLUME = 0.3;
  const FLARE_DURATION = 800;
  const GOAL_PROMPT_TIMEOUT = 4000;

  const DEFAULTS = {
    focus: { label: '刻意练习', minutes: 25 },
    shortBreak: { label: '短休', minutes: 5 },
    longBreak: { label: '长休', minutes: 15 },
  };

  const STORAGE_KEY = 'pomodoro-v2';

  /* ---- DOM ---- */
  const root = document.documentElement;
  const display = document.getElementById('timer-display');
  const labelEl = document.getElementById('timer-label');
  const ringFg = document.getElementById('ring-fg');
  const btnStart = document.getElementById('btn-start');
  const btnPause = document.getElementById('btn-pause');
  const btnReset = document.getElementById('btn-reset');
  const btnSkip = document.getElementById('btn-skip');
  const modeBtns = Array.from(document.querySelectorAll('.mode-btn'));
  const pomoCount = document.getElementById('pomo-count');
  const sessionBadge = document.getElementById('session-badge');
  const goalPrompt = document.getElementById('goal-prompt');
  const goalInput = document.getElementById('goal-input');
  const appCard = document.querySelector('.pomo-app');

  /* ---- State ---- */
  let mode = 'focus';
  let modeSeconds = DEFAULTS[mode].minutes * 60;
  let remaining = modeSeconds;
  let offsetPerSecond = CIRCUMFERENCE / modeSeconds;
  let timerId = null;
  let targetEnd = null;
  let colorAnimId = null;
  let count = 0;
  let goalText = '';
  let lastDisplayedSecond = -1;

  /* ---- Helpers ---- */
  function fmt(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function setColors(h, s, l) {
    root.style.setProperty('--hue', h);
    root.style.setProperty('--sat', s + '%');
    root.style.setProperty('--lit', l + '%');
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function setRunning(running) {
    btnStart.hidden = running;
    btnPause.hidden = !running;
  }

  function currentColor() {
    if (mode === 'focus') return FOCUS_COLOR;
    const t = 1 - remaining / modeSeconds;
    return {
      h: lerp(BREAK_COLOR.h, FOCUS_COLOR.h, t),
      s: lerp(BREAK_COLOR.s, FOCUS_COLOR.s, t),
      l: lerp(BREAK_COLOR.l, FOCUS_COLOR.l, t),
    };
  }

  function applyCurrentColor() {
    const c = currentColor();
    setColors(c.h, c.s, c.l);
  }

  function updateLabel() {
    labelEl.textContent = DEFAULTS[mode].label;
  }

  /* ---- Color Animation (1-sec quick switch) ---- */
  function animateColor(from, to, duration, callback) {
    if (colorAnimId) cancelAnimationFrame(colorAnimId);
    const start = performance.now();
    function frame(now) {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const e = t >= 1 ? 1 : easeOutCubic(t);
      setColors(
        lerp(from.h, to.h, e),
        lerp(from.s, to.s, e),
        lerp(from.l, to.l, e)
      );
      if (t < 1) {
        colorAnimId = requestAnimationFrame(frame);
      } else {
        colorAnimId = null;
        if (callback) callback();
      }
    }
    colorAnimId = requestAnimationFrame(frame);
  }

  /* ---- Display ---- */
  function updateDisplay() {
    const timeStr = fmt(remaining);
    display.textContent = timeStr;
    ringFg.style.strokeDashoffset = CIRCUMFERENCE - remaining * offsetPerSecond;
    if (timerId) {
      document.title = timeStr + ' - ' + DEFAULTS[mode].label;
    }
  }

  /* ---- Tick ---- */
  function tick() {
    if (!timerId) return;
    const nowSec = Math.floor(Date.now() / 1000);
    if (nowSec === lastDisplayedSecond) {
      timerId = requestAnimationFrame(tick);
      return;
    }
    lastDisplayedSecond = nowSec;

    remaining = Math.max(0, Math.round(targetEnd - nowSec));

    if (mode !== 'focus') {
      applyCurrentColor();
    }
    updateDisplay();

    if (remaining <= 0) {
      complete();
      return;
    }
    timerId = requestAnimationFrame(tick);
  }

  /* ---- Completion ---- */
  function complete() {
    clearTimer();
    playChime();
    flashCard();

    if (mode === 'focus') {
      count++;
      saveAll();
      renderCount();
      transitionToBreak();
    } else {
      transitionToFocus();
    }
  }

  function transitionToBreak() {
    animateColor(FOCUS_COLOR, BREAK_COLOR, SWITCH_DURATION, function () {
      const nextMode = count % 4 === 0 ? 'longBreak' : 'shortBreak';
      switchMode(nextMode);
      resetToMode();
      btnSkip.hidden = false;
      setRunning(true);
      start();
    });
  }

  function transitionToFocus() {
    const nowColor = currentColor();
    animateColor(nowColor, FOCUS_COLOR, SWITCH_DURATION, function () {
      switchMode('focus');
      resetToMode();
      btnSkip.hidden = true;
      showGoalPrompt();
    });
  }

  /* ---- Flash effect ---- */
  function flashCard() {
    appCard.classList.add('flare');
    setTimeout(function () { appCard.classList.remove('flare'); }, FLARE_DURATION);
  }

  /* ---- Goal Prompt ---- */
  let goalTimer = null;
  function showGoalPrompt() {
    goalPrompt.hidden = false;
    goalInput.value = '';
    goalInput.focus();
    if (goalTimer) clearTimeout(goalTimer);
    goalTimer = setTimeout(function () {
      goalPrompt.hidden = true;
      goalText = goalInput.value.trim();
    }, GOAL_PROMPT_TIMEOUT);
  }

  goalInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      goalText = this.value.trim();
      goalPrompt.hidden = true;
      if (goalTimer) clearTimeout(goalTimer);
      if (!timerId) {
        setRunning(true);
        start();
      }
    }
  });

  /* ---- Controls ---- */
  function start() {
    if (timerId) return;
    targetEnd = Math.floor(Date.now() / 1000) + remaining;
    lastDisplayedSecond = -1;
    setRunning(true);
    if (mode === 'focus') {
      setColors(FOCUS_COLOR.h, FOCUS_COLOR.s, FOCUS_COLOR.l);
    }
    updateDisplay();
    saveAll();
    timerId = requestAnimationFrame(tick);
  }

  function pause() {
    clearTimer();
    setRunning(false);
    document.title = '番茄时钟';
    saveAll();
  }

  function clearTimer() {
    if (timerId) {
      cancelAnimationFrame(timerId);
      timerId = null;
    }
    targetEnd = null;
  }

  function reset() {
    if (colorAnimId) {
      cancelAnimationFrame(colorAnimId);
      colorAnimId = null;
    }
    clearTimer();
    setRunning(false);
    goalPrompt.hidden = true;
    resetToMode();
    document.title = '番茄时钟';
    saveAll();
  }

  function resetToMode() {
    modeSeconds = DEFAULTS[mode].minutes * 60;
    remaining = modeSeconds;
    offsetPerSecond = CIRCUMFERENCE / modeSeconds;
    if (mode === 'focus') {
      setColors(FOCUS_COLOR.h, FOCUS_COLOR.s, FOCUS_COLOR.l);
    } else {
      setColors(BREAK_COLOR.h, BREAK_COLOR.s, BREAK_COLOR.l);
    }
    updateDisplay();
  }

  function skipBreak() {
    if (colorAnimId) cancelAnimationFrame(colorAnimId);
    clearTimer();
    btnSkip.hidden = true;
    setRunning(false);
    switchMode('focus');
    resetToMode();
    document.title = '番茄时钟';
    showGoalPrompt();
    saveAll();
  }

  function switchMode(newMode) {
    mode = newMode;
    modeBtns.forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    updateLabel();
  }

  function switchModeManual(newMode) {
    pause();
    if (colorAnimId) cancelAnimationFrame(colorAnimId);
    goalPrompt.hidden = true;
    switchMode(newMode);
    resetToMode();
    btnSkip.hidden = newMode === 'focus';
    saveAll();
  }

  /* ---- Audio ---- */
  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      CHIME_NOTES.forEach(function (freq, i) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = ctx.currentTime + i * CHIME_STAGGER;
        gain.gain.setValueAtTime(CHIME_VOLUME, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + CHIME_DURATION);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + CHIME_DURATION);
      });
      const closeDelay = (CHIME_NOTES.length - 1) * CHIME_STAGGER + CHIME_DURATION + 200;
      setTimeout(function () { ctx.close(); }, closeDelay);
    } catch (_) { /* audio unavailable */ }
  }

  /* ---- Persistence ---- */
  function saveAll() {
    const data = {
      mode: mode,
      remaining: remaining,
      targetEnd: targetEnd,
      count: count,
      date: new Date().toISOString().slice(0, 10),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function loadAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      const today = new Date().toISOString().slice(0, 10);
      count = data.date === today ? data.count : 0;

      if (data.targetEnd && data.mode) {
        const now = Math.floor(Date.now() / 1000);
        const r = Math.max(0, Math.round(data.targetEnd - now));
        if (r > 0) {
          mode = data.mode;
          remaining = r;
          modeSeconds = DEFAULTS[mode].minutes * 60;
          offsetPerSecond = CIRCUMFERENCE / modeSeconds;
          if (mode !== 'focus') applyCurrentColor();
          switchMode(mode);
          updateDisplay();
          if (mode !== 'focus') btnSkip.hidden = false;
          setRunning(true);
          targetEnd = data.targetEnd;
          lastDisplayedSecond = -1;
          timerId = requestAnimationFrame(tick);
          return;
        }
      }

      if (data.mode) switchMode(data.mode);
      remaining = DEFAULTS[mode].minutes * 60;
      resetToMode();
    } catch (_) {}
  }

  function renderCount() {
    sessionBadge.textContent = '#' + (count + 1);
    pomoCount.textContent = '今日完成：' + count + ' 次' + (goalText ? ' — ' + goalText : '');
  }

  /* ---- Keyboard ---- */
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT') return;
    switch (e.key.toLowerCase()) {
      case ' ':
        e.preventDefault();
        if (timerId) pause(); else start();
        break;
      case 'r':
        reset();
        break;
      case 's':
        if (mode !== 'focus') skipBreak();
        break;
      case '1':
        switchModeManual('focus');
        break;
      case '2':
        switchModeManual('shortBreak');
        break;
      case '3':
        switchModeManual('longBreak');
        break;
    }
  });

  /* ---- Mode Buttons ---- */
  modeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchModeManual(btn.dataset.mode);
    });
  });

  btnStart.addEventListener('click', function () {
    goalPrompt.hidden = true;
    goalText = goalInput.value.trim();
    if (goalTimer) clearTimeout(goalTimer);
    start();
  });
  btnPause.addEventListener('click', pause);
  btnReset.addEventListener('click', reset);
  btnSkip.addEventListener('click', skipBreak);

  /* ---- Init ---- */
  ringFg.style.strokeDasharray = CIRCUMFERENCE;
  ringFg.style.strokeDashoffset = 0;
  loadAll();
  renderCount();

  /* ---- Cross-tab sync ---- */
  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY && e.newValue && !timerId) {
      loadAll();
      renderCount();
    }
  });
})();
