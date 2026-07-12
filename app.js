const defaultState = {
  assets: [
    { id: 1, name: 'MacBook Pro 14”', tag: 'AF-0102', category: 'Electronics', location: 'HQ · Floor 3', status: 'Allocated', condition: 'Excellent', holder: 'Priya Sharma', department: 'Engineering', returnDate: '2026-07-10', icon: '▰' },
    { id: 2, name: 'Sony A7 IV Camera', tag: 'AF-0088', category: 'Equipment', location: 'Studio A', status: 'Available', condition: 'Good', icon: '◉' },
    { id: 3, name: 'Herman Miller Aeron', tag: 'AF-0041', category: 'Furniture', location: 'HQ · Floor 2', status: 'Allocated', condition: 'Excellent', holder: 'Maya Patel', department: 'Design', returnDate: '2026-07-15', icon: '▤' },
    { id: 4, name: 'Ford Transit Van', tag: 'AF-0017', category: 'Vehicle', location: 'Parking Bay 4', status: 'Under Maintenance', condition: 'Fair', icon: '▱' },
    { id: 5, name: 'iPad Pro 12.9”', tag: 'AF-0114', category: 'Electronics', location: 'HQ · Floor 3', status: 'Allocated', condition: 'Excellent', holder: 'Raj Verma', department: 'Operations', returnDate: '2026-07-29', icon: '▰' },
    { id: 6, name: 'Atlas Meeting Room', tag: 'AF-ROOM-01', category: 'Equipment', location: 'HQ · Floor 1', status: 'Available', condition: 'Excellent', bookable: true, icon: '▦' },
    { id: 7, name: 'Studio A', tag: 'AF-ROOM-03', category: 'Equipment', location: 'HQ · Floor 2', status: 'Available', condition: 'Excellent', bookable: true, icon: '▦' }
  ],
  bookings: [
    { resource: 'Atlas Meeting Room', booker: 'Maya Patel', date: '2026-07-12', start: '10:00', end: '11:00', status: 'Upcoming' },
    { resource: 'Studio A', booker: 'Design team', date: '2026-07-12', start: '11:30', end: '13:00', status: 'Upcoming' },
    { resource: 'Atlas Meeting Room', booker: 'Engineering', date: '2026-07-12', start: '14:00', end: '15:00', status: 'Upcoming' },
    { resource: 'Ford Transit Van', booker: 'Operations', date: '2026-07-12', start: '16:00', end: '18:00', status: 'Upcoming' }
  ],
  maintenance: [
    { id: 1, asset: 'Ford Transit Van', issue: 'Brake inspection and dashboard warning light', priority: 'High', status: 'Pending', requester: 'Raj Verma' },
    { id: 2, asset: 'Sony A7 IV Camera', issue: 'Sensor cleaning and focus calibration', priority: 'Medium', status: 'In Progress', requester: 'Maya Patel' }
  ],
  activities: [
    { icon: '⇄', title: 'MacBook Pro allocated to Priya Sharma', detail: 'By Arjun Mehta · Engineering', time: '12m ago' },
    { icon: '⌁', title: 'Maintenance request raised for Ford Transit', detail: 'High priority · awaiting approval', time: '42m ago' },
    { icon: '◴', title: 'Atlas Room booking confirmed', detail: 'Engineering · 14:00 — 15:00', time: '1h ago' },
    { icon: '◎', title: 'Audit discrepancy flagged', detail: 'AF-0072 · HQ Floor 2', time: '2h ago' }
  ]
};

const storageKey = 'assetflow-demo-state-v1';
let state;
try { state = JSON.parse(localStorage.getItem(storageKey)) || structuredClone(defaultState); } catch { state = structuredClone(defaultState); }
let liveTimer;
let selectedAssetId;

const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];
const today = '2026-07-12';

