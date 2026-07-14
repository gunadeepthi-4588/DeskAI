const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Enable JSON parser to read incoming request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve all frontend files in the "public" folder automatically
app.use(express.static(path.join(__dirname, 'public')));

// Connect to SQLite Database (creates a file called tickets.db in this folder)
const db = new sqlite3.Database(path.join(__dirname, 'tickets.db'), (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('Connected to SQLite Database: tickets.db');
    createDatabaseSchema();
  }
});

// Setup the database table
function createDatabaseSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL,
      urgency TEXT NOT NULL,
      ai_draft TEXT NOT NULL,
      status TEXT DEFAULT 'Open',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating database table:', err.message);
    } else {
      console.log('Database tables verified/created successfully.');
      insertDummyTicketsIfEmpty();
    }
  });
}

// Pre-fill some cool dummy tickets if the database is brand new, so the dashboard looks loaded
function insertDummyTicketsIfEmpty() {
  db.get("SELECT COUNT(*) AS count FROM tickets", [], (err, row) => {
    if (err) return console.error(err.message);
    
    if (row.count === 0) {
      console.log('Inserting initial mock tickets into database...');
      const dummyTickets = [
        {
          email: 'sarah.jones@example.com',
          message: 'Help, I cannot log in! It keeps telling me "incorrect password" even though I reset it twice today. My account might be locked.',
          category: 'Account Access',
          urgency: 'High',
          ai_draft: 'Hi Sarah, thank you for reaching out. I have checked your account status and verified it was temporarily locked due to multiple login failures. I have unlocked your account and sent a secure reset link to your registered email. Let us know if you continue to experience issues.'
        },
        {
          email: 'johndoe@example.com',
          message: 'Hi, I saw a duplicate transaction on my bank statement. I was charged $49.00 twice on July 12th for my premium subscription. Can you please check and refund one of them?',
          category: 'Billing & Payments',
          urgency: 'High',
          ai_draft: 'Hi John, thank you for alerting us. I have investigated your account history and confirmed that a duplicate billing event occurred on July 12th. I have initiated a refund of $49.00 back to your original payment method. Please allow 3-5 business days for it to appear on your statement.'
        },
        {
          email: 'dev_alex@example.com',
          message: 'The website page crashes when I try to export my report to PDF format. I am using Chrome browser on Mac OS. The console shows a 500 error.',
          category: 'Technical Support',
          urgency: 'Medium',
          ai_draft: 'Hi Alex, thank you for submitting this bug report. We appreciate the browser and error details. Our engineering team is currently investigating the PDF exporter server crash. We will update you as soon as a fix is deployed. Apologies for the inconvenience.'
        }
      ];

      const stmt = db.prepare(`
        INSERT INTO tickets (email, message, category, urgency, ai_draft, status)
        VALUES (?, ?, ?, ?, ?, 'Open')
      `);

      dummyTickets.forEach(t => {
        stmt.run(t.email, t.message, t.category, t.urgency, t.ai_draft);
      });
      stmt.finalize();
      console.log('Mock tickets successfully loaded.');
    }
  });
}

/**
 * AI Simulation Engine (Keyword Classifier)
 * This function acts like an AI agent, reading the customer text,
 * categorizing it, finding urgency, and drafting the response.
 */
