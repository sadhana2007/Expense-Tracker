<h1 align="center">🔮 FinFlow</h1>
<p align="center">
  <strong>A premium, responsive, offline-first personal financial management dashboard.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5 Badge"/>
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3 Badge"/>
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript Badge"/>
  <img src="https://img.shields.io/badge/Chart.js-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white" alt="Chart.js Badge"/>
  <img src="https://img.shields.io/badge/Local_Storage-0052CC?style=for-the-badge&logo=mongodb&logoColor=white" alt="Local Storage Badge"/>
</p>

<p align="center">
  <a href="#-key-features">Key Features</a> •
  <a href="#-architecture--technical-highlights">Technical Highlights</a> •
  <a href="#-user-interface-design">UI/UX Design</a> •
  <a href="#-getting-started">Getting Started</a> •
  <a href="#-project-structure">Structure</a>
</p>

---

## 🌟 Introduction

**FinFlow** is a modern Single Page Application (SPA) designed to help users take control of their personal finances. Unlike typical expense trackers that look like spreadsheets, FinFlow is engineered with a focus on visual excellence, rich micro-animations, glassmorphic styling, and intelligent Client-Side Financial Analysis. 

It runs entirely in the client browser with zero server dependencies, storing transaction states inside browser local storage and compiling custom financial insights on the fly.

---

## ⚡ Key Features

<table>
  <tr>
    <td width="50%">
      <h3>📊 High-Fidelity Overview</h3>
      <ul>
        <li><strong>Balance & Savings Meter</strong>: Real-time net balance calculations, including a dynamic savings-rate progress bar that shifts color indicators as your margin improves.</li>
        <li><strong>Financial Cards</strong>: Modern layout showing total income, total expenses, and net savings at a glance.</li>
      </ul>
    </td>
    <td width="50%">
      <h3>🖊️ Complete Transaction Ledger</h3>
      <ul>
        <li><strong>Full CRUD Operations</strong>: Add, edit, and delete transactions with ease. Modals adapt dynamically to the selection type.</li>
        <li><strong>Deep Search & Filters</strong>: Filter by transaction types (Income or Expense), categories, and search terms simultaneously.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>📈 Dynamic Data Visualization</h3>
      <ul>
        <li><strong>Category Distribution</strong>: Interactive Chart.js doughnut chart breaking down expenses by category with matching HSL colors.</li>
        <li><strong>Income vs Expense Trends</strong>: Dual-axis monthly comparison bar charts that rebuild on theme swaps.</li>
      </ul>
    </td>
    <td width="50%">
      <h3>🧠 Autonomous Insights Engine</h3>
      <ul>
        <li><strong>Category Warnings</strong>: Alerts you immediately when category spending nears or exceeds predefined budgets.</li>
        <li><strong>Flow Recommendations</strong>: Context-aware advice depending on whether your budget is in surplus or deficit.</li>
      </ul>
    </td>
  </tr>
</table>

---

## ⚙️ Technical Highlights

### ⚡ Offline-First State Synchronization
FinFlow handles application state using an event-driven design. The Javascript engine synchronizes the array of transactions with Local Storage on every update, ensuring that data is never lost, even if the browser closes unexpectedly.
```javascript
// State engine sync example
state.transactions = JSON.parse(localStorage.getItem('finflow_transactions')) || DEMO_DATA;
localStorage.setItem('finflow_transactions', JSON.stringify(state.transactions));
```

### 🌓 Dual HSL-Theme Engine
The dark-mode first design is built entirely on custom CSS variables utilizing structured Hue-Saturation-Lightness (HSL) coordinate definitions. When toggling the theme, colors shift instantly without flickering, and Chart.js instances are destroyed and repainted with high-contrast text coordinates matched to the active theme.

### 📱 Responsive Component Adaptability
The application layout shifts between desktop and mobile viewport configurations using pure CSS media queries:
* **Desktop View**: Wide sidebar navigation, 4-column summary cards, and a dual-column split dashboard (recent history alongside charts).
* **Mobile View**: Hides the sidebar in favor of an ergonomic bottom navigation drawer, scales summary grids down, and redirects quick actions to a central floating action button.

---

## 🎨 User Interface Design

- **Glassmorphic Elements**: Cards use semi-transparent background blends (`rgba(25, 27, 44, 0.4)`), thin high-contrast borders, and `backdrop-filter: blur(12px)`.
- **Micro-Animations**: Custom scale animations on primary buttons (`scale(0.98)` on click), slide-in toast notifications, and hover translate shifts (`translateY(-5px)`) on key summary cards.
- **Modern Typography**: Integrated the clean, geometric humanist font **Plus Jakarta Sans** for maximum numerical and textual legibility.

---

## 🚀 Getting Started

No configuration required. 

### 1. Clone & Run
```bash
# Clone the repository
git clone https://github.com/your-username/finflow.git

# Open the directory
cd finflow

# Open index.html in any browser (or double click file in file explorer)
start index.html
```

### 2. Seeding Demo Data
To help you explore the features immediately, the application seeds realistic financial entries (Salary, Rent, Groceries, Utilities, Subscriptions, and Freelance Earnings) upon the first launch.

---

## 📂 Project Structure

```text
├── index.html     # Semantic nodes, layout views, and CDN scripts
├── styles.css     # Design systems, HSL theme mappings, and media queries
├── app.js         # State architecture, CRUD handlers, Chart.js managers, & insight engines
└── README.md      # Detailed documentation
```

---

## 📝 License
This project is open-source and available under the [MIT License](LICENSE).
