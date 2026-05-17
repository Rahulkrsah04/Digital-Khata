/**
 * KhataBook Dashboard – JavaScript
 * Handles: sidebar, dark mode, charts, animations, counters
 */

'use strict';

/* ============================================================
   DOM References
============================================================ */
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const sidebarClose = document.getElementById('sidebarClose');
const hamburger = document.getElementById('hamburger');
const darkModeToggle = document.getElementById('darkModeToggle');
const themeIcon = document.getElementById('themeIcon');

/* ============================================================
   1. SIDEBAR TOGGLE (Mobile)
============================================================ */
function openSidebar() {
  sidebar.classList.add('active');
  sidebarOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeSidebar() {
  sidebar.classList.remove('active');
  sidebarOverlay.classList.remove('active');
  document.body.style.overflow = '';
}

hamburger.addEventListener('click', openSidebar);
sidebarClose.addEventListener('click', closeSidebar);
sidebarOverlay.addEventListener('click', closeSidebar);

// Close sidebar on nav item click (mobile)
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => {
    if (window.innerWidth <= 768) {
      closeSidebar();
    }
  });
});

/* ============================================================
   2. DARK MODE TOGGLE
============================================================ */
function applyTheme(isDark) {
  document.body.classList.toggle('dark', isDark);
  themeIcon.textContent = isDark ? '☀️' : '🌙';
  darkModeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  localStorage.setItem('kb-dashboard-theme', isDark ? 'dark' : 'light');
  
  // Update charts with new theme
  if (window.revenueChart) updateChartTheme();
}

// Load saved theme
const savedTheme = localStorage.getItem('kb-dashboard-theme');
if (savedTheme === 'dark') {
  applyTheme(true);
} else if (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches) {
  applyTheme(true);
}

darkModeToggle.addEventListener('click', () => {
  applyTheme(!document.body.classList.contains('dark'));
});

/* ============================================================
   3. ANIMATED COUNTERS
============================================================ */
function animateCounter(element, target, duration = 2000) {
  const start = 0;
  const increment = target / (duration / 16);
  let current = start;

  const timer = setInterval(() => {
    current += increment;
    if (current >= target) {
      element.textContent = '₹' + target.toLocaleString('en-IN');
      clearInterval(timer);
    } else {
      element.textContent = '₹' + Math.floor(current).toLocaleString('en-IN');
    }
  }, 16);
}

function animateCounterSimple(element, target, duration = 2000) {
  const start = 0;
  const increment = target / (duration / 16);
  let current = start;

  const timer = setInterval(() => {
    current += increment;
    if (current >= target) {
      element.textContent = target.toLocaleString('en-IN');
      clearInterval(timer);
    } else {
      element.textContent = Math.floor(current).toLocaleString('en-IN');
    }
  }, 16);
}

// Trigger counters on load
window.addEventListener('load', () => {
  document.querySelectorAll('.card-value').forEach(el => {
    const target = parseInt(el.getAttribute('data-target'));
    if (target > 1000) {
      animateCounter(el, target);
    } else {
      animateCounterSimple(el, target);
    }
  });
});

/* ============================================================
   4. CHART.JS CONFIGURATION
============================================================ */
const isDark = () => document.body.classList.contains('dark');

const getChartColors = () => ({
  primary: '#2563EB',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  purple: '#7C3AED',
  text: isDark() ? '#F1F5F9' : '#0F172A',
  textMuted: isDark() ? '#94A3B8' : '#64748B',
  grid: isDark() ? '#334155' : '#E2E8F0',
  background: isDark() ? '#1E293B' : '#FFFFFF'
});

/* ============================================================
   5. SPARKLINE CHARTS (Mini Charts in Cards)
============================================================ */
function createSparkline(canvasId, data, color) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  return new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['', '', '', '', '', '', ''],
      datasets: [{
        data: data,
        borderColor: color,
        backgroundColor: color + '20',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false }
      },
      scales: {
        x: { display: false },
        y: { display: false }
      }
    }
  });
}

// Create sparklines
window.addEventListener('load', () => {
  createSparkline('revenueSparkline', [30, 40, 35, 50, 49, 60, 70], '#2563EB');
  createSparkline('expensesSparkline', [50, 45, 40, 38, 35, 32, 30], '#10B981');
  createSparkline('customersSparkline', [20, 25, 30, 35, 40, 50, 55], '#F59E0B');
  createSparkline('profitSparkline', [25, 30, 35, 45, 50, 60, 75], '#7C3AED');
});

/* ============================================================
   6. REVENUE CHART (Line Chart)
============================================================ */
let revenueChart;