function save() { localStorage.setItem(storageKey, JSON.stringify(state)); }
function tagClass(status) { return ({ Available: 'available', Allocated: 'allocated', 'Under Maintenance': 'maintenance', Lost: 'lost', Pending: 'maintenance', Approved: 'allocated', 'In Progress': 'progress', Resolved: 'available' })[status] || 'available'; }
function statusChip(status) { return `<span class="status-chip ${tagClass(status)}">${status}</span>`; }
function assetIcon(asset) { return `<span class="asset-thumb">${asset.icon || (asset.category === 'Vehicle' ? '▱' : asset.category === 'Furniture' ? '▤' : '▣')}</span>`; }
function addActivity(icon, title, detail) { state.activities.unshift({ icon, title, detail, time: 'Just now' }); state.activities = state.activities.slice(0, 7); }
function toast(message) { const node = $('#toast'); node.textContent = message; node.classList.add('show'); clearTimeout(window.toastTimer); window.toastTimer = setTimeout(() => node.classList.remove('show'), 3300); }

function renderKPIs() {
  const available = state.assets.filter(asset => asset.status === 'Available').length + 43;
  const allocated = state.assets.filter(asset => asset.status === 'Allocated').length + 6;
  const maintenance = state.maintenance.filter(item => item.status !== 'Resolved').length;
  $('#available-kpi').textContent = available;
  $('#allocated-kpi').textContent = allocated;
  $('#maintenance-kpi').textContent = maintenance;
  $('#booking-kpi').textContent = state.bookings.filter(item => item.date === today).length;
  $('#asset-count').textContent = state.assets.length + 55;
  $('#maintenance-count').textContent = maintenance;
  $('#pending-maintenance').textContent = state.maintenance.filter(item => item.status === 'Pending').length;
}

function renderDashboard() {
  const allocations = state.assets.filter(asset => asset.status === 'Allocated');
  $('#returns-list').innerHTML = allocations.slice(0, 3).map(asset => {
    const overdue = asset.returnDate < today;
    return `<div class="return-row">${assetIcon(asset)}<div class="return-info"><strong>${asset.name}</strong><span>${asset.holder} · ${asset.department}</span></div><span class="${overdue ? 'due' : 'upcoming'}">${overdue ? 'OVERDUE ' : 'DUE '}${formatDate(asset.returnDate)}</span></div>`;
  }).join('') || '<p class="muted">No active allocations.</p>';
  $('#activity-list').innerHTML = state.activities.slice(0, 4).map(activity => `<div class="activity-row"><span class="activity-icon">${activity.icon}</span><div class="activity-info"><strong>${activity.title}</strong><span>${activity.detail}</span></div><time>${activity.time}</time></div>`).join('');
  $('#recent-assets').innerHTML = state.assets.slice(0, 5).map(asset => `<tr><td><div class="asset-cell">${assetIcon(asset)}<div><strong>${asset.name}</strong><small>${asset.category}</small></div></div></td><td>${asset.tag}</td><td>${asset.holder || asset.location}</td><td>${statusChip(asset.status)}</td><td>${asset.condition}</td><td><button class="table-action" data-asset-action="view" data-id="${asset.id}">View</button></td></tr>`).join('');
}

