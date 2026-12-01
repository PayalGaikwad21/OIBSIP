/**
 * Modern Calculator - Vanilla JavaScript
 * Oasis Infobyte Web Development & Designing Internship (Level 2, Task 1)
 *
 * Implements expression building, Shunting-Yard operator precedence evaluation,
 * exact decimal arithmetic, error handling, and keyboard/button event binding
 * without using eval() or Function().
 */

(() => {
  "use strict";

  const OPERATORS = new Set(["+", "-", "×", "÷"]);
  const PRECEDENCE = {
    "+": 1,
    "-": 1,
    "×": 2,
    "÷": 2,
  };

  const state = {
    expression: "",
    lastResult: null,
    justEvaluated: false,
    errorMessage: null,
    errorRecoverable: false,
  };

  const expressionDisplay = document.getElementById("expression-display");
  const resultDisplay = document.getElementById("result-display");
  const displayContainer = document.querySelector(".display");
  const keypad = document.querySelector(".keypad");

  if (!expressionDisplay || !resultDisplay || !displayContainer || !keypad) {
    return;
  }

  /**
   * Checks whether a single character is a supported binary operator.
   * @param {string} char
   * @returns {boolean}
   */
  function isOperator(char) {
    return OPERATORS.has(char);
  }

  /**
   * Returns true if the character at `index` is an exponent sign inside
   * scientific notation (e.g. '+' in '1e+21' or '-' in '1e-7').
   * @param {string} expr
   * @param {number} index
   * @returns {boolean}
   */
  function isExponentSignAt(expr, index) {
    if (index <= 0) {
      return false;
    }
    const ch = expr[index];
    const prev = expr[index - 1];
    return (ch === "+" || ch === "-") && (prev === "e" || prev === "E");
  }

  /**
   * Returns true if the operator at the given index is a unary minus
   * (either at the start of the expression or immediately after another operator).
   * @param {string} expr
   * @param {number} index
   * @returns {boolean}
   */
  function isUnaryMinusAt(expr, index) {
    if (expr[index] !== "-") {
      return false;
    }
    if (index === 0) {
      return true;
    }
    if (isExponentSignAt(expr, index)) {
      return false;
    }
    return isOperator(expr[index - 1]);
  }

  /**
   * Returns true if the character at `index` is a binary operator.
   * @param {string} expr
   * @param {number} index
   * @returns {boolean}
   */
  function isBinaryOperatorAt(expr, index) {
    return (
      isOperator(expr[index]) &&
      !isUnaryMinusAt(expr, index) &&
      !isExponentSignAt(expr, index)
    );
  }

  /**
   * Extracts the active trailing number segment from the expression
   * so we can enforce single-decimal and leading-zero rules per number.
   * @param {string} expr
   * @returns {string}
   */
  function getLastNumberSegment(expr) {
    for (let i = expr.length - 1; i >= 0; i -= 1) {
      const ch = expr[i];
      if (isBinaryOperatorAt(expr, i)) {
        return expr.slice(i + 1);
      }
      if (ch === "-" && isUnaryMinusAt(expr, i)) {
        return expr.slice(i);
      }
    }
    return expr;
  }

  /**
   * Counts decimal digits in a finite number for scaled integer arithmetic.
   * @param {number} num
   * @returns {number}
   */
  function countDecimalPlaces(num) {
    const str = num.toString();
    if (str.includes("e-")) {
      const [base, exp] = str.split("e-");
      const baseDecimals = base.includes(".") ? base.split(".")[1].length : 0;
      return baseDecimals + Number(exp);
    }
    if (str.includes(".")) {
      return str.split(".")[1].length;
    }
    return 0;
  }

  /**
   * Cleans IEEE-754 floating-point rounding artifacts (e.g. 0.1 + 0.2)
   * and normalizes -0 to 0.
   * @param {number} value
   * @returns {number}
   */
  function normalizeNumber(value) {
    if (!Number.isFinite(value)) {
      return value;
    }
    const cleaned = Number.parseFloat(value.toPrecision(12));
    return Object.is(cleaned, -0) || cleaned === 0 ? 0 : cleaned;
  }

  /**
   * Performs a single arithmetic operation with decimal precision handling
   * and division-by-zero protection.
   * @param {number} left
   * @param {string} operator
   * @param {number} right
   * @returns {{ value?: number, error?: string }}
   */
  function applyOperator(left, operator, right) {
    if (operator === "÷" && right === 0) {
      return { error: "Cannot divide by 0" };
    }

    const decLeft = countDecimalPlaces(left);
    const decRight = countDecimalPlaces(right);
    let rawResult;

    if (operator === "+" || operator === "-") {
      const maxDec = Math.max(decLeft, decRight);
      const factor = 10 ** maxDec;
      if (
        maxDec <= 10 &&
        Math.abs(left * factor) < Number.MAX_SAFE_INTEGER &&
        Math.abs(right * factor) < Number.MAX_SAFE_INTEGER
      ) {
        const scaledLeft = Math.round(left * factor);
        const scaledRight = Math.round(right * factor);
        rawResult =
          operator === "+"
            ? (scaledLeft + scaledRight) / factor
            : (scaledLeft - scaledRight) / factor;
      } else {
        rawResult = operator === "+" ? left + right : left - right;
      }
    } else if (operator === "×") {
      const totalDec = decLeft + decRight;
      const factorLeft = 10 ** decLeft;
      const factorRight = 10 ** decRight;
      if (
        totalDec <= 12 &&
        Math.abs(left * factorLeft) < Number.MAX_SAFE_INTEGER &&
        Math.abs(right * factorRight) < Number.MAX_SAFE_INTEGER
      ) {
        const intLeft = Math.round(left * factorLeft);
        const intRight = Math.round(right * factorRight);
        rawResult = (intLeft * intRight) / 10 ** totalDec;
      } else {
        rawResult = left * right;
      }
    } else if (operator === "÷") {
      rawResult = left / right;
    } else {
      return { error: "Invalid expression" };
    }

    const normalized = normalizeNumber(rawResult);
    if (!Number.isFinite(normalized)) {
      return { error: "Result out of range" };
    }
    return { value: normalized };
  }

  /**
   * Tokenizes a raw expression string into number and operator tokens.
   * Rejects malformed or incomplete expressions safely.
   * @param {string} expr
   * @returns {{ tokens?: Array<{ type: string, value: number|string }>, error?: string }}
   */
  function tokenize(expr) {
    if (!expr) {
      return { error: "Invalid expression" };
    }

    const tokens = [];
    let i = 0;

    while (i < expr.length) {
      const ch = expr[i];

      if (ch === " ") {
        i += 1;
        continue;
      }

      const startsNumber =
        (ch >= "0" && ch <= "9") ||
        ch === "." ||
        (ch === "-" &&
          (tokens.length === 0 || tokens[tokens.length - 1].type === "operator"));

      if (startsNumber) {
        let numStr = "";
        if (ch === "-") {
          numStr += "-";
          i += 1;
        }

        let hasDigit = false;
        let hasDot = false;

        while (i < expr.length) {
          const cur = expr[i];
          if (cur >= "0" && cur <= "9") {
            hasDigit = true;
            numStr += cur;
            i += 1;
          } else if (cur === "." && !hasDot) {
            hasDot = true;
            numStr += cur;
            i += 1;
          } else if ((cur === "e" || cur === "E") && hasDigit) {
            numStr += cur;
            i += 1;
            if (expr[i] === "+" || expr[i] === "-") {
              numStr += expr[i];
              i += 1;
            }
          } else {
            break;
          }
        }

        if (!hasDigit) {
          return { error: "Incomplete expression" };
        }

        const parsed = Number(numStr);
        if (!Number.isFinite(parsed)) {
          return { error: "Result out of range" };
        }

        tokens.push({ type: "number", value: parsed });
        continue;
      }

      if (isOperator(ch)) {
        if (tokens.length === 0 || tokens[tokens.length - 1].type === "operator") {
          return { error: "Invalid expression" };
        }
        tokens.push({ type: "operator", value: ch });
        i += 1;
        continue;
      }

      return { error: "Invalid expression" };
    }

    if (tokens.length === 0 || tokens[tokens.length - 1].type === "operator") {
      return { error: "Incomplete expression" };
    }

    return { tokens };
  }

  /**
   * Converts infix tokens to postfix (Reverse Polish Notation) using
   * the Shunting-Yard algorithm to enforce × and ÷ precedence over + and -.
   * @param {Array<{ type: string, value: number|string }>} tokens
   * @returns {Array<{ type: string, value: number|string }>}
   */
  function infixToPostfix(tokens) {
    const output = [];
    const operatorStack = [];

    for (const token of tokens) {
      if (token.type === "number") {
        output.push(token);
      } else if (token.type === "operator") {
        while (operatorStack.length > 0) {
          const top = operatorStack[operatorStack.length - 1];
          if (PRECEDENCE[top.value] >= PRECEDENCE[token.value]) {
            output.push(operatorStack.pop());
          } else {
            break;
          }
        }
        operatorStack.push(token);
      }
    }

    while (operatorStack.length > 0) {
      output.push(operatorStack.pop());
    }

    return output;
  }

  /**
   * Evaluates a postfix token list using a value stack.
   * @param {Array<{ type: string, value: number|string }>} postfixTokens
   * @returns {{ value?: number, error?: string }}
   */
  function evaluatePostfix(postfixTokens) {
    const valueStack = [];

    for (const token of postfixTokens) {
      if (token.type === "number") {
        valueStack.push(token.value);
      } else if (token.type === "operator") {
        if (valueStack.length < 2) {
          return { error: "Invalid expression" };
        }
        const right = valueStack.pop();
        const left = valueStack.pop();
        const result = applyOperator(left, token.value, right);
        if (result.error) {
          return result;
        }
        valueStack.push(result.value);
      }
    }

    if (valueStack.length !== 1) {
      return { error: "Invalid expression" };
    }

    return { value: valueStack[0] };
  }

  /**
   * Evaluates a complete arithmetic expression safely without eval().
   * @param {string} expr
   * @returns {{ value?: number, error?: string }}
   */
  function evaluateExpression(expr) {
    const tokenized = tokenize(expr);
    if (tokenized.error) {
      return { error: tokenized.error };
    }
    const postfix = infixToPostfix(tokenized.tokens);
    return evaluatePostfix(postfix);
  }

  /**
   * Formats a number for display with locale grouping while preserving decimals.
   * @param {number} num
   * @returns {string}
   */
  function formatNumberForDisplay(num) {
    if (!Number.isFinite(num)) {
      return "Error";
    }
    const abs = Math.abs(num);
    if (abs !== 0 && (abs >= 1e12 || abs < 1e-8)) {
      return num.toPrecision(10).replace(/\.?0+e/, "e");
    }

    const str = num.toString();
    const [intPart, decPart] = str.split(".");
    const isNegative = intPart.startsWith("-");
    const unsignedInt = isNegative ? intPart.slice(1) : intPart;
    const formattedInt = Number(unsignedInt).toLocaleString("en-US");
    const signedInt = isNegative ? `-${formattedInt}` : formattedInt;

    return decPart !== undefined ? `${signedInt}.${decPart}` : signedInt;
  }

  /**
   * Formats a raw expression string with readable spacing around binary operators.
   * @param {string} expr
   * @returns {string}
   */
  function formatExpressionForDisplay(expr) {
    let formatted = "";
    for (let i = 0; i < expr.length; i += 1) {
      const ch = expr[i];
      if (isBinaryOperatorAt(expr, i)) {
        formatted += ` ${ch} `;
      } else {
        formatted += ch;
      }
    }
    return formatted;
  }

  /**
   * Checks whether an expression contains at least one binary operator.
   * @param {string} expr
   * @returns {boolean}
   */
  function hasBinaryOperator(expr) {
    for (let i = 1; i < expr.length; i += 1) {
      if (isBinaryOperatorAt(expr, i)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Appends a digit (0-9) to the active expression.
   * @param {string} digit
   */
  function appendDigit(digit) {
    if (state.errorMessage) {
      if (state.errorRecoverable) {
        state.errorMessage = null;
        state.errorRecoverable = false;
      } else {
        handleClear();
      }
    }

    if (state.justEvaluated) {
      state.expression = "";
      state.lastResult = null;
      state.justEvaluated = false;
    }

    const segment = getLastNumberSegment(state.expression);

    if (segment === "0" || segment === "-0") {
      if (digit === "0") {
        updateDisplay();
        return;
      }
      state.expression = state.expression.slice(0, -1) + digit;
    } else {
      state.expression += digit;
    }

    updateDisplay();
  }

  /**
   * Appends a decimal point while preventing multiple decimals in one number.
   */
  function appendDecimal() {
    if (state.errorMessage) {
      if (state.errorRecoverable) {
        state.errorMessage = null;
        state.errorRecoverable = false;
      } else {
        handleClear();
      }
    }

    if (state.justEvaluated) {
      state.expression = "";
      state.lastResult = null;
      state.justEvaluated = false;
    }

    const segment = getLastNumberSegment(state.expression);
    if (segment.includes(".")) {
      return;
    }

    if (segment === "" || segment === "-") {
      state.expression += "0.";
    } else {
      state.expression += ".";
    }

    updateDisplay();
  }

  /**
   * Appends or replaces an operator (+, -, ×, ÷), supporting operator chaining.
   * @param {string} operator
   */
  function appendOperator(operator) {
    if (state.errorMessage) {
      if (state.errorRecoverable) {
        state.errorMessage = null;
        state.errorRecoverable = false;
      } else {
        return;
      }
    }

    if (state.justEvaluated && state.lastResult !== null) {
      state.expression = state.lastResult + operator;
      state.justEvaluated = false;
      updateDisplay();
      return;
    }

    if (state.expression === "") {
      if (operator === "-") {
        state.expression = "-";
        updateDisplay();
      }
      return;
    }

    if (state.expression === "-") {
      return;
    }

    const lastChar = state.expression[state.expression.length - 1];

    if (isOperator(lastChar)) {
      state.expression = state.expression.slice(0, -1) + operator;
      updateDisplay();
      return;
    }

    if (lastChar === ".") {
      state.expression = state.expression.slice(0, -1) + operator;
      updateDisplay();
      return;
    }

    state.expression += operator;
    updateDisplay();
  }

  /**
   * Evaluates the current expression when the user triggers Equals (=).
   */
  function handleEquals() {
    if (state.errorMessage || state.expression === "") {
      return;
    }

    const lastChar = state.expression[state.expression.length - 1];
    if (isOperator(lastChar)) {
      state.errorMessage = "Incomplete expression";
      state.errorRecoverable = true;
      updateDisplay();
      return;
    }

    const evaluation = evaluateExpression(state.expression);
    if (evaluation.error) {
      state.errorMessage = evaluation.error;
      state.errorRecoverable = false;
      state.lastResult = null;
      state.justEvaluated = false;
      updateDisplay();
      return;
    }

    state.lastResult = evaluation.value.toString();
    state.justEvaluated = true;
    state.errorMessage = null;
    state.errorRecoverable = false;
    updateDisplay();
  }

  /**
   * Removes the last entered character or clears the current error state.
   */
  function handleBackspace() {
    if (state.errorMessage) {
      state.errorMessage = null;
      const wasRecoverable = state.errorRecoverable;
      state.errorRecoverable = false;
      if (!wasRecoverable && state.expression.length > 0) {
        state.expression = state.expression.slice(0, -1);
      }
      updateDisplay();
      return;
    }

    if (state.justEvaluated) {
      state.justEvaluated = false;
      if (state.lastResult !== null && state.lastResult.length > 1) {
        state.expression = state.lastResult.slice(0, -1);
      } else {
        state.expression = "";
      }
      state.lastResult = null;
      updateDisplay();
      return;
    }

    if (state.expression.length > 0) {
      state.expression = state.expression.slice(0, -1);
      updateDisplay();
    }
  }

  /**
   * Resets all calculator state and clears the display.
   */
  function handleClear() {
    state.expression = "";
    state.lastResult = null;
    state.justEvaluated = false;
    state.errorMessage = null;
    state.errorRecoverable = false;
    updateDisplay();
  }

  /**
   * Adjusts result display font sizing for long values and toggles visual states.
   * @param {string} text
   * @param {{ isPreview?: boolean, isError?: boolean }} options
   */
  function renderResultText(text, { isPreview = false, isError = false } = {}) {
    resultDisplay.textContent = text;
    resultDisplay.classList.toggle("is-preview", isPreview);
    resultDisplay.classList.toggle("is-error", isError);
    displayContainer.classList.toggle("has-error", isError);

    resultDisplay.classList.remove("is-compact", "is-ultra-compact");
    if (!isError) {
      if (text.length > 16) {
        resultDisplay.classList.add("is-ultra-compact");
      } else if (text.length > 11) {
        resultDisplay.classList.add("is-compact");
      }
    }
  }

  /**
   * Synchronizes the DOM display with the current calculator state.
   */
  function updateDisplay() {
    const formattedExpr = formatExpressionForDisplay(state.expression);

    if (state.errorMessage) {
      expressionDisplay.textContent = formattedExpr;
      renderResultText(state.errorMessage, { isError: true });
    } else if (state.justEvaluated && state.lastResult !== null) {
      expressionDisplay.textContent = `${formattedExpr} =`;
      renderResultText(formatNumberForDisplay(Number(state.lastResult)));
    } else if (state.expression === "") {
      expressionDisplay.textContent = "";
      renderResultText("0");
    } else {
      expressionDisplay.textContent = formattedExpr;

      const lastChar = state.expression[state.expression.length - 1];
      if (hasBinaryOperator(state.expression) && !isOperator(lastChar)) {
        const preview = evaluateExpression(state.expression);
        if (preview.error) {
          renderResultText("", { isPreview: true });
        } else {
          renderResultText(formatNumberForDisplay(preview.value), { isPreview: true });
        }
      } else if (state.expression === "-") {
        renderResultText("-");
      } else if (isOperator(lastChar)) {
        const withoutTrailingOp = state.expression.slice(0, -1);
        const partial = evaluateExpression(withoutTrailingOp);
        renderResultText(
          partial.error ? "" : formatNumberForDisplay(partial.value),
          { isPreview: true }
        );
      } else {
        renderResultText(state.expression);
      }
    }

    expressionDisplay.scrollLeft = expressionDisplay.scrollWidth;
    resultDisplay.scrollLeft = resultDisplay.scrollWidth;
  }

  /**
   * Briefly highlights the button corresponding to a keyboard key press.
   * @param {string} dataKey
   */
  function flashPressedButton(dataKey) {
    const button = keypad.querySelector(`[data-key="${CSS.escape(dataKey)}"]`);
    if (!button) {
      return;
    }
    button.classList.add("is-pressed");
    window.setTimeout(() => {
      button.classList.remove("is-pressed");
    }, 130);
  }

  /**
   * Handles click events from all calculator buttons via event delegation.
   */
  keypad.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }

    const { action, value } = button.dataset;

    switch (action) {
      case "digit":
        appendDigit(value);
        break;
      case "decimal":
        appendDecimal();
        break;
      case "operator":
        appendOperator(value);
        break;
      case "equals":
        handleEquals();
        break;
      case "backspace":
        handleBackspace();
        break;
      case "clear":
        handleClear();
        break;
      default:
        break;
    }
  });

  /**
   * Maps keyboard input to calculator actions while preserving browser shortcuts.
   */
  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    const { key } = event;

    if (key >= "0" && key <= "9") {
      event.preventDefault();
      appendDigit(key);
      flashPressedButton(key);
      return;
    }

    if (key === ".") {
      event.preventDefault();
      appendDecimal();
      flashPressedButton(".");
      return;
    }

    if (key === "+" || key === "-") {
      event.preventDefault();
      appendOperator(key);
      flashPressedButton(key);
      return;
    }

    if (key === "*" || key === "x" || key === "X") {
      event.preventDefault();
      appendOperator("×");
      flashPressedButton("*");
      return;
    }

    if (key === "/") {
      event.preventDefault();
      appendOperator("÷");
      flashPressedButton("/");
      return;
    }

    if (key === "Enter" || key === "=") {
      event.preventDefault();
      handleEquals();
      flashPressedButton("Enter");
      return;
    }

    if (key === "Backspace") {
      event.preventDefault();
      handleBackspace();
      flashPressedButton("Backspace");
      return;
    }

    if (key === "Escape" || key === "Delete" || key === "c" || key === "C") {
      event.preventDefault();
      handleClear();
      flashPressedButton("Escape");
    }
  });

  updateDisplay();
})();
