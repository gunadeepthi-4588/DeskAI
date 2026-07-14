let allTickets = [];
let selectedTicketId = null;

// Initialize Dashboard when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  // Set agent profile name from storage
  const savedUser = localStorage.getItem('deskai_user') || 'Support Agent';
  const nameEl = document.getElementById('agentName');
  if (nameEl) nameEl.textContent = savedUser;

  // Load ticket inbox list from the backend
  fetchTickets();
});

// Fetch tickets from our database API
async function fetchTickets() {
  try {
    const response = await fetch('/api/tickets');
    const data = await response.json();
    
    if (data.success) {
      allTickets = data.tickets;
      renderTicketList(allTickets);
      updateStatistics(allTickets);
      
      // If a ticket was previously selected, re-select it to update data
      if (selectedTicketId !== null) {
        const stillExists = allTickets.find(t => t.id === selectedTicketId);
        if (stillExists) {
          selectTicket(selectedTicketId);
        }
      }
    } else {
      console.error('Error fetching tickets:', data.error);
    }
  } catch (err) {
    console.error('Network error fetching tickets:', err);
  }
}

// Render the sidebar ticket cards
function renderTicketList(tickets) {
  const ticketList = document.getElementById('ticketList');
  if (!ticketList) return;

  if (tickets.length === 0) {
    ticketList.innerHTML = '<div class="empty-list-placeholder">No tickets in queue.</div>';
    return;
  }

  ticketList.innerHTML = '';
  tickets.forEach(ticket => {
    // Create card wrapper
    const card = document.createElement('div');
    card.className = `ticket-card ${selectedTicketId === ticket.id ? 'active' : ''} ${ticket.status === 'Resolved' ? 'resolved-card' : ''}`;
    card.onclick = () => selectTicket(ticket.id);

    // Assign badge colors based on urgency
    let urgencyClass = 'tag-low';
    if (ticket.urgency === 'High') urgencyClass = 'tag-high';
    else if (ticket.urgency === 'Medium') urgencyClass = 'tag-med';

    // Format truncated body snippet
    const bodySnippet = ticket.message.length > 55 ? ticket.message.substring(0, 55) + '...' : ticket.message;

    card.innerHTML = `
      <div class="card-meta">
        <span class="card-email">${ticket.email}</span>
        <span class="card-status ${ticket.status === 'Resolved' ? 'status-resolved' : 'status-open'}">${ticket.status.toUpperCase()}</span>
      </div>
      <p class="card-snippet">${bodySnippet}</p>
      <div class="card-tags-row">
        <span class="tag ${urgencyClass}">${ticket.urgency}</span>
        <span class="tag tag-dept">${ticket.category}</span>
      </div>
    `;

    ticketList.appendChild(card);
  });
}

// Update the statistics cards in the sidebar
function updateStatistics(tickets) {
  const totalTicketsCount = document.getElementById('totalTicketsCount');
  const highUrgencyCount = document.getElementById('highUrgencyCount');

  if (!totalTicketsCount || !highUrgencyCount) return;

  const total = tickets.length;
  const highUrgent = tickets.filter(t => t.urgency === 'High' && t.status === 'Open').length;

  totalTicketsCount.textContent = total;
  highUrgencyCount.textContent = highUrgent;
}

