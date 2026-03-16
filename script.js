(() => {
  'use strict';

  const MAX_DISPLAY_LENGTH = 15;

  /* ===== State ===== */
  const state = {
    currentOperand: '0',
    previousOperand: '',
    operation: null,
    shouldResetScreen: false,
  };

  /* ===== DOM References ===== */
  const displayCurrent = document.querySelector('.display-current');
  const displayPrevious = document.querySelector('.display-previous');
  const buttonsSection = document.querySelector('.buttons-section');
  const themeToggle = document.getElementById('themeToggle');
  const confettiCanvas = document.querySelector('.confetti-canvas');
  const confettiCtx = confettiCanvas.getContext('2d');

  /* ===== Dark Mode ===== */
  const initTheme = () => {
    const saved = localStorage.getItem('calculator-theme');
    if (saved === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  };

  const toggleTheme = () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('calculator-theme', 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('calculator-theme', 'dark');
    }
  };

  themeToggle.addEventListener('click', toggleTheme);
  initTheme();

  /* ===== Confetti ===== */
  const CONFETTI_COLORS = ['#ff6b8a', '#ffd93d', '#6bcb77', '#4d96ff', '#ff922b', '#cc5de8', '#20c997'];
  const CONFETTI_COUNT = 80;
  let confettiParticles = [];
  let confettiAnimId = null;

  const resizeCanvas = () => {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  };
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  const createParticle = () => ({
    x: Math.random() * confettiCanvas.width,
    y: -10 - Math.random() * 40,
    w: 6 + Math.random() * 6,
    h: 4 + Math.random() * 4,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    rotation: Math.random() * 360,
    rotationSpeed: (Math.random() - 0.5) * 12,
    vx: (Math.random() - 0.5) * 4,
    vy: 2 + Math.random() * 3,
    opacity: 1,
  });

  const launchConfetti = () => {
    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
    confettiParticles = Array.from({ length: CONFETTI_COUNT }, createParticle);
    animateConfetti();
  };

  const animateConfetti = () => {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    confettiParticles = confettiParticles.filter((p) => p.opacity > 0.01);

    if (confettiParticles.length === 0) {
      confettiAnimId = null;
      return;
    }

    for (const p of confettiParticles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      p.rotation += p.rotationSpeed;

      if (p.y > confettiCanvas.height * 0.7) {
        p.opacity -= 0.02;
      }

      confettiCtx.save();
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate((p.rotation * Math.PI) / 180);
      confettiCtx.globalAlpha = p.opacity;
      confettiCtx.fillStyle = p.color;
      confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      confettiCtx.restore();
    }

    confettiAnimId = requestAnimationFrame(animateConfetti);
  };

  /* ===== Formatting ===== */
  const formatNumber = (value) => {
    if (value === 'Error') return value;
    if (value === '') return '';

    const [intPart, decPart] = value.split('.');
    const formattedInt = Number(intPart).toLocaleString('en-US');

    if (value.includes('.')) {
      return `${formattedInt}.${decPart ?? ''}`;
    }
    return formattedInt;
  };

  /* ===== UI Update ===== */
  const updateDisplay = () => {
    displayCurrent.textContent = formatNumber(state.currentOperand);

    if (state.operation) {
      displayPrevious.textContent =
        `${formatNumber(state.previousOperand)} ${state.operation}`;
    } else {
      displayPrevious.textContent = '';
    }

    highlightActiveOperator();
  };

  const highlightActiveOperator = () => {
    document.querySelectorAll('.btn-operator').forEach((btn) => {
      const isActive =
        state.operation &&
        !state.shouldResetScreen === false &&
        btn.dataset.value === state.operation;
      btn.classList.toggle('active', false);
    });

    if (state.operation && state.shouldResetScreen) {
      document.querySelectorAll('.btn-operator').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.value === state.operation);
      });
    }
  };

  /* ===== Calculation Logic ===== */
  const calculate = (a, operator, b) => {
    const numA = parseFloat(a);
    const numB = parseFloat(b);

    if (isNaN(numA) || isNaN(numB)) return 'Error';

    switch (operator) {
      case '+':  return numA + numB;
      case '−':
      case '-':  return numA - numB;
      case '×':
      case '*':  return numA * numB;
      case '÷':
      case '/':
        if (numB === 0) return 'Error';
        return numA / numB;
      default:   return 'Error';
    }
  };

  const resultToString = (result) => {
    if (result === 'Error') return 'Error';

    let str = String(result);

    if (str.includes('.') && str.length > MAX_DISPLAY_LENGTH) {
      const precision = Math.max(0, MAX_DISPLAY_LENGTH - str.indexOf('.') - 1);
      str = parseFloat(result.toFixed(precision)).toString();
    }

    if (str.length > MAX_DISPLAY_LENGTH) {
      str = parseFloat(result).toExponential(6);
    }

    return str;
  };

  /* ===== Actions ===== */
  const inputNumber = (digit) => {
    if (state.currentOperand === 'Error') {
      state.currentOperand = '0';
    }

    if (state.shouldResetScreen) {
      state.currentOperand = '0';
      state.shouldResetScreen = false;
    }

    if (state.currentOperand === '0' && digit !== '0') {
      state.currentOperand = digit;
    } else if (state.currentOperand === '0' && digit === '0') {
      return;
    } else {
      if (state.currentOperand.replace(/[^0-9]/g, '').length >= MAX_DISPLAY_LENGTH) return;
      state.currentOperand += digit;
    }
  };

  const inputDecimal = () => {
    if (state.currentOperand === 'Error') {
      state.currentOperand = '0';
    }

    if (state.shouldResetScreen) {
      state.currentOperand = '0';
      state.shouldResetScreen = false;
    }

    if (state.currentOperand.includes('.')) return;
    state.currentOperand += '.';
  };

  const chooseOperator = (op) => {
    if (state.currentOperand === 'Error') return;

    if (state.previousOperand && state.operation && !state.shouldResetScreen) {
      const result = calculate(state.previousOperand, state.operation, state.currentOperand);
      const resultStr = resultToString(result);

      if (resultStr === 'Error') {
        state.currentOperand = 'Error';
        state.previousOperand = '';
        state.operation = null;
        state.shouldResetScreen = true;
        updateDisplay();
        return;
      }

      state.currentOperand = resultStr;
    }

    state.previousOperand = state.currentOperand;
    state.operation = op;
    state.shouldResetScreen = true;
  };

  const executeEquals = () => {
    if (!state.operation || !state.previousOperand) return;
    if (state.currentOperand === 'Error') return;

    const result = calculate(state.previousOperand, state.operation, state.currentOperand);
    state.currentOperand = resultToString(result);
    state.previousOperand = '';
    state.operation = null;
    state.shouldResetScreen = true;

    if (typeof result === 'number' && result > 100) {
      launchConfetti();
    }
  };

  const clearAll = () => {
    state.currentOperand = '0';
    state.previousOperand = '';
    state.operation = null;
    state.shouldResetScreen = false;
  };

  const deleteLast = () => {
    if (state.shouldResetScreen || state.currentOperand === 'Error') {
      state.currentOperand = '0';
      state.shouldResetScreen = false;
      return;
    }

    if (state.currentOperand.length === 1) {
      state.currentOperand = '0';
    } else {
      state.currentOperand = state.currentOperand.slice(0, -1);
    }
  };

  const applyPercent = () => {
    if (state.currentOperand === 'Error') return;
    const value = parseFloat(state.currentOperand);
    if (isNaN(value)) return;
    state.currentOperand = resultToString(value / 100);
    state.shouldResetScreen = false;
  };

  /* ===== Button Click Handler ===== */
  const handleButton = (action, value) => {
    switch (action) {
      case 'number':   inputNumber(value); break;
      case 'decimal':  inputDecimal();     break;
      case 'operator': chooseOperator(value); break;
      case 'equals':   executeEquals();    break;
      case 'clear':    clearAll();         break;
      case 'delete':   deleteLast();       break;
      case 'percent':  applyPercent();     break;
    }
    updateDisplay();
  };

  buttonsSection.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    handleButton(btn.dataset.action, btn.dataset.value);
  });

  /* ===== Keyboard Support ===== */
  const keyMap = {
    '0': { action: 'number',   value: '0' },
    '1': { action: 'number',   value: '1' },
    '2': { action: 'number',   value: '2' },
    '3': { action: 'number',   value: '3' },
    '4': { action: 'number',   value: '4' },
    '5': { action: 'number',   value: '5' },
    '6': { action: 'number',   value: '6' },
    '7': { action: 'number',   value: '7' },
    '8': { action: 'number',   value: '8' },
    '9': { action: 'number',   value: '9' },
    '.': { action: 'decimal'  },
    '+': { action: 'operator', value: '+' },
    '-': { action: 'operator', value: '−' },
    '*': { action: 'operator', value: '×' },
    '/': { action: 'operator', value: '÷' },
    '%': { action: 'percent'  },
    'Enter':     { action: 'equals' },
    '=':         { action: 'equals' },
    'Backspace': { action: 'delete' },
    'Delete':    { action: 'clear'  },
    'Escape':    { action: 'clear'  },
  };

  document.addEventListener('keydown', (e) => {
    const mapped = keyMap[e.key];
    if (!mapped) return;

    e.preventDefault();
    handleButton(mapped.action, mapped.value);

    const selector = mapped.value
      ? `.btn[data-action="${mapped.action}"][data-value="${mapped.value}"]`
      : `.btn[data-action="${mapped.action}"]`;
    const btn = document.querySelector(selector);
    if (btn) {
      btn.classList.add('active-press');
      setTimeout(() => btn.classList.remove('active-press'), 120);
    }
  });

  updateDisplay();
})();
