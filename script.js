/**
 * ============================================================
 * CALCULATOR — JavaScript Logic
 * Modern calculator with keyboard support & theme toggle
 * ============================================================
 */

(function () {
  "use strict";

  /* ----------------------------------------------------------
     DOM References
     ---------------------------------------------------------- */
  const display = document.getElementById("display");
  const keypad = document.getElementById("calcKeys");
  const datetimeEl = document.getElementById("datetime");
  const themeToggle = document.getElementById("themeToggle");
  const pageLoader = document.getElementById("pageLoader");
  const body = document.body;

  /* ----------------------------------------------------------
     Calculator State
     ---------------------------------------------------------- */
  let expression = "0";
  let hasError = false;

  /** Operator symbols used in the UI */
  const OPERATORS = ["+", "−", "×", "÷", "%"];

  /** Map display operators to eval-safe symbols */
  const OPERATOR_MAP = {
    "+": "+",
    "−": "-",
    "×": "*",
    "÷": "/",
    "%": "%",
  };

  /* ----------------------------------------------------------
     Display Helpers
     ---------------------------------------------------------- */

  /**
   * Update the calculator display with the current expression.
   */
  function updateDisplay() {
    display.textContent = expression;
    display.classList.remove("display--error", "display--long", "display--very-long");

    if (hasError) {
      display.classList.add("display--error");
      return;
    }

    // Auto-scale text for long expressions
    const len = expression.length;
    if (len > 20) {
      display.classList.add("display--very-long");
    } else if (len > 12) {
      display.classList.add("display--long");
    }
  }

  /**
   * Reset calculator to initial state.
   */
  function clearAll() {
    expression = "0";
    hasError = false;
    updateDisplay();
  }

  /**
   * Show error state on the display.
   */
  function showError() {
    expression = "Error";
    hasError = true;
    updateDisplay();
  }

  /* ----------------------------------------------------------
     Input Validation & Sanitization
     ---------------------------------------------------------- */

  /**
   * Check if a character is an operator.
   * @param {string} char
   * @returns {boolean}
   */
  function isOperator(char) {
    return OPERATORS.includes(char);
  }

  /**
   * Get the last character of the expression.
   * @returns {string}
   */
  function lastChar() {
    return expression.slice(-1);
  }

  /**
   * Replace trailing operator with a new one (prevents double operators).
   * @param {string} newOp — The new operator to append
   */
  function replaceTrailingOperator(newOp) {
    if (isOperator(lastChar())) {
      expression = expression.slice(0, -1) + newOp;
    } else {
      expression += newOp;
    }
  }

  /* ----------------------------------------------------------
     Calculator Actions
     ---------------------------------------------------------- */

  /**
   * Append a digit to the expression.
   * @param {string} digit
   */
  function appendNumber(digit) {
    if (hasError) {
      expression = digit;
      hasError = false;
    } else if (expression === "0") {
      expression = digit;
    } else {
      expression += digit;
    }
    updateDisplay();
  }

  /**
   * Append a decimal point (only one per number segment).
   */
  function appendDecimal() {
    if (hasError) {
      expression = "0.";
      hasError = false;
      updateDisplay();
      return;
    }

    // Find the current number segment after the last operator
    const parts = expression.split(/[+\−×÷%]/);
    const currentSegment = parts[parts.length - 1];

    if (!currentSegment.includes(".")) {
      expression += currentSegment === "" ? "0." : ".";
      updateDisplay();
    }
  }

  /**
   * Append or replace an operator in the expression.
   * @param {string} op — Display operator symbol
   */
  function appendOperator(op) {
    if (hasError) return;

    // Handle percentage: apply to the preceding number
    if (op === "%") {
      applyPercentage();
      return;
    }

    // Don't start with an operator (except minus handled below)
    if (expression === "0" && op !== "−") return;

    // Allow negative start
    if (expression === "0" && op === "−") {
      expression = "−";
      updateDisplay();
      return;
    }

    replaceTrailingOperator(op);
    updateDisplay();
  }

  /**
   * Apply percentage to the last number in the expression.
   */
  function applyPercentage() {
    if (hasError) return;

    const match = expression.match(/([\d.]+)$/);
    if (!match) return;

    const num = parseFloat(match[1]);
    if (isNaN(num)) {
      showError();
      return;
    }

    const result = num / 100;
    expression = expression.slice(0, -match[1].length) + formatResult(result);
    updateDisplay();
  }

  /**
   * Delete the last character from the expression.
   */
  function deleteLast() {
    if (hasError) {
      clearAll();
      return;
    }

    if (expression.length <= 1) {
      expression = "0";
    } else {
      expression = expression.slice(0, -1);
    }
    updateDisplay();
  }

  /**
   * Format a numeric result for display (avoid floating-point noise).
   * @param {number} num
   * @returns {string}
   */
  function formatResult(num) {
    if (!isFinite(num)) return "Error";

    // Round to avoid floating-point artifacts (e.g. 0.1 + 0.2)
    const rounded = Math.round(num * 1e10) / 1e10;
    const str = String(rounded);

    // Limit display length
    if (str.length > 16) {
      return parseFloat(rounded.toPrecision(12)).toString();
    }
    return str;
  }

  /**
   * Convert display expression to a safe eval string.
   * @returns {string}
   */
  function toEvalString() {
    let evalStr = expression;

    // Replace display operators with JS operators
    for (const [display, js] of Object.entries(OPERATOR_MAP)) {
      evalStr = evalStr.split(display).join(js === "%" ? "/100*" : js);
    }

    // Handle trailing operator
    if (/[+\-*/%]$/.test(evalStr)) {
      evalStr = evalStr.slice(0, -1);
    }

    // Validate: only allow safe characters
    if (!/^[\d.+\-*/() %]+$/.test(evalStr.replace(/\s/g, ""))) {
      return null;
    }

    return evalStr;
  }

  /**
   * Evaluate the current expression and show the result.
   */
  function calculate() {
    if (hasError) return;

    const evalStr = toEvalString();
    if (evalStr === null || evalStr === "") {
      showError();
      return;
    }

    try {
      // Safe evaluation using Function constructor (no access to scope)
      const result = Function('"use strict"; return (' + evalStr + ")")();

      if (typeof result !== "number" || !isFinite(result)) {
        showError();
        return;
      }

      expression = formatResult(result);
      hasError = false;
      updateDisplay();
    } catch {
      showError();
    }
  }

  /* ----------------------------------------------------------
     Button Click Handler
     ---------------------------------------------------------- */

  /**
   * Add a brief press animation to a button element.
   * @param {HTMLElement} btn
   */
  function animateButton(btn) {
    btn.classList.add("pressed");
    btn.addEventListener(
      "animationend",
      () => btn.classList.remove("pressed"),
      { once: true }
    );
  }

  /**
   * Route button actions based on data attributes.
   * @param {HTMLElement} btn
   */
  function handleButtonClick(btn) {
    animateButton(btn);

    const action = btn.dataset.action;
    const value = btn.dataset.value;

    switch (action) {
      case "number":
        appendNumber(value);
        break;
      case "decimal":
        appendDecimal();
        break;
      case "operator":
        appendOperator(value);
        break;
      case "equals":
        calculate();
        break;
      case "clear":
        clearAll();
        break;
      case "delete":
        deleteLast();
        break;
    }
  }

  /* ----------------------------------------------------------
     Keyboard Support
     ---------------------------------------------------------- */

  /**
   * Handle keyboard input for calculator operations.
   * @param {KeyboardEvent} e
   */
  function handleKeyboard(e) {
    const key = e.key;

    // Numbers
    if (/^[0-9]$/.test(key)) {
      e.preventDefault();
      appendNumber(key);
      return;
    }

    // Operators
    const opMap = {
      "+": "+",
      "-": "−",
      "*": "×",
      "/": "÷",
      "%": "%",
    };

    if (key in opMap) {
      e.preventDefault();
      appendOperator(opMap[key]);
      return;
    }

    // Decimal
    if (key === ".") {
      e.preventDefault();
      appendDecimal();
      return;
    }

    // Enter or = for calculate
    if (key === "Enter" || key === "=") {
      e.preventDefault();
      calculate();
      return;
    }

    // Backspace for delete
    if (key === "Backspace") {
      e.preventDefault();
      deleteLast();
      return;
    }

    // Escape for clear
    if (key === "Escape") {
      e.preventDefault();
      clearAll();
      return;
    }
  }

  /* ----------------------------------------------------------
     Date & Time Display
     ---------------------------------------------------------- */

  /**
   * Update the live date and time in the header.
   */
  function updateDateTime() {
    const now = new Date();
    const options = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    };
    datetimeEl.textContent = now.toLocaleString(undefined, options);
  }

  /* ----------------------------------------------------------
     Theme Toggle
     ---------------------------------------------------------- */

  const THEME_KEY = "calculator-theme";

  /**
   * Apply a theme class to the body element.
   * @param {"theme-dark"|"theme-light"} theme
   */
  function applyTheme(theme) {
    body.classList.remove("theme-dark", "theme-light");
    body.classList.add(theme);
    localStorage.setItem(THEME_KEY, theme);
  }

  /**
   * Toggle between dark and light themes.
   */
  function toggleTheme() {
    const isDark = body.classList.contains("theme-dark");
    applyTheme(isDark ? "theme-light" : "theme-dark");
  }

  /**
   * Load saved theme preference or default to dark.
   */
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "theme-light" || saved === "theme-dark") {
      applyTheme(saved);
    } else {
      applyTheme("theme-dark");
    }
  }

  /* ----------------------------------------------------------
     Page Load Animation
     ---------------------------------------------------------- */

  /**
   * Hide the page loader after content is ready.
   */
  function hideLoader() {
    requestAnimationFrame(() => {
      pageLoader.classList.add("hidden");
    });
  }

  /* ----------------------------------------------------------
     Event Listeners & Initialization
     ---------------------------------------------------------- */

  // Keypad click delegation
  keypad.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn");
    if (btn) handleButtonClick(btn);
  });

  // Keyboard support
  document.addEventListener("keydown", handleKeyboard);

  // Theme toggle
  themeToggle.addEventListener("click", toggleTheme);

  // Initialize
  initTheme();
  updateDisplay();
  updateDateTime();
  setInterval(updateDateTime, 1000);

  // Hide loader when page is fully loaded
  window.addEventListener("load", hideLoader);

  // Fallback: hide loader after a short delay if load event already fired
  if (document.readyState === "complete") {
    hideLoader();
  }
})();