function renderAssets() {
  const query = ($('#asset-search')?.value || '').trim().toLowerCase();
  const selectedStatus = $('#status-filter')?.value || '';
  const filtered = state.assets.filter(asset => !selectedStatus || asset.status === selectedStatus).filter(asset => !query || [asset.name, asset.tag, asset.category, asset.location, asset.serial].join(' ').toLowerCase().includes(query));
  $('#asset-table').innerHTML = filtered.map(asset => `<tr><td><div class="asset-cell">${assetIcon(asset)}<div><strong>${asset.name}</strong><small>${asset.serial || asset.category}</small></div></div></td><td>${asset.tag}</td><td>${asset.category}</td><td>${asset.location}</td><td>${statusChip(asset.status)}</td><td>${asset.condition}</td><td><button class="table-action" data-asset-action="view" data-id="${asset.id}">Details</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted">No assets match this search.</td></tr>';
}

function renderAllocations() {
  const allocations = state.assets.filter(asset => asset.status === 'Allocated');
  $('#allocation-table').innerHTML = allocations.map(asset => `<tr><td><div class="asset-cell">${assetIcon(asset)}<div><strong>${asset.name}</strong><small>${asset.tag}</small></div></div></td><td><strong>${asset.holder}</strong></td><td>${asset.department}</td><td>${formatDate(asset.returnDate)}</td><td>${asset.returnDate < today ? '<span class="status-chip lost">Overdue</span>' : statusChip('Allocated')}</td><td><button class="table-action" data-return-id="${asset.id}">Mark returned</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">No assets are currently allocated.</td></tr>';
}

function renderBookings() {
  const bookings = state.bookings.filter(item => item.date === today && item.status !== 'Cancelled').sort((a, b) => a.start.localeCompare(b.start));
  $('#booking-total').textContent = `${bookings.length} booking${bookings.length === 1 ? '' : 's'}`;
  $('#booking-list').innerHTML = bookings.map((item, index) => `<article class="booking-card"><div class="booking-card-top"><strong>${item.resource}</strong>${statusChip(item.status)}</div><p>${item.booker}</p><div class="booking-footer"><span class="booking-time">${item.start} — ${item.end}</span><button class="booking-cancel" data-booking-index="${state.bookings.indexOf(item)}">Cancel booking</button></div></article>`).join('') || '<p class="muted">No bookings scheduled today.</p>';
  const dates = Array.from({ length: 31 }, (_, index) => index + 1);
  $('#calendar-dates').innerHTML = [...Array(2).fill('<span class="muted-day"></span>'), ...dates.map(day => `<span class="${day === 12 ? 'selected' : [8, 12, 16, 24].includes(day) ? 'has-booking' : ''}">${day}</span>`), ...Array(2).fill('<span class="muted-day"></span>')].join('');
}

const reportData = {
  '6m': { values: [35, 49, 41, 68, 59, 86], labels: ['FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL'], trend: '↑ 18.2%', insight: 'July is trending above the six-month operational baseline.' },
  '30d': { values: [44, 53, 49, 68, 71, 83], labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'NOW'], trend: '↑ 9.6%', insight: 'Utilization climbed after the latest equipment refresh.' },
  '7d': { values: [59, 66, 45, 74, 82, 61, 89], labels: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'], trend: '↑ 6.8%', insight: 'Today is the strongest resource-use day this week.' }
};
function renderReport(range = $('#report-range')?.value || '6m') {
  const report = reportData[range];
  $('#utilization-chart').innerHTML = report.values.map((value, index) => `<i style="height:${value}%" data-chart-index="${index}" title="${report.labels[index]}: ${value}%"></i>`).join('');
  $('#chart-labels').innerHTML = report.labels.map(label => `<span>${label}</span>`).join('');
  $('#chart-subtitle').textContent = $('#report-range').selectedOptions[0].text;
  $('#chart-trend').textContent = report.trend;
  $('#chart-insight').textContent = report.insight;
}

function showAssetDetail(asset) {
  selectedAssetId = asset.id;
  $('#detail-title').textContent = asset.name;
  const custody = asset.holder ? `Allocated to ${asset.holder}` : asset.status === 'Available' ? 'Ready for allocation or booking' : asset.status;
  $('#asset-detail-content').innerHTML = `<div class="detail-hero">${assetIcon(asset)}<div><strong>${asset.name}</strong><span>${asset.tag} · ${asset.category}</span><div>${statusChip(asset.status)}</div></div></div><div class="detail-grid"><div class="detail-stat"><small>LOCATION</small><strong>${asset.location}</strong></div><div class="detail-stat"><small>CONDITION</small><strong>${asset.condition}</strong></div><div class="detail-stat"><small>CUSTODY</small><strong>${custody}</strong></div><div class="detail-stat"><small>RETURN DATE</small><strong>${asset.returnDate ? formatDate(asset.returnDate) : 'Not applicable'}</strong></div></div><div class="detail-history"><h3>Lifecycle history</h3><div class="history-event"><i></i><div><strong>Current state: ${asset.status}</strong><span>${custody}</span></div></div><div class="history-event"><i></i><div><strong>Registered in AssetFlow</strong><span>Tag assigned and tracked centrally</span></div></div></div><div class="detail-actions">${asset.status === 'Available' ? '<button class="button primary" data-detail-action="allocate">Allocate asset</button>' : asset.status === 'Allocated' ? '<button class="button primary" data-detail-action="return">Check in asset</button>' : ''}<button class="button secondary" data-detail-action="maintenance">Raise maintenance</button></div>`;
  openModal('asset-detail-modal');
}

function renderMaintenance() {
  $('#maintenance-list').innerHTML = state.maintenance.map(item => `<article class="maintenance-row"><i class="priority ${item.priority === 'High' ? 'high' : ''}"></i><div class="maintenance-main"><strong>${item.asset}</strong><p>${item.issue} · Raised by ${item.requester}</p></div>${statusChip(item.status)}<div class="maintenance-actions">${item.status === 'Pending' ? `<button class="table-action approve" data-maintenance-action="approve" data-id="${item.id}">Approve</button><button class="table-action reject" data-maintenance-action="reject" data-id="${item.id}">Reject</button>` : item.status === 'Approved' ? `<button class="table-action approve" data-maintenance-action="progress" data-id="${item.id}">Start work</button>` : item.status === 'In Progress' ? `<button class="table-action approve" data-maintenance-action="resolve" data-id="${item.id}">Resolve</button>` : ''}</div></article>`).join('') || '<p class="muted">No maintenance requests.</p>';
}

function updateSelects() {
  const choices = state.assets.map(asset => `<option value="${asset.id}">${asset.name} · ${asset.tag} (${asset.status})</option>`).join('');
  $('#allocation-asset').innerHTML = choices;
  $('#maintenance-asset').innerHTML = choices;
}
function renderAll() { renderKPIs(); renderDashboard(); renderAssets(); renderAllocations(); renderBookings(); renderMaintenance(); renderReport(); updateSelects(); save(); }
function formatDate(date) { return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' }).format(new Date(`${date}T12:00:00`)); }

function openModal(id) { const modal = $(`#${id}`); $('#modal-backdrop').classList.add('show'); modal.showModal(); }
function closeModal(modal) { modal.close(); $('#modal-backdrop').classList.remove('show'); }

$$('.modal form').forEach(form => form.addEventListener('submit', event => {
  if (event.submitter?.value !== 'cancel') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  closeModal(form.closest('.modal'));
}));

$$('[data-open-modal]').forEach(button => button.addEventListener('click', () => openModal(button.dataset.openModal)));
$$('.modal').forEach(modal => modal.addEventListener('close', () => $('#modal-backdrop').classList.remove('show')));
$('#modal-backdrop').addEventListener('click', () => $$('.modal[open]').forEach(closeModal));

$$('.nav-item, [data-view]').forEach(button => button.addEventListener('click', event => {
  const view = button.dataset.view;
  if (!view) return;
  event.preventDefault();
  $$('.view').forEach(item => item.classList.remove('active-view'));
  $(`#${view}`).classList.add('active-view');
  $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.view === view));
  $('#crumb-title').textContent = button.textContent.trim().replace(/\d+/g, '') || 'Overview';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  $('.sidebar').classList.remove('open');
}));

