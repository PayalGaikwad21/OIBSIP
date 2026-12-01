# Modern Calculator — Oasis Infobyte Internship (Level 2, Task 1)

A modern, responsive, dark-themed calculator web application built with **HTML5**, **CSS3**, and **Vanilla JavaScript** for the **Oasis Infobyte Web Development & Designing Internship (Level 2, Task 1)**.

## Features

- **Dark Modern UI**: High-contrast dark slate interface with cyan-indigo accents, smooth hover/press transitions, and tabular numeric typography.
- **Dual-Line Display**: Shows both the active mathematical expression and a live calculation preview / final evaluated result.
- **Core Arithmetic Operations**: Addition (`+`), subtraction (`-`), multiplication (`×`), and division (`÷`) with full decimal support.
- **Operator Precedence**: Evaluates expressions according to standard mathematical order of operations (`×` and `÷` before `+` and `-`) using a Shunting-Yard parser — with zero use of `eval()` or `Function()`.
- **Operator Chaining**: Supports both multi-operator expressions (e.g., `5 + 3 × 2`) and continuing calculations directly from a previous result.
- **Decimal Accuracy**: Uses scaled integer arithmetic and precision normalization to prevent floating-point rounding artifacts (e.g., `0.1 + 0.2 = 0.3`).
- **Input Validation & Safety**:
  - Prevents multiple decimal points within a single number.
  - Prevents invalid operator sequences and incomplete expressions.
  - Handles division by zero gracefully with a friendly error message (`Cannot divide by 0`).
- **Clear & Backspace**: Full reset (`C`) and single-character editing (`⌫`).
- **Full Keyboard Support**:
  - `0`–`9` and `.`: Digits and decimal point
  - `+`, `-`, `*` (`x`), `/`: Arithmetic operators
  - `Enter` or `=`: Evaluate expression
  - `Backspace`: Remove last character
  - `Escape`, `Delete`, or `C`: Clear display
- **Responsive Design**: CSS Grid keypad and fluid sizing tailored for desktop, tablet, and mobile screens.

## Technologies Used

- **HTML5** — Semantic structure and accessible button/display markup (`index.html`)
- **CSS3** — CSS Grid layout, custom properties, glassmorphic dark surface, animations, and responsive media queries (`style.css`)
- **Vanilla JavaScript (ES6+)** — DOM event delegation (`addEventListener`), keyboard listeners, tokenizer, Shunting-Yard infix-to-postfix converter, and postfix evaluator (`script.js`)

## Project Structure

```text
WebDev-L2-Calculator/
├── index.html   # Calculator markup, display region, and keypad buttons
├── style.css    # Dark theme styling, CSS Grid layout, and responsiveness
├── script.js    # Expression parser, precedence evaluator, and event handlers
└── README.md    # Project overview, features, and run instructions
```

## How to Run Locally

### Option 1: Open directly in your browser
1. Navigate to the `WebDev-L2-Calculator` folder.
2. Double-click `index.html` (or open it in Chrome, Edge, or Firefox).

### Option 2: Run with a local static server
```bash
cd WebDev-L2-Calculator
python -m http.server 8000
```
Then visit `http://localhost:8000` in your browser.