function createRevenueChart() {
  const ctx = document.getElementById('revenueChart');
  if (!ctx) return;

  const colors = getChartColors();

  revenueChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [
        {
          label: 'Revenue',
          data: [320000, 380000, 350000, 420000, 450000, 482500],
          borderColor: colors.primary,
          backgroundColor: colors.primary + '20',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointRadius: 5,
          pointHoverRadius: 7,
          pointBackgroundColor: colors.primary,
          pointBorderColor: colors.background,
          pointBorderWidth: 2
        },
        {
          label: 'Expenses',
          data: [180000, 150000, 140000, 130000, 125000, 123800],
          borderColor: colors.success,
          backgroundColor: colors.success + '20',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointRadius: 5,
          pointHoverRadius: 7,
          pointBackgroundColor: colors.success,
          pointBorderColor: colors.background,
          pointBorderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        intersect: false,
        mode: 'index'
      },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          align: 'end',
          labels: {
            usePointStyle: true,
            padding: 15,
            color: colors.text,
            font: { size: 12, weight: '600' }
          }
        },
        tooltip: {
          backgroundColor: colors.background,
          titleColor: colors.text,
          bodyColor: colors.text,
          borderColor: colors.grid,
          borderWidth: 1,
          padding: 12,
          displayColors: true,
          callbacks: {
            label: function(context) {
              return context.dataset.label + ': ₹' + context.parsed.y.toLocaleString('en-IN');
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          ticks: {
            color: colors.textMuted,
            font: { size: 11 }
          }
        },
        y: {
          grid: {
            color: colors.grid,
            drawBorder: false
          },
          ticks: {
            color: colors.textMuted,
            font: { size: 11 },
            callback: function(value) {
              return '₹' + (value / 1000) + 'K';
            }
          }
        }
      }
    }
  });
}

window.addEventListener('load', createRevenueChart);

/* ============================================================
   7. EXPENSE CHART (Donut Chart)
============================================================ */
let expenseChart;

function createExpenseChart() {
  const ctx = document.getElementById('expenseChart');
  if (!ctx) return;

  const colors = getChartColors();

  expenseChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Inventory', 'Salaries', 'Rent', 'Others'],
      datasets: [{
        data: [45, 30, 15, 10],
        backgroundColor: [
          colors.primary,
          colors.success,
          colors.warning,
          colors.danger
        ],
        borderWidth: 0,
        hoverOffset: 10
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: colors.background,
          titleColor: colors.text,
          bodyColor: colors.text,
          borderColor: colors.grid,
          borderWidth: 1,
          padding: 12,
          callbacks: {
            label: function(context) {
              return context.label + ': ' + context.parsed + '%';
            }
          }
        }
      }
    }
  });
}

window.addEventListener('load', createExpenseChart);

/* ============================================================
   8. UPDATE CHART THEME (Dark Mode)
============================================================ */
function updateChartTheme() {
  if (revenueChart) {
    revenueChart.destroy();
    createRevenueChart();
  }
  if (expenseChart) {
    expenseChart.destroy();
    createExpenseChart();
  }
}

/* ============================================================
   9. NOTIFICATION BADGE ANIMATION
============================================================ */
const notificationBtn = document.getElementById('notificationBtn');
if (notificationBtn) {
  notificationBtn.addEventListener('click', () => {
    alert('Notifications feature coming soon!');
  });
}

/* ============================================================
   10. USER PROFILE DROPDOWN (Placeholder)
============================================================ */
const userProfile = document.getElementById('userProfile');
if (userProfile) {
  userProfile.addEventListener('click', () => {
    alert('User profile dropdown coming soon!');
  });
}

/* ============================================================
   11. QUICK ACTION BUTTONS
============================================================ */
document.querySelectorAll('.action-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    const text = this.querySelector('.action-text').textContent;
    alert(`${text} feature coming soon!`);
  });
});

/* ============================================================
   12. TABLE SEARCH
============================================================ */
const tableSearch = document.querySelector('.table-search');
const transactionsBody = document.getElementById('transactionsBody');

if (tableSearch && transactionsBody) {
  tableSearch.addEventListener('input', function() {
    const searchTerm = this.value.toLowerCase();
    const rows = transactionsBody.querySelectorAll('tr');

    rows.forEach(row => {
      const customerName = row.querySelector('.customer-name')?.textContent.toLowerCase() || '';
      const customerEmail = row.querySelector('.customer-email')?.textContent.toLowerCase() || '';
      
      if (customerName.includes(searchTerm) || customerEmail.includes(searchTerm)) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  });
}

/* ============================================================
   13. FILTER BUTTON
============================================================ */
const filterBtn = document.querySelector('.filter-btn');
if (filterBtn) {
  filterBtn.addEventListener('click', () => {
    alert('Filter options coming soon!');
  });
}

/* ============================================================
   14. TABLE ACTION BUTTONS
============================================================ */
document.querySelectorAll('.action-icon-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    alert('Transaction actions coming soon!');
  });
});