$('.menu-toggle').addEventListener('click', () => $('.sidebar').classList.toggle('open'));
$('#asset-search').addEventListener('input', renderAssets);
$('#status-filter').addEventListener('change', renderAssets);

$('#asset-form').addEventListener('submit', event => {
  event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget));
  const tag = `AF-${String(state.assets.filter(item => item.tag.startsWith('AF-0')).length + 115).padStart(4, '0')}`;
  state.assets.unshift({ id: Date.now(), name: data.name, tag, serial: data.serial, category: data.category, location: data.location, condition: data.condition, bookable: Boolean(data.bookable), status: 'Available' });
  addActivity('▣', `${data.name} registered`, `${tag} · ${data.location}`); renderAll(); closeModal($('#asset-modal')); event.currentTarget.reset(); toast(`${tag} registered and available for allocation.`);
});

$('#allocate-form').addEventListener('submit', event => {
  event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget)); const asset = state.assets.find(item => String(item.id) === data.asset);
  if (asset.status !== 'Available') { closeModal($('#allocate-modal')); toast(`${asset.name} is currently ${asset.status.toLowerCase()}${asset.holder ? ` by ${asset.holder}` : ''}. Start a transfer request instead.`); return; }
  Object.assign(asset, { status: 'Allocated', holder: data.holder, department: data.department, returnDate: data.returnDate });
  addActivity('⇄', `${asset.name} allocated to ${data.holder}`, `${data.department} · return ${formatDate(data.returnDate)}`); renderAll(); closeModal($('#allocate-modal')); toast('Allocation confirmed. Custody history updated.');
});

