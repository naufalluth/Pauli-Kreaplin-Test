# Kraepelin & Pauli Test Practice App

A modern, high-performance web application designed to help users practice for the **Kraepelin** and **Pauli** psychological and psychometric tests. Built with **Next.js 16.3.0** (App Router), this application provides a highly customizable and realistic testing environment right in your browser.

## 🚀 Features

### 🧠 Two Distinct Test Modes
*   **Kraepelin Test:** Add numbers from **bottom to top**. You have a set interval (e.g., 15 seconds) to complete as many as possible before the examiner calls "Pindah" (Next Column).
*   **Pauli Test:** Add numbers from **top to bottom**. A marathon-style test where you work continuously across the grid for a set total time (e.g., 5, 10, or 60 minutes).

### ⚙️ Customizable Setup
Before starting a test, you can configure the environment to match your specific practice needs:
*   **Custom Timers:** Adjust column intervals for Kraepelin or total duration for Pauli.
*   **Focus Modes:** Choose between **Show All Columns** (classic paper simulation) or **Single Column Focus** (hides peripheral numbers to prevent distraction).
*   **Audio Cues:** Toggle the "Pindah" (column shift) beep sound on or off.
*   **Blind Mode:** Toggle off the live red error highlights to simulate a real paper test where you don't receive instant feedback, forcing you to rely on confidence.

### 📊 Advanced Analytics & Dashboard
Your test results are saved locally and visualized on a dynamic dashboard.
*   **Work Curve Tracking:** Visualizes your performance (correct answers per column) over time.
*   **Fatigue & Error Detection:** The chart dynamically changes color! **Blue** segments indicate stability or improvement. **Red** segments highlight where you experienced fatigue (dropping correct answers) or made consecutive errors.

### 🌗 Global Theming & UI
*   Clean, minimalistic design to maximize focus and reduce cognitive load.
*   **Light & Dark Mode** support via a global toggle that remembers your preferences.
*   Built entirely with raw CSS modules (No Tailwind) for ultra-fast, predictable styling.

## 💻 Tech Stack
*   **Framework:** [Next.js](https://nextjs.org/) (Version 16.3.0)
*   **Routing:** App Router
*   **Language:** TypeScript
*   **Styling:** Vanilla CSS Modules (`data-theme` variable strategy)
*   **Charts:** [Recharts](https://recharts.org/)

## 🛠️ Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 🎮 How to Play
1. Select your desired test mode from the home screen.
2. Configure your test settings (timers, focus mode, sound).
3. Once the test starts, use your keyboard's **Number Pad / Number Keys (0-9)** to input the last digit of the sum of the two vertically adjacent numbers.
4. *Optional:* Press the **Right Arrow** key to manually advance to the next column if you finish early.
5. Review your Work Curve on the dashboard after the test concludes!