/* ============================================================
   15. VIEW ALL BUTTON
============================================================ */
const viewAllBtn = document.querySelector('.view-all-btn');
if (viewAllBtn) {
  viewAllBtn.addEventListener('click', () => {
    alert('Viewing all transactions...');
  });
}

/* ============================================================
   16. QUICK PAY BUTTONS
============================================================ */
document.querySelectorAll('.pay-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    const customerName = this.closest('.balance-item').querySelector('.balance-name').textContent;
    alert(`Processing payment for ${customerName}...`);
  });
});

/* ============================================================
   17. MORE BUTTONS (Activity & Balance Cards)
============================================================ */
document.querySelectorAll('.more-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    alert('More options coming soon!');
  });
});

/* ============================================================
   18. CHART FILTER DROPDOWN
============================================================ */
const chartFilter = document.querySelector('.chart-filter');
if (chartFilter) {
  chartFilter.addEventListener('change', function() {
    console.log('Chart filter changed to:', this.value);
    // Update chart data based on selection
    alert(`Filtering data: ${this.value}`);
  });
}

/* ============================================================
   19. SMOOTH SCROLL
============================================================ */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    const href = this.getAttribute('href');
    if (href !== '#') {
      e.preventDefault();
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });
});

/* ============================================================
   20. KEYBOARD SHORTCUTS
============================================================ */
document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + K for search
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    const searchInput = document.querySelector('.search-box input');
    if (searchInput) searchInput.focus();
  }

  // Alt + D for dark mode
  if (e.altKey && e.key === 'd') {
    e.preventDefault();
    darkModeToggle.click();
  }

  // Escape to close sidebar (mobile)
  if (e.key === 'Escape') {
    closeSidebar();
  }
});

/* ============================================================
   21. WINDOW RESIZE HANDLER
============================================================ */
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    // Close sidebar on desktop
    if (window.innerWidth > 768) {
      closeSidebar();
    }
    
    // Update charts on resize
    if (revenueChart) revenueChart.resize();
    if (expenseChart) expenseChart.resize();
  }, 250);
});

/* ============================================================
   22. INTERSECTION OBSERVER (Lazy Load Animations)
============================================================ */
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.animationPlayState = 'running';
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

document.querySelectorAll('.fade-in').forEach(el => {
  el.style.animationPlayState = 'paused';
  observer.observe(el);
});

/* ============================================================
   23. PREVENT FORM RESUBMISSION
============================================================ */
if (window.history.replaceState) {
  window.history.replaceState(null, null, window.location.href);
}

/* ============================================================
   24. CONSOLE WELCOME MESSAGE
============================================================ */
console.log(
  '%c📒 KhataBook Dashboard',
  'font-size: 20px; font-weight: bold; color: #2563EB;'
);
console.log(
  '%cWelcome to your business dashboard!',
  'font-size: 14px; color: #64748B;'
);
console.log(
  '%cKeyboard Shortcuts:\n• Ctrl/Cmd + K: Focus search\n• Alt + D: Toggle dark mode\n• Esc: Close sidebar',
  'font-size: 12px; color: #10B981;'
);

/* ============================================================
   25. SIMULATE REAL-TIME UPDATES (Demo)
============================================================ */
// Uncomment to enable real-time demo updates
/*
setInterval(() => {
  // Update a random stat card value
  const cards = document.querySelectorAll('.card-value');
  if (cards.length > 0) {
    const randomCard = cards[Math.floor(Math.random() * cards.length)];
    const currentValue = parseInt(randomCard.textContent.replace(/[₹,]/g, ''));
    const newValue = currentValue + Math.floor(Math.random() * 1000);
    randomCard.textContent = '₹' + newValue.toLocaleString('en-IN');
  }
}, 5000);
*/

/* ============================================================
   26. EXPORT FUNCTIONS (for future backend integration)
============================================================ */
window.KhataBook = {
  updateRevenue: (value) => {
    const revenueCard = document.querySelector('.stat-card.revenue .card-value');
    if (revenueCard) {
      revenueCard.setAttribute('data-target', value);
      animateCounter(revenueCard, value);
    }
  },
  updateExpenses: (value) => {
    const expensesCard = document.querySelector('.stat-card.expenses .card-value');
    if (expensesCard) {
      expensesCard.setAttribute('data-target', value);
      animateCounter(expensesCard, value);
    }
  },
  updateCustomers: (value) => {
    const customersCard = document.querySelector('.stat-card.customers .card-value');
    if (customersCard) {
      customersCard.setAttribute('data-target', value);
      animateCounterSimple(customersCard, value);
    }
  },
  updateProfit: (value) => {
    const profitCard = document.querySelector('.stat-card.profit .card-value');
    if (profitCard) {
      profitCard.setAttribute('data-target', value);
      animateCounter(profitCard, value);
    }
  },
  refreshCharts: () => {
    updateChartTheme();
  }
};

console.log('%cAPI Ready: window.KhataBook', 'color: #7C3AED; font-weight: bold;');