function analyzeTicket(email, message) {
  const text = message.toLowerCase();
  let category = 'General Inquiry';
  let urgency = 'Low';
  let ai_draft = '';

  // 1. Account Access checks
  if (text.includes('password') || text.includes('login') || text.includes('log in') || text.includes('sign in') || text.includes('lock') || text.includes('access')) {
    category = 'Account Access';
    urgency = 'High';
    ai_draft = `Hi there,

Thank you for contacting support. I understand you are having trouble accessing your account.

I have checked our logs and verified your account status. I have unlocked your account access keys and cleared any failed login tokens. 

Please try logging in again. If you still have trouble, you can reset your password using the password recovery tool on the sign-in page. Let us know if you need further help.

Best regards,
DeskAI Support Agent`;
  }
  // 2. Billing & Payments checks
  else if (text.includes('charge') || text.includes('refund') || text.includes('billing') || text.includes('payment') || text.includes('money') || text.includes('price') || text.includes('subscription') || text.includes('double')) {
    category = 'Billing & Payments';
    urgency = 'High';
    ai_draft = `Hi there,

Thank you for reaching out regarding this billing matter.

I have located your recent invoice details in our payments database. I am investigating the charges and will issue a refund for any duplicate transaction immediately. You will receive a separate confirmation email once the transaction refund is processed.

Please let us know if you have any other billing questions.

Best regards,
DeskAI Billing Team`;
  }
  // 3. Technical Support / Bug checks
  else if (text.includes('bug') || text.includes('crash') || text.includes('error') || text.includes('broken') || text.includes('fail') || text.includes('slow') || text.includes('not working')) {
    category = 'Technical Support';
    urgency = 'Medium';
    ai_draft = `Hi there,

Thank you for reporting this issue. I am sorry to hear that the application is not working as expected.

I have forwarded this ticket to our technical development team along with the details you provided. They are reviewing our system error logs to pinpoint the issue. 

We will follow up with you as soon as we have a fix or need more diagnostic info. Thank you for your patience.

Best regards,
DeskAI Support Team`;
  }
  // 4. Default: General Inquiry
  else {
    category = 'General Inquiry';
    urgency = 'Low';
    ai_draft = `Hi there,

Thank you for your message. 

We have received your request and our support desk has created a service ticket. A member of our team is reviewing your inquiry and will follow up with you shortly (usually within 24 business hours).

Thank you for your patience!

Best regards,
DeskAI Support Agent`;
  }

  return { category, urgency, ai_draft };
}

// ================= API ENDPOINTS =================

// 1. Authenticate login credentials
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === 'password123') {
    return res.json({ success: true, user: 'Support Agent' });
  }
  return res.status(401).json({ success: false, error: 'Invalid username or password' });
});

// 2. Public customer endpoint to submit a ticket
app.post('/api/tickets', (req, res) => {
  const { email, message } = req.body;
  
  if (!email || !message) {
    return res.status(400).json({ success: false, error: 'Email and message are required' });
  }

  // Run our AI classification helper
  const analysis = analyzeTicket(email, message);

  const query = `
    INSERT INTO tickets (email, message, category, urgency, ai_draft, status)
    VALUES (?, ?, ?, ?, ?, 'Open')
  `;

  db.run(query, [email, message, analysis.category, analysis.urgency, analysis.ai_draft], function(err) {
    if (err) {
      console.error('Error inserting ticket:', err.message);
      return res.status(500).json({ success: false, error: 'Database saving failed' });
    }
    
    res.json({
      success: true,
      ticket: {
        id: this.lastID,
        email,
        message,
        category: analysis.category,
        urgency: analysis.urgency,
        ai_draft: analysis.ai_draft,
        status: 'Open'
      }
    });
  });
});

// 3. Fetch all tickets (in real-world, this would require auth)
app.get('/api/tickets', (req, res) => {
  const query = `
    SELECT * FROM tickets 
    ORDER BY 
      CASE WHEN status = 'Open' THEN 1 ELSE 2 END,
      created_at DESC
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error(err.message);
      return res.status(500).json({ success: false, error: 'Failed to retrieve tickets' });
    }
    res.json({ success: true, tickets: rows });
  });
});

// 4. Resolve a ticket (save updated draft and set status to Resolved)
app.post('/api/tickets/:id/resolve', (req, res) => {
  const ticketId = req.params.id;
  const { final_draft } = req.body;

  if (!final_draft) {
    return res.status(400).json({ success: false, error: 'Final response draft is required' });
  }

  const query = `
    UPDATE tickets 
    SET status = 'Resolved', ai_draft = ? 
    WHERE id = ?
  `;

  db.run(query, [final_draft, ticketId], function(err) {
    if (err) {
      console.error(err.message);
      return res.status(500).json({ success: false, error: 'Database update failed' });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ success: false, error: 'Ticket not found' });
    }

    res.json({ success: true, message: `Ticket #${ticketId} marked as Resolved.` });
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`================================================`);
  console.log(` DeskAI Server is running!`);
  console.log(` Open customer portal: http://localhost:${PORT}/index.html`);
  console.log(` Open agent portal:    http://localhost:${PORT}/login.html`);
  console.log(`================================================`);
});
