# Income & Expense Tracker

A responsive, browser-based personal cash flow tracker built with semantic HTML5, CSS3, and vanilla ES6+ JavaScript. Users can record income and expenses, view real-time balance summaries, filter or edit entries, and persist data locally in the browser.

## Live Demo

- **Live Link:** _Add your GitHub Pages / Netlify / Vercel URL here after deploying_

## Features

### Core Functionality
- **Add & Edit Transactions:** Record description, amount, type (Income/Expense), category, and date with inline validation and clear error messages.
- **Instant Summary Cards:** Displays Total Income, Total Expenses, and Current Balance, updating automatically on every change.
- **Transaction List & Filtering:** Visually distinguishes income (green) and expenses (red), supports editing and deleting entries, and includes search, type, and category filters.
- **Empty State:** Friendly feedback when no transactions exist or when filters return no matches.
- **Local Persistence:** Automatically saves transactions, theme preference, and selected currency in `localStorage`.

### Bonus Features
- **Dark / Light Mode Toggle:** Accessible theme switcher using CSS custom properties.
- **Category Breakdown Chart:** Pure CSS/JS horizontal bar breakdown of expenses by category.
- **CSV Export:** Downloads all recorded transactions as a properly escaped `.csv` file.
- **Live Currency Conversion:** Uses `fetch` with `async/await` (`open.er-api.com`) to display the current balance in a second currency (EUR, GBP, INR, CAD, JPY).

## Tech Stack

- **HTML5:** Semantic structure (`<header>`, `<main>`, `<section>`, `<form>`, `<footer>`), accessible `<label>`s, and ARIA live regions.
- **CSS3:** Flexbox & CSS Grid layout, custom properties for theming, and responsive breakpoints for desktop (`> 900px`), tablet (`<= 900px`), and mobile (`<= 600px`).
- **JavaScript (ES6+):** Modular functions, arrow functions, destructuring, template literals, array methods (`reduce`, `filter`, `map`, `sort`), `localStorage`, and `async/await`.

## Project Structure

```text
Expense_Tracker/
├── index.html      # Semantic HTML5 markup
├── style.css       # Responsive styles and light/dark themes
├── script.js       # Application state, DOM updates, validation, and bonus features
├── .gitignore      # Ignored OS and editor files
└── README.md       # Project documentation
```

## Getting Started

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd Expense_Tracker
   ```
2. Open `index.html` directly in any modern browser, or serve it locally:
   ```bash
   npx serve .
   ```

## Screenshots

_Add desktop and mobile screenshots here before final submission._

## AI Usage Note

AI assistance was used during development to structure the initial HTML/CSS/JS boilerplate, refine responsive breakpoints and accessible form validation, and review ES6+ helper functions. All code has been reviewed and organized for readability and maintainability.
