# DeskAI: Smart Customer Helpdesk

An interactive, full-stack AI-assisted customer support workspace. This platform allows customers to submit service tickets, which are then analyzed automatically by a backend classification engine for urgency, categorized by department, and provided with an automated email draft response. Support agents log in to a secure dashboard to review, edit, and send the replies.

## Key Features

- **Public Ticket Submission Portal:** Customers can input their emails and request details.
- **AI Classification Engine:** Automatically flags urgency levels (Low, Medium, High) and assigns appropriate categories (e.g., Billing, Bug, Technical Support) using text classification analysis.
- **Auto-Generated Response Drafts:** Pre-writes polite, context-appropriate responses based on issue details.
- **Secure Agent Portal:** Standard username/password login interface (`admin` / `password123`).
- **Comprehensive Admin Dashboard:** An interactive dark-mode grid display to read, edit, and resolve tickets.
- **SQLite Persistence:** A local relational SQL database that stores ticket status, category history, and metadata.

## Technology Stack

- **Frontend:** Vanilla HTML5, CSS3, ES6 JavaScript. Styled with modern custom CSS variables, flexbox grids, and glassmorphism styling.
- **Backend:** Node.js, Express.js (REST API architecture).
- **Database:** SQLite (persisted in a local `tickets.db` file).

## Project Structure

```text
deskai/
├── public/
│   ├── index.html       # Public ticket submission form
│   ├── login.html       # Agent authentication gateway
│   ├── dashboard.html   # Helpdesk admin workspace
│   ├── style.css        # Premium dark-mode UI stylesheet
│   └── app.js           # Frontend client logic & API fetches
├── server.js            # Express server, SQLite routes, and AI classification logic
├── package.json         # Node.js dependencies
└── README.md            # Project documentation (this file)
```

## Running the Application Locally

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Start the Server:**
   ```bash
   npm start
   ```
   The server will start running on `http://localhost:3000`.

3. **Usage Flow:**
   - Submit tickets at `http://localhost:3000/index.html`.
   - Log in at `http://localhost:3000/login.html` using credentials:
     - **Username:** `admin`
     - **Password:** `password123`
   - Manage tickets in the dashboard at `http://localhost:3000/dashboard.html`.