// Display the selected ticket details in the workspace
function selectTicket(id) {
  selectedTicketId = id;
  const ticket = allTickets.find(t => t.id === id);

  if (!ticket) return;

  // Set active class in sidebar items
  const cards = document.querySelectorAll('.ticket-card');
  cards.forEach(c => c.classList.remove('active'));
  
  // Update UI Panels
  document.getElementById('emptyWorkspace').classList.add('hidden');
  
  const workspace = document.getElementById('activeWorkspace');
  workspace.classList.remove('hidden');

  // Fill in ticket details
  document.getElementById('displayTicketId').textContent = `#${ticket.id}`;
  document.getElementById('displayEmail').textContent = ticket.email;
  document.getElementById('displayMessage').textContent = ticket.message;
  document.getElementById('displayCategory').textContent = ticket.category;
  
  const urgencyEl = document.getElementById('displayUrgency');
  urgencyEl.textContent = ticket.urgency;
  
  // Style urgency value dynamically
  urgencyEl.className = 'box-value';
  if (ticket.urgency === 'High') urgencyEl.classList.add('color-high');
  else if (ticket.urgency === 'Medium') urgencyEl.classList.add('color-med');
  else urgencyEl.classList.add('color-low');

  // Format creation timestamp
  const dateObj = new Date(ticket.created_at || Date.now());
  const dateFormatted = dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  document.getElementById('displayDate').textContent = dateFormatted;

  // Setup response editor
  const textarea = document.getElementById('draftTextarea');
  textarea.value = ticket.ai_draft;

  // Handle status indicators & disable inputs if already resolved
  const statusBadge = document.getElementById('displayStatus');
  const actionContainer = document.getElementById('draftActionContainer');

  statusBadge.className = 'ticket-status-badge';
  if (ticket.status === 'Resolved') {
    statusBadge.textContent = 'RESOLVED';
    statusBadge.classList.add('resolved-badge');
    textarea.disabled = true;
    actionContainer.innerHTML = '<div class="resolution-notice">✓ This ticket has been resolved and the response was sent.</div>';
  } else {
    statusBadge.textContent = 'OPEN';
    statusBadge.classList.add('open-badge');
    textarea.disabled = false;
    actionContainer.innerHTML = `
      <button onclick="resolveTicket()" class="btn-primary btn-resolve" id="sendBtn">
        <span>Approve & Send Resolution</span>
      </button>
    `;
  }

  // Highlight selected card in list
  fetchTicketsQuietly();
}

// Fetch tickets quietly without resetting selected state (to keep sidebar active state correct)
async function fetchTicketsQuietly() {
  try {
    const response = await fetch('/api/tickets');
    const data = await response.json();
    if (data.success) {
      allTickets = data.tickets;
      updateStatistics(allTickets);
      
      // Update list elements without destroying selection
      const listContainer = document.getElementById('ticketList');
      const children = listContainer.children;
      allTickets.forEach((ticket, idx) => {
        const child = children[idx];
        if (child && child.classList) {
          if (ticket.id === selectedTicketId) {
            child.classList.add('active');
          } else {
            child.classList.remove('active');
          }
          if (ticket.status === 'Resolved') {
            child.classList.add('resolved-card');
            const badge = child.querySelector('.card-status');
            if (badge) {
              badge.textContent = 'RESOLVED';
              badge.className = 'card-status status-resolved';
            }
          }
        }
      });
    }
  } catch (err) {
    console.error(err);
  }
}

// Mark ticket as resolved and send edited draft to DB
async function resolveTicket() {
  if (selectedTicketId === null) return;

  const sendBtn = document.getElementById('sendBtn');
  const draftText = document.getElementById('draftTextarea').value;

  if (!draftText.trim()) {
    alert('Please enter a response draft before sending.');
    return;
  }

  sendBtn.disabled = true;
  sendBtn.innerHTML = 'Sending response...';

  try {
    const response = await fetch(`/api/tickets/${selectedTicketId}/resolve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ final_draft: draftText })
    });

    const data = await response.json();

    if (data.success) {
      // Reload tickets and reset dashboard panel
      await fetchTickets();
      selectTicket(selectedTicketId);
    } else {
      alert('Error resolving ticket: ' + data.error);
      sendBtn.disabled = false;
      sendBtn.innerHTML = 'Approve & Send Resolution';
    }
  } catch (err) {
    console.error(err);
    alert('Failed to connect to server.');
    sendBtn.disabled = false;
    sendBtn.innerHTML = 'Approve & Send Resolution';
  }
}

// Live filtering of the ticket list based on user search input
function filterTickets() {
  const query = document.getElementById('searchBar').value.toLowerCase();
  const filtered = allTickets.filter(t => 
    t.email.toLowerCase().includes(query) || 
    t.message.toLowerCase().includes(query)
  );
  renderTicketList(filtered);
}

// Sign out from the workspace
function logout() {
  localStorage.removeItem('deskai_authenticated');
  localStorage.removeItem('deskai_user');
  window.location.href = 'login.html';
}
