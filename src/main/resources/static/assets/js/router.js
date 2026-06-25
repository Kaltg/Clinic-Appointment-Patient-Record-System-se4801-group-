// router.js - Handles sidebar navigation and page protection

export const Router = {
  init: function () {
    // Protect page: redirect to login if not authenticated (except login/register)
    const publicPages = ['/login.html', '/register.html', '/index.html'];
    const path = window.location.pathname;
    if (!publicPages.includes(path) && !this.isAuthenticated()) {
      window.location.href = '/login.html';
      return;
    }
    this.setupSidebar();
    this.setupMobileToggle();
  },

  isAuthenticated: function () {
    return !!localStorage.getItem('jwt');
  },

  getUserRole: function () {
    const token = localStorage.getItem('jwt');
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.role || null;
    } catch (e) {
      return null;
    }
  },

  setupSidebar: function () {
    const role = this.getUserRole();
    const menu = document.getElementById('sidebarMenu');
    if (!menu) return;
    const links = this.getLinksForRole(role);
    menu.innerHTML = '';
    links.forEach(link => {
      const a = document.createElement('a');
      a.href = link.href;
      a.innerHTML = `<i class="${link.icon}"></i> ${link.label}`;
      if (window.location.pathname.endsWith(link.href)) a.classList.add('active');
      menu.appendChild(a);
    });
  },

  getLinksForRole: function (role) {
    const allLinks = {
      ADMIN: [
        { href: '/dashboard.html', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
        { href: '/doctors.html', label: 'Doctors', icon: 'fas fa-user-md' },
        { href: '/patients.html', label: 'Patients', icon: 'fas fa-procedures' },
        { href: '/appointments.html', label: 'Appointments', icon: 'fas fa-calendar-check' },
        { href: '/medical-records.html', label: 'Medical Records', icon: 'fas fa-notes-medical' },
        { href: '/prescriptions.html', label: 'Prescriptions', icon: 'fas fa-prescription-bottle' },
        { href: '/profile.html', label: 'Profile', icon: 'fas fa-user' },
        { href: '/login.html', label: 'Logout', icon: 'fas fa-sign-out-alt', logout: true }
      ],
      DOCTOR: [
        { href: '/dashboard.html', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
        { href: '/appointments.html', label: 'Appointments', icon: 'fas fa-calendar-check' },
        { href: '/medical-records.html', label: 'Medical Records', icon: 'fas fa-notes-medical' },
        { href: '/profile.html', label: 'Profile', icon: 'fas fa-user' },
        { href: '/login.html', label: 'Logout', icon: 'fas fa-sign-out-alt', logout: true }
      ],
      PATIENT: [
        { href: '/dashboard.html', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
        { href: '/appointments.html', label: 'Appointments', icon: 'fas fa-calendar-check' },
        { href: '/prescriptions.html', label: 'Prescriptions', icon: 'fas fa-prescription-bottle' },
        { href: '/medical-records.html', label: 'Medical Records', icon: 'fas fa-notes-medical' },
        { href: '/profile.html', label: 'Profile', icon: 'fas fa-user' },
        { href: '/login.html', label: 'Logout', icon: 'fas fa-sign-out-alt', logout: true }
      ]
    };
    return allLinks[role] || [];
  },

  setupMobileToggle: function () {
    const toggle = document.getElementById('menuToggle');
    const sidebar = document.querySelector('.sidebar');
    if (!toggle || !sidebar) return;
    toggle.addEventListener('click', () => {
      sidebar.classList.toggle('show');
    });
  },

  logout: function () {
    localStorage.removeItem('jwt');
    window.location.href = '/login.html';
  }
};

// Initialize on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  Router.init();
  // Attach logout handler to any logout link
  document.body.addEventListener('click', e => {
    if (e.target.closest('a')?.classList.contains('logout')) {
      e.preventDefault();
      Router.logout();
    }
  });
});