$('#booking-form').addEventListener('submit', event => {
  event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget));
  if (data.end <= data.start) { toast('End time must be after the start time.'); return; }
  const overlap = state.bookings.find(item => item.resource === data.resource && item.date === data.date && data.start < item.end && data.end > item.start && item.status !== 'Cancelled');
  if (overlap) { closeModal($('#booking-modal')); toast(`Booking blocked: ${data.resource} is already reserved from ${overlap.start}–${overlap.end}.`); return; }
  state.bookings.push({ ...data, status: 'Upcoming' }); addActivity('◴', `${data.resource} booking confirmed`, `${data.booker} · ${data.start} — ${data.end}`); renderAll(); closeModal($('#booking-modal')); toast('Booking confirmed — no time conflicts found.');
});

$('#maintenance-form').addEventListener('submit', event => {
  event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget)); const asset = state.assets.find(item => String(item.id) === data.asset);
  state.maintenance.unshift({ id: Date.now(), asset: asset.name, issue: data.issue, priority: data.priority, status: 'Pending', requester: 'Arjun Mehta' }); addActivity('⌁', `Maintenance request raised for ${asset.name}`, `${data.priority} priority · awaiting approval`); renderAll(); closeModal($('#maintenance-modal')); toast('Request submitted. An Asset Manager must approve before work starts.');
});

$('#audit-form').addEventListener('submit', event => { event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget)); closeModal($('#audit-modal')); addActivity('◎', `Audit cycle “${data.name}” created`, `${data.scope} · assigned to ${data.auditor}`); renderAll(); toast(`Audit cycle created and assigned to ${data.auditor}.`); });

document.addEventListener('click', event => {
  const returnButton = event.target.closest('[data-return-id]');
  if (returnButton) { const asset = state.assets.find(item => item.id === Number(returnButton.dataset.returnId)); asset.status = 'Available'; delete asset.holder; delete asset.department; delete asset.returnDate; addActivity('↩', `${asset.name} checked in`, 'Condition verified · now available'); renderAll(); toast('Asset returned and marked available.'); }
  const action = event.target.closest('[data-maintenance-action]');
  if (action) { const item = state.maintenance.find(entry => entry.id === Number(action.dataset.id)); const asset = state.assets.find(entry => entry.name === item.asset); const type = action.dataset.maintenanceAction; if (type === 'approve') { item.status = 'Approved'; if (asset) asset.status = 'Under Maintenance'; toast('Approved. Asset status changed to Under Maintenance.'); } if (type === 'reject') { item.status = 'Rejected'; toast('Maintenance request rejected.'); } if (type === 'progress') { item.status = 'In Progress'; toast('Technician assigned and work started.'); } if (type === 'resolve') { item.status = 'Resolved'; if (asset) asset.status = 'Available'; toast('Resolved. Asset is now available again.'); } addActivity('⌁', `${item.asset}: ${item.status}`, item.issue); renderAll(); }
  const bookingButton = event.target.closest('[data-booking-index]');
  if (bookingButton) { const booking = state.bookings[Number(bookingButton.dataset.bookingIndex)]; booking.status = 'Cancelled'; addActivity('◴', `${booking.resource} booking cancelled`, `${booking.booker} · ${booking.start} — ${booking.end}`); renderAll(); toast('Booking cancelled. The time slot is available again.'); }
  const assetButton = event.target.closest('[data-asset-action]'); if (assetButton) { const asset = state.assets.find(item => item.id === Number(assetButton.dataset.id)); showAssetDetail(asset); }
  const detailAction = event.target.closest('[data-detail-action]');
  if (detailAction) { const asset = state.assets.find(item => item.id === selectedAssetId); if (detailAction.dataset.detailAction === 'return') { asset.status = 'Available'; delete asset.holder; delete asset.department; delete asset.returnDate; addActivity('↩', `${asset.name} checked in`, 'Condition verified · now available'); closeModal($('#asset-detail-modal')); renderAll(); toast('Asset checked in and made available.'); } if (detailAction.dataset.detailAction === 'allocate') { closeModal($('#asset-detail-modal')); $('#allocation-asset').value = String(asset.id); openModal('allocate-modal'); } if (detailAction.dataset.detailAction === 'maintenance') { closeModal($('#asset-detail-modal')); $('#maintenance-asset').value = String(asset.id); openModal('maintenance-modal'); } }
  const chartBar = event.target.closest('[data-chart-index]');
  if (chartBar) { $$('#utilization-chart i').forEach(bar => bar.classList.remove('selected')); chartBar.classList.add('selected'); const range = $('#report-range').value; const item = reportData[range]; const index = Number(chartBar.dataset.chartIndex); $('#chart-insight').textContent = `${item.labels[index]} utilization was ${item.values[index]}% — click another period to compare.`; }
});

$('#notification-button').addEventListener('click', () => toast('2 attention items: an overdue return and a maintenance approval.'));
$('#logout').addEventListener('click', () => toast('Demo session remains active for judging.'));
$('#close-detail').addEventListener('click', () => closeModal($('#asset-detail-modal')));
$('#report-range').addEventListener('change', event => renderReport(event.target.value));
$('#export-report').addEventListener('click', () => toast('Report export prepared — this demo keeps data in your browser.'));
$('#reset-demo').addEventListener('click', () => { state = structuredClone(defaultState); save(); renderAll(); toast('Demo data restored to the judging-ready state.'); });
$('#live-mode').addEventListener('click', event => {
  const button = event.currentTarget;
  const isActive = button.classList.toggle('active');
  button.setAttribute('aria-pressed', String(isActive));
  if (!isActive) { clearInterval(liveTimer); toast('Live mode paused.'); return; }
  toast('Live mode enabled — operations will stream into the dashboard.');
  const updates = [
    () => addActivity('◴', 'New booking request received', 'Studio A · 17:30 — 18:30'),
    () => addActivity('⇄', 'Transfer request submitted', 'iPad Pro · Raj Verma → Priya Sharma'),
    () => addActivity('◎', 'Audit verification completed', 'AF-0088 · Verified by Maya Patel'),
    () => addActivity('⌁', 'Technician assigned to Ford Transit', 'Maintenance work can now begin')
  ];
  let index = 0;
  clearInterval(liveTimer);
  liveTimer = setInterval(() => { updates[index++ % updates.length](); renderAll(); $('#dashboard').classList.add('flash'); setTimeout(() => $('#dashboard').classList.remove('flash'), 700); }, 4500);
});
$('#today').textContent = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(`${today}T12:00:00`));
renderAll();
