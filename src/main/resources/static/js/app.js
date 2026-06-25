/**
 * EKClinic Single Page Application (SPA) Controller
 */
(function() {
  'use strict';

  class EKClinicApp {
    constructor() {
      // Configuration & Base State
      this.apiBase = '/api';
      this.state = {
        token: localStorage.getItem('token') || null,
        user: JSON.parse(localStorage.getItem('user')) || null,
        activeView: 'landing',
        theme: localStorage.getItem('theme') || 'light',
        tempPrescriptions: [] // Temporary prescriptions list when creating EHR record
      };

      // HTML Elements cache
      this.elements = {};
      
      // Bind methods
      this.init = this.init.bind(this);
      this.switchView = this.switchView.bind(this);
      this.showToast = this.showToast.bind(this);
    }

    /**
     * Start the application and bind event listeners
     */
    init() {
      this.cacheElements();
      this.initTheme();
      this.bindEvents();

      // Check session
      if (this.state.token && this.state.user) {
        this.showToast(`Welcome back, ${this.state.user.name}!`, 'success');
        this.restoreSession();
      } else {
        this.elements.authPage.style.display = 'grid';
        this.elements.appContainer.style.display = 'none';
        this.switchView('landing');
      }
    }

    /**
     * Cache all required DOM references
     */
    cacheElements() {
      this.elements = {
        // High level pages
        authPage: document.getElementById('authPage'),
        appContainer: document.getElementById('appContainer'),
        
        // Forms containers
        loginFormContainer: document.getElementById('loginFormContainer'),
        registerFormContainer: document.getElementById('registerFormContainer'),
        
        // Forms
        loginForm: document.getElementById('loginForm'),
        registerForm: document.getElementById('registerForm'),
        
        // Sidebar & Header
        sidebarMenu: document.getElementById('sidebarMenu'),
        profileName: document.getElementById('profileName'),
        profileRole: document.getElementById('profileRole'),
        userAvatar: document.getElementById('userAvatar'),
        logoutBtn: document.getElementById('logoutBtn'),
        topbarTitle: document.getElementById('topbarTitle'),
        dashboardViewport: document.getElementById('dashboardViewport'),
        
        // Toggles
        toRegisterBtn: document.getElementById('toRegisterBtn'),
        toLoginBtn: document.getElementById('toLoginBtn'),
        authThemeToggle: document.getElementById('authThemeToggle'),
        appThemeToggle: document.getElementById('appThemeToggle'),
        
        // Register options
        patientFields: document.getElementById('patientRegisterFields'),
        doctorFields: document.getElementById('doctorRegisterFields'),
        registerRoleTabs: document.querySelectorAll('.auth-tab-btn'),
        
        // Toast
        toastContainer: document.getElementById('toastContainer')
      };
    }

    /**
     * Initialize dark/light mode theme
     */
    initTheme() {
      // Set initial state based on theme
      document.documentElement.setAttribute('data-theme', this.state.theme);
      
      const toggleTheme = () => {
        this.state.theme = this.state.theme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', this.state.theme);
        localStorage.setItem('theme', this.state.theme);
      };

      this.elements.authThemeToggle.addEventListener('click', toggleTheme);
      this.elements.appThemeToggle.addEventListener('click', toggleTheme);
    }

    /**
     * Restore user dashboard on initial load
     */
    restoreSession() {
      this.elements.authPage.style.display = 'none';
      this.elements.appContainer.style.display = 'grid';
      
      // Update sidebar details
      this.elements.profileName.textContent = this.state.user.name;
      this.elements.profileRole.textContent = this.state.user.role;
      this.elements.userAvatar.textContent = this.state.user.name.charAt(0).toUpperCase();

      this.buildSidebarMenu();
      
      // Route to role-specific home
      const roleHome = this.state.user.role.toLowerCase() + '_overview';
      this.switchView(roleHome);
    }

    /**
     * Bind standard UI event listeners
     */
    bindEvents() {
      // Toggle Login / Register view
      this.elements.toRegisterBtn.addEventListener('click', () => {
        this.elements.loginFormContainer.style.display = 'none';
        this.elements.registerFormContainer.style.display = 'block';
      });

      this.elements.toLoginBtn.addEventListener('click', () => {
        this.elements.registerFormContainer.style.display = 'none';
        this.elements.loginFormContainer.style.display = 'block';
      });

      // Role Tabs for Register
      this.elements.registerRoleTabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
          this.elements.registerRoleTabs.forEach(btn => btn.classList.remove('active'));
          tab.classList.add('active');
          
          const role = tab.getAttribute('data-role');
          if (role === 'PATIENT') {
            this.elements.patientFields.style.display = 'grid';
            this.elements.doctorFields.style.display = 'none';
          } else if (role === 'DOCTOR') {
            this.elements.patientFields.style.display = 'none';
            this.elements.doctorFields.style.display = 'block';
          } else {
            this.elements.patientFields.style.display = 'none';
            this.elements.doctorFields.style.display = 'none';
          }
        });
      });

      // Submit Login Form
      this.elements.loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        const response = await this.apiRequest('/auth/login', 'POST', { email, password });
        if (response) {
          this.saveSession(response.token, {
            id: response.id,
            email: response.email,
            role: response.role,
            name: response.name
          });
          this.showToast(`Logged in successfully!`, 'success');
          this.restoreSession();
        }
      });

      // Submit Register Form
      this.elements.registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const activeTab = document.querySelector('.auth-tab-btn.active');
        const role = activeTab.getAttribute('data-role');
        
        const payload = {
          name: document.getElementById('registerName').value,
          email: document.getElementById('registerEmail').value,
          password: document.getElementById('registerPassword').value,
          role: role
        };

        if (role === 'PATIENT') {
          payload.age = parseInt(document.getElementById('patientAge').value) || null;
          payload.gender = document.getElementById('patientGender').value || null;
          payload.phone = document.getElementById('patientPhone').value || null;
        } else if (role === 'DOCTOR') {
          payload.specialization = document.getElementById('doctorSpecialization').value || null;
        }

        const response = await this.apiRequest('/auth/register', 'POST', payload);
        if (response) {
          this.showToast('Registration successful! Please log in.', 'success');
          this.elements.registerForm.reset();
          this.elements.registerFormContainer.style.display = 'none';
          this.elements.loginFormContainer.style.display = 'block';
        }
      });

      // Logout button
      this.elements.logoutBtn.addEventListener('click', async () => {
        await this.apiRequest('/auth/logout', 'POST');
        this.clearSession();
        this.showToast('Logged out successfully', 'success');
      });

      // --- Admin actions ---
      document.getElementById('searchPatientsBtn')?.addEventListener('click', () => this.loadAdminPatients());
      document.getElementById('resetPatientSearchBtn')?.addEventListener('click', () => {
        document.getElementById('searchPatientName').value = '';
        document.getElementById('searchPatientPhone').value = '';
        document.getElementById('searchPatientAge').value = '';
        this.loadAdminPatients();
      });

      document.getElementById('openAddDoctorModalBtn')?.addEventListener('click', () => {
        document.getElementById('doctorModalTitle').textContent = 'Register New Doctor';
        document.getElementById('doctorModalPasswordContainer').style.display = 'block';
        document.getElementById('doctorModalPassword').required = true;
        document.getElementById('editDoctorId').value = '';
        document.getElementById('addDoctorForm').reset();
        this.openModal('addDoctorModal');
      });

      document.getElementById('addDoctorForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const doctorId = document.getElementById('editDoctorId').value;
        const name = document.getElementById('doctorModalName').value;
        const email = document.getElementById('doctorModalEmail').value;
        const password = document.getElementById('doctorModalPassword').value;
        const specialization = document.getElementById('doctorModalSpecialization').value;
        const availableStatus = document.getElementById('doctorModalAvailable').value === 'true';

        let response;
        if (doctorId) {
          // Update Doctor
          response = await this.apiRequest(`/doctors/${doctorId}`, 'PUT', {
            name,
            specialization,
            availableStatus
          });
        } else {
          // Create Doctor
          response = await this.apiRequest('/doctors', 'POST', {
            name,
            email,
            password,
            specialization,
            availableStatus
          });
        }

        if (response) {
          this.showToast(doctorId ? 'Doctor updated successfully!' : 'Doctor registered successfully!', 'success');
          this.closeModal('addDoctorModal');
          this.loadAdminDoctors();
        }
      });

      // --- Doctor actions ---
      document.getElementById('addPrescriptionItemBtn')?.addEventListener('click', () => {
        const med = document.getElementById('newPresMedication').value;
        const dosage = document.getElementById('newPresDosage').value;
        const inst = document.getElementById('newPresInstructions').value;

        if (!med || !dosage) {
          this.showToast('Medication and Dosage are required', 'error');
          return;
        }

        this.state.tempPrescriptions.push({ medication: med, dosage, instructions: inst });
        
        // Reset input fields
        document.getElementById('newPresMedication').value = '';
        document.getElementById('newPresDosage').value = '';
        document.getElementById('newPresInstructions').value = '';
        
        this.renderTempPrescriptions();
      });

      document.getElementById('createEhrForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const patientId = document.getElementById('ehrPatientId').value;
        const diagnosis = document.getElementById('ehrDiagnosis').value;
        const treatment = document.getElementById('ehrTreatment').value;

        // 1. Create medical record
        const record = await this.apiRequest('/medical-records', 'POST', {
          patientId: parseInt(patientId),
          diagnosis,
          treatment
        });

        if (record) {
          // 2. Loop through temp prescriptions and create them
          for (const pres of this.state.tempPrescriptions) {
            await this.apiRequest('/prescriptions', 'POST', {
              medicalRecordId: record.id,
              medication: pres.medication,
              dosage: pres.dosage,
              instructions: pres.instructions
            });
          }

          this.showToast('Clinical record saved successfully!', 'success');
          this.closeModal('createEhrModal');
          
          // Refresh patient EHR records modal if open
          this.openPatientEhrModal(patientId, record.patientName);
          this.loadDoctorPatients();
        }
      });

      document.getElementById('ehrModalAddRecordBtn')?.addEventListener('click', () => {
        const patientId = document.getElementById('ehrPatientId').value;
        this.closeModal('viewPatientEhrModal');
        
        // Setup Create Record Modal
        document.getElementById('createEhrForm').reset();
        document.getElementById('ehrPatientId').value = patientId;
        this.state.tempPrescriptions = [];
        this.renderTempPrescriptions();
        this.openModal('createEhrModal');
      });

      // --- Patient actions ---
      document.getElementById('bookAppointmentForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const doctorId = document.getElementById('bookDoctorId').value;
        const date = document.getElementById('bookDate').value;
        const time = document.getElementById('bookTime').value;

        if (!doctorId) {
          this.showToast('Please select a doctor', 'error');
          return;
        }

        // Format time to HH:mm:ss if it doesn't have seconds
        let formattedTime = time;
        if (time.split(':').length === 2) {
          formattedTime = time + ':00';
        }

        const payload = {
          doctorId: parseInt(doctorId),
          appointmentDate: date,
          appointmentTime: formattedTime
        };

        const response = await this.apiRequest('/appointments', 'POST', payload);
        if (response) {
          this.showToast('Appointment booked successfully! Awaiting doctor approval.', 'success');
          this.switchView('patient_appointments');
        }
      });
    }

    /**
     * API request fetch helper wrapper
     */
    async apiRequest(endpoint, method = 'GET', body = null) {
      const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      };

      if (this.state.token) {
        headers['Authorization'] = `Bearer ${this.state.token}`;
      }

      const config = { method, headers };
      if (body) {
        config.body = JSON.stringify(body);
      }

      try {
        const response = await fetch(`${this.apiBase}${endpoint}`, config);
        
        // Handle 204 No Content
        if (response.status === 204) {
          return true;
        }

        const data = await response.json();
        
        if (!response.ok) {
          let errorMsg = data.message || 'An error occurred';
          if (data.validationErrors) {
            errorMsg += ': ' + Object.values(data.validationErrors).join(', ');
          }
          this.showToast(errorMsg, 'error');
          return null;
        }
        return data;
      } catch (err) {
        console.error(err);
        this.showToast('Network error, please check connection', 'error');
        return null;
      }
    }

    /**
     * Session Storage operations
     */
    saveSession(token, user) {
      this.state.token = token;
      this.state.user = user;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    }

    clearSession() {
      this.state.token = null;
      this.state.user = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      this.elements.appContainer.style.display = 'none';
      this.elements.authPage.style.display = 'grid';
      this.switchView('landing');
    }

    /**
     * Sidebar Menu Generator based on user role
     */
    buildSidebarMenu() {
      const menu = this.elements.sidebarMenu;
      menu.innerHTML = '';
      
      const role = this.state.user.role;
      let links = [];

      if (role === 'PATIENT') {
        links = [
          { view: 'patient_overview', label: 'Overview', icon: '<svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>' },
          { view: 'patient_book', label: 'Schedule Visit', icon: '<svg viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"/></svg>' },
          { view: 'patient_appointments', label: 'My Appointments', icon: '<svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>' },
          { view: 'patient_history', label: 'Medical History', icon: '<svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>' }
        ];
      } else if (role === 'DOCTOR') {
        links = [
          { view: 'doctor_overview', label: 'Dashboard', icon: '<svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>' },
          { view: 'doctor_appointments', label: 'Consultations', icon: '<svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>' },
          { view: 'doctor_patients', label: 'Patients Directory', icon: '<svg viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>' }
        ];
      } else if (role === 'ADMIN') {
        links = [
          { view: 'admin_overview', label: 'System Overview', icon: '<svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>' },
          { view: 'admin_doctors', label: 'Medical Staff', icon: '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>' },
          { view: 'admin_patients', label: 'Patient Directory', icon: '<svg viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>' },
          { view: 'admin_appointments', label: 'System Bookings', icon: '<svg viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"/></svg>' }
        ];
      }

      links.forEach(link => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.className = 'sidebar-link';
        a.setAttribute('data-view', link.view);
        a.innerHTML = `${link.icon}<span>${link.label}</span>`;
        a.addEventListener('click', () => this.switchView(link.view));
        li.appendChild(a);
        menu.appendChild(li);
      });
    }

    /**
     * Route & Switch views smoothly
     */
    switchView(viewId) {
      if (viewId === 'landing') {
        this.state.activeView = 'landing';
        return;
      }

      const actualId = `view_${viewId}`;
      const targetView = document.getElementById(actualId);
      if (!targetView) return;

      // Update sidebar links
      const sidebarLinks = document.querySelectorAll('.sidebar-link');
      sidebarLinks.forEach(link => {
        if (link.getAttribute('data-view') === viewId) {
          link.classList.add('active');
        } else {
          link.classList.remove('active');
        }
      });

      // Toggle views visibility
      const views = document.querySelectorAll('.dashboard-view');
      views.forEach(view => view.classList.remove('active'));
      targetView.classList.add('active');

      this.state.activeView = viewId;

      // Update top bar title
      const label = document.querySelector(`.sidebar-link[data-view="${viewId}"] span`)?.textContent || 'Dashboard';
      this.elements.topbarTitle.textContent = label;

      // Load data for specific views
      this.loadViewData(viewId);
    }

    /**
     * Dynamic content loader router
     */
    loadViewData(viewId) {
      switch (viewId) {
        // Patients
        case 'patient_overview':
          this.loadPatientOverview();
          break;
        case 'patient_book':
          this.loadPatientBook();
          break;
        case 'patient_appointments':
          this.loadPatientAppointments();
          break;
        case 'patient_history':
          this.loadPatientHistory();
          break;
        
        // Doctors
        case 'doctor_overview':
          this.loadDoctorOverview();
          break;
        case 'doctor_appointments':
          this.loadDoctorAppointments();
          break;
        case 'doctor_patients':
          this.loadDoctorPatients();
          break;

        // Admins
        case 'admin_overview':
          this.loadAdminOverview();
          break;
        case 'admin_doctors':
          this.loadAdminDoctors();
          break;
        case 'admin_patients':
          this.loadAdminPatients();
          break;
        case 'admin_appointments':
          this.loadAdminAppointments();
          break;
      }
    }

    // ==========================================
    // PATIENT DATA MODULES
    // ==========================================
    async loadPatientOverview() {
      const apps = await this.apiRequest('/appointments?size=5');
      const profile = await this.apiRequest(`/patients/${this.state.user.id}`);
      
      if (apps && profile) {
        document.getElementById('patientTotalAppointments').textContent = apps.totalElements;
        
        const approvedCount = apps.content.filter(a => a.status === 'APPROVED').length;
        document.getElementById('patientActiveAppointments').textContent = approvedCount;

        const tableBody = document.querySelector('#patientOverviewAppointmentsTable tbody');
        tableBody.innerHTML = '';

        if (apps.content.length === 0) {
          tableBody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--text-muted);">No recent appointments.</td></tr>';
        } else {
          apps.content.forEach(a => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
              <td><strong>${a.doctorName}</strong></td>
              <td>${a.appointmentDate}</td>
              <td>${a.appointmentTime.substring(0, 5)}</td>
              <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
            `;
            tableBody.appendChild(tr);
          });
        }
      }

      // Fetch patient's medical records
      const records = await this.apiRequest(`/patients/${this.state.user.id}`);
      if (records) {
        // In the model, medical records are linked. Let's get the specific Patient record details
        // To count records, we fetch records or pull them from history
        const history = await this.apiRequest(`/patients/${this.state.user.id}`); // This gets Patient details.
        // Wait, patient profile might not contain all medical records in the DTO. Let's see PatientDTO.
        // PatientDTO has id, name, email, age, gender, phone.
        // Ah, let's load patient history view first to see what EHR structure is used
      }
      
      // Let's call history fetch to count
      const history = await this.apiRequest(`/patients/${this.state.user.id}`);
      // Let's default EHR records counter to history records length if we query history
    }

    async loadPatientBook() {
      const doctorsPage = await this.apiRequest('/doctors?size=50');
      const container = document.getElementById('doctorCardsContainer');
      container.innerHTML = '';
      document.getElementById('bookDoctorId').value = '';

      if (doctorsPage && doctorsPage.content) {
        const availableDoctors = doctorsPage.content.filter(d => d.availableStatus);
        
        if (availableDoctors.length === 0) {
          container.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1;">No doctors are currently available for booking.</p>';
          return;
        }

        availableDoctors.forEach(doc => {
          const card = document.createElement('div');
          card.className = 'doctor-select-card';
          card.innerHTML = `
            <h4 style="margin-bottom: 0.25rem;">${doc.name}</h4>
            <p style="color: var(--primary); font-size: 0.85rem; font-weight: 700;">${doc.specialization}</p>
            <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.5rem;">${doc.email}</p>
          `;
          card.addEventListener('click', () => {
            document.querySelectorAll('.doctor-select-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            document.getElementById('bookDoctorId').value = doc.id;
          });
          container.appendChild(card);
        });
      }
    }

    async loadPatientAppointments() {
      const page = await this.apiRequest('/appointments?size=50');
      const tableBody = document.querySelector('#patientAppointmentsTable tbody');
      tableBody.innerHTML = '';

      if (page && page.content) {
        if (page.content.length === 0) {
          tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No appointments booked.</td></tr>';
          return;
        }

        page.content.forEach(a => {
          const tr = document.createElement('tr');
          const isPending = a.status === 'PENDING';
          const actionBtn = isPending 
            ? `<button class="btn-secondary" onclick="window.app.cancelAppointment(${a.id})" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; color: var(--accent);">Cancel</button>` 
            : `<span style="color: var(--text-muted); font-size: 0.85rem;">None</span>`;

          tr.innerHTML = `
            <td><strong>${a.doctorName}</strong></td>
            <td>Doctor</td>
            <td>${a.appointmentDate}</td>
            <td>${a.appointmentTime.substring(0, 5)}</td>
            <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
            <td class="actions-cell">${actionBtn}</td>
          `;
          tableBody.appendChild(tr);
        });
      }
    }

    async cancelAppointment(appointmentId) {
      if (confirm('Are you sure you want to cancel this appointment?')) {
        const response = await this.apiRequest(`/appointments/${appointmentId}`, 'PATCH', {
          status: 'CANCELLED'
        });
        if (response) {
          this.showToast('Appointment cancelled successfully', 'success');
          if (this.state.activeView === 'patient_appointments') {
            this.loadPatientAppointments();
          } else if (this.state.activeView === 'doctor_appointments') {
            this.loadDoctorAppointments();
          } else if (this.state.activeView === 'admin_appointments') {
            this.loadAdminAppointments();
          }
        }
      }
    }

    }

    async loadPatientHistory() {
      const container = document.getElementById('patientRecordsList');
      container.innerHTML = '<div class="spinner"></div>';

      const response = await this.apiRequest('/medical-records?size=50');
      if (response && response.content) {
        container.innerHTML = '';
        if (response.content.length === 0) {
          container.innerHTML = '<p style="color: var(--text-muted);">No clinical history records found.</p>';
          const totalRecordsElem = document.getElementById('patientTotalRecords');
          if (totalRecordsElem) totalRecordsElem.textContent = '0';
          return;
        }

        const totalRecordsElem = document.getElementById('patientTotalRecords');
        if (totalRecordsElem) totalRecordsElem.textContent = response.totalElements;

        response.content.forEach(rec => {
          const card = document.createElement('div');
          card.className = 'dashboard-card';
          card.style.marginBottom = '1rem';
          
          let prescriptionsHtml = '';
          if (rec.prescriptions && rec.prescriptions.length > 0) {
            prescriptionsHtml = `
              <div style="margin-top: 1rem; border-top: 1px solid var(--border); padding-top: 1rem;">
                <h5 style="margin-bottom: 0.5rem; color: var(--primary);">Prescribed Medications</h5>
                <ul style="list-style: none; padding-left: 0; display: flex; flex-direction: column; gap: 0.5rem;">
                  ${rec.prescriptions.map(p => `
                    <li style="background-color: var(--bg-app); padding: 0.75rem 1rem; border-radius: var(--radius-sm); border: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center;">
                      <div>
                        <strong>${p.medication}</strong> - <span style="font-size: 0.9rem; color: var(--text-muted);">${p.dosage}</span>
                        <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.25rem;">${p.instructions}</div>
                      </div>
                      <button class="btn-secondary" onclick="window.app.printPrescription(${p.id})" style="padding: 0.35rem 0.75rem; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 0.25rem;">
                        <svg viewBox="0 0 24 24" style="width: 1rem; height: 1rem; fill: currentColor;"><path d="M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z"/></svg>PrintRx
                      </button>
                    </li>
                  `).join('')}
                </ul>
              </div>
            `;
          } else {
            prescriptionsHtml = `<p style="color: var(--text-muted); font-size: 0.85rem; margin-top: 1rem;">No medications prescribed.</p>`;
          }

          const dateStr = new Date(rec.createdAt).toLocaleDateString(undefined, {
            year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
          });

          card.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.75rem;">
              <div>
                <h4 style="margin-bottom: 0.25rem;">Consultation Record</h4>
                <p style="font-size: 0.85rem; color: var(--text-muted);">Attending Doctor: <strong>${rec.doctorName}</strong></p>
              </div>
              <span style="font-size: 0.85rem; color: var(--text-muted);">${dateStr}</span>
            </div>
            <div style="margin-bottom: 0.5rem;">
              <span style="font-weight: 700; font-size: 0.9rem; color: var(--text-muted); text-transform: uppercase;">Diagnosis:</span>
              <p style="margin-top: 0.25rem; white-space: pre-wrap;">${rec.diagnosis}</p>
            </div>
            <div>
              <span style="font-weight: 700; font-size: 0.9rem; color: var(--text-muted); text-transform: uppercase;">Treatment Plan:</span>
              <p style="margin-top: 0.25rem; white-space: pre-wrap;">${rec.treatment}</p>
            </div>
            ${prescriptionsHtml}
          `;
          container.appendChild(card);
        });
      } else {
        container.innerHTML = '<p style="color: var(--accent);">Failed to load history records.</p>';
      }
    }

    async printPrescription(prescriptionId) {
      const pres = await this.apiRequest(`/prescriptions/${prescriptionId}`);
      if (pres) {
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
          <html>
          <head>
            <title>Prescription #${pres.id}</title>
            <style>
              body { font-family: 'Plus Jakarta Sans', sans-serif; padding: 3rem; color: #1e1e24; }
              .header { border-bottom: 2px solid #5a4eff; padding-bottom: 1.5rem; margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center; }
              .title { font-size: 2rem; font-weight: 800; color: #5a4eff; margin: 0; }
              .rx-symbol { font-size: 3rem; font-weight: 800; color: #5a4eff; margin-bottom: 1.5rem; }
              .details { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 2.5rem; background: #f8f8fa; padding: 1.5rem; border-radius: 8px; }
              .details div { font-size: 0.95rem; }
              .details strong { color: #5a4eff; }
              .medication-card { border: 1px solid #e2e2ea; border-radius: 8px; padding: 2rem; margin-bottom: 3rem; background: #ffffff; }
              .medication-name { font-size: 1.5rem; font-weight: 700; color: #1e1e24; margin-bottom: 0.5rem; }
              .dosage { font-size: 1.1rem; color: #5a4eff; font-weight: 600; margin-bottom: 1rem; }
              .instructions { font-size: 1rem; color: #5c5c6d; line-height: 1.6; }
              .footer { border-top: 1px solid #e2e2ea; padding-top: 1.5rem; margin-top: 4rem; text-align: center; font-size: 0.85rem; color: #9c9ca5; }
            </style>
          </head>
          <body>
            <div class="header">
              <div>
                <h1 class="title">EKClinic Pharmacy</h1>
                <p style="margin: 0.25rem 0 0 0; color: #5c5c6d;">Digital Prescription Slip</p>
              </div>
              <div style="text-align: right;">
                <strong>Date:</strong> ${new Date().toLocaleDateString()}
              </div>
            </div>
            <div class="rx-symbol">℞</div>
            <div class="details">
              <div><strong>Prescription ID:</strong> #${pres.id}</div>
              <div><strong>Medical Record ID:</strong> #${pres.medicalRecordId}</div>
              <div><strong>Patient ID:</strong> #${pres.patientId || 'N/A'}</div>
            </div>
            <div class="medication-card">
              <div class="medication-name">${pres.medication}</div>
              <div class="dosage">Dosage: ${pres.dosage}</div>
              <div class="instructions"><strong>Instructions:</strong> ${pres.instructions}</div>
            </div>
            <div class="footer">
              Thank you for choosing EKClinic. Please consult your physician if you experience any side effects.
            </div>
            <script>
              window.onload = function() { window.print(); window.close(); }
            </script>
          </body>
          </html>
        `);
        printWindow.document.close();
      }
    }

    // ==========================================
    // DOCTOR DATA MODULES
    // ==========================================
    async loadDoctorOverview() {
      const page = await this.apiRequest('/appointments?size=50');
      const pendingCountElem = document.getElementById('doctorPendingAppointments');
      const totalVisitsElem = document.getElementById('doctorTotalVisits');
      const tableBody = document.querySelector('#doctorPendingAppointmentsTable tbody');
      
      if (page && page.content) {
        const pendingApps = page.content.filter(a => a.status === 'PENDING');
        const approvedCount = page.content.filter(a => a.status === 'APPROVED').length;
        
        if (pendingCountElem) pendingCountElem.textContent = pendingApps.length;
        if (totalVisitsElem) totalVisitsElem.textContent = approvedCount;
        
        if (tableBody) {
          tableBody.innerHTML = '';
          if (pendingApps.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--text-muted);">No pending appointments.</td></tr>';
            return;
          }
          
          pendingApps.forEach(a => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
              <td><strong>${a.patientName}</strong></td>
              <td>${a.appointmentDate}</td>
              <td>${a.appointmentTime.substring(0, 5)}</td>
              <td class="actions-cell">
                <button class="btn-primary" onclick="window.app.updateAppointmentStatus(${a.id}, 'APPROVED')" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; width: auto; background-color: hsl(150, 80%, 35%); box-shadow: none;">Approve</button>
                <button class="btn-secondary" onclick="window.app.updateAppointmentStatus(${a.id}, 'CANCELLED')" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; color: var(--accent); border-color: var(--accent);">Cancel</button>
              </td>
            `;
            tableBody.appendChild(tr);
          });
        }
      }
    }

    async loadDoctorAppointments() {
      const page = await this.apiRequest('/appointments?size=50');
      const tableBody = document.querySelector('#doctorAppointmentsTable tbody');
      
      if (page && page.content && tableBody) {
        tableBody.innerHTML = '';
        if (page.content.length === 0) {
          tableBody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No appointments found.</td></tr>';
          return;
        }
        
        page.content.forEach(a => {
          const tr = document.createElement('tr');
          let actionHtml = '';
          
          if (a.status === 'APPROVED') {
            actionHtml = `<button class="btn-primary" onclick="window.app.openCreateEhrModal(${a.patientId}, '${a.patientName}')" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; width: auto;">Create EHR Record</button>`;
          } else if (a.status === 'PENDING') {
            actionHtml = `
              <button class="btn-primary" onclick="window.app.updateAppointmentStatus(${a.id}, 'APPROVED')" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; width: auto; background-color: hsl(150, 80%, 35%); box-shadow: none; margin-right: 0.25rem;">Approve</button>
              <button class="btn-secondary" onclick="window.app.updateAppointmentStatus(${a.id}, 'CANCELLED')" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; color: var(--accent); border-color: var(--accent);">Cancel</button>
            `;
          } else {
            actionHtml = `<span style="color: var(--text-muted); font-size: 0.85rem;">None</span>`;
          }
          
          tr.innerHTML = `
            <td><strong>${a.patientName}</strong></td>
            <td>${a.appointmentDate}</td>
            <td>${a.appointmentTime.substring(0, 5)}</td>
            <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
            <td class="actions-cell">${actionHtml}</td>
          `;
          tableBody.appendChild(tr);
        });
      }
    }

    openCreateEhrModal(patientId, patientName) {
      document.getElementById('createEhrForm').reset();
      document.getElementById('ehrPatientId').value = patientId;
      this.state.tempPrescriptions = [];
      this.renderTempPrescriptions();
      this.openModal('createEhrModal');
    }

    async loadDoctorPatients() {
      const page = await this.apiRequest('/patients?size=50');
      const tableBody = document.querySelector('#doctorPatientsTable tbody');
      
      if (page && page.content && tableBody) {
        tableBody.innerHTML = '';
        if (page.content.length === 0) {
          tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--text-muted);">No patients registered.</td></tr>';
          return;
        }
        
        page.content.forEach(p => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>#${p.id}</td>
            <td><strong>${p.name}</strong></td>
            <td>${p.email}</td>
            <td>${p.age || 'N/A'}</td>
            <td>${p.gender || 'N/A'}</td>
            <td>${p.phone || 'N/A'}</td>
            <td class="actions-cell">
              <button class="btn-secondary" onclick="window.app.openPatientEhrModal(${p.id}, '${p.name}')" style="padding: 0.4rem 0.8rem; font-size: 0.8rem;">View History (EHR)</button>
            </td>
          `;
          tableBody.appendChild(tr);
        });
      }
    }

    // ==========================================
    // ADMIN DATA MODULES
    // ==========================================
    async loadAdminOverview() {
      const docs = await this.apiRequest('/doctors?size=1');
      const pats = await this.apiRequest('/patients?size=1');
      const apps = await this.apiRequest('/appointments?size=1');
      
      if (docs) document.getElementById('adminTotalDoctors').textContent = docs.totalElements;
      if (pats) document.getElementById('adminTotalPatients').textContent = pats.totalElements;
      if (apps) document.getElementById('adminTotalAppointments').textContent = apps.totalElements;
      
      const recentApps = await this.apiRequest('/appointments?size=5');
      const tableBody = document.querySelector('#adminOverviewAppointmentsTable tbody');
      if (recentApps && recentApps.content && tableBody) {
        tableBody.innerHTML = '';
        if (recentApps.content.length === 0) {
          tableBody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No system bookings.</td></tr>';
          return;
        }
        recentApps.content.forEach(a => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td><strong>${a.patientName}</strong></td>
            <td>Dr. ${a.doctorName}</td>
            <td>${a.appointmentDate}</td>
            <td>${a.appointmentTime.substring(0, 5)}</td>
            <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
          `;
          tableBody.appendChild(tr);
        });
      }
    }

    async loadAdminDoctors() {
      const page = await this.apiRequest('/doctors?size=50');
      const tableBody = document.querySelector('#adminDoctorsTable tbody');
      
      if (page && page.content && tableBody) {
        tableBody.innerHTML = '';
        if (page.content.length === 0) {
          tableBody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No doctors registered.</td></tr>';
          return;
        }
        page.content.forEach(doc => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td><strong>${doc.name}</strong></td>
            <td>${doc.email}</td>
            <td>${doc.specialization}</td>
            <td><span class="badge badge-${doc.availableStatus ? 'approved' : 'cancelled'}">${doc.availableStatus ? 'Available' : 'Unavailable'}</span></td>
            <td class="actions-cell">
              <button class="action-btn-icon" onclick="window.app.editDoctor(${doc.id})" title="Edit Doctor">
                <svg viewBox="0 0 24 24" style="width: 1.1rem; height: 1.1rem; fill: currentColor;"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
              </button>
              <button class="action-btn-icon" onclick="window.app.deleteDoctor(${doc.id})" title="Remove Doctor" style="color: var(--accent);">
                <svg viewBox="0 0 24 24" style="width: 1.1rem; height: 1.1rem; fill: currentColor;"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
              </button>
            </td>
          `;
          tableBody.appendChild(tr);
        });
      }
    }

    async loadAdminPatients() {
      const name = document.getElementById('searchPatientName').value.trim();
      const phone = document.getElementById('searchPatientPhone').value.trim();
      const ageVal = document.getElementById('searchPatientAge').value.trim();
      const age = ageVal ? parseInt(ageVal) : null;
      
      let patients = [];
      if (name || phone || age) {
        let queryParams = [];
        if (name) queryParams.push(`name=${encodeURIComponent(name)}`);
        if (phone) queryParams.push(`phone=${encodeURIComponent(phone)}`);
        if (age) queryParams.push(`age=${age}`);
        
        const searchRes = await this.apiRequest(`/patients/search?${queryParams.join('&')}`);
        if (searchRes) patients = searchRes;
      } else {
        const pageRes = await this.apiRequest('/patients?size=50');
        if (pageRes && pageRes.content) patients = pageRes.content;
      }

      const tableBody = document.querySelector('#adminPatientsTable tbody');
      if (tableBody) {
        tableBody.innerHTML = '';
        if (patients.length === 0) {
          tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No patients found.</td></tr>';
          return;
        }
        patients.forEach(p => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td><strong>${p.name}</strong></td>
            <td>${p.email}</td>
            <td>${p.age || 'N/A'}</td>
            <td>${p.gender || 'N/A'}</td>
            <td>${p.phone || 'N/A'}</td>
            <td class="actions-cell">
              <button class="btn-secondary" onclick="window.app.openPatientEhrModal(${p.id}, '${p.name}')" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; margin-right: 0.25rem;">EHR History</button>
              <button class="btn-secondary" onclick="window.app.deletePatient(${p.id})" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; color: var(--accent); border-color: var(--accent);">Delete</button>
            </td>
          `;
          tableBody.appendChild(tr);
        });
      }
    }

    async loadAdminAppointments() {
      const page = await this.apiRequest('/appointments?size=50');
      const tableBody = document.querySelector('#adminAppointmentsTable tbody');
      
      if (page && page.content && tableBody) {
        tableBody.innerHTML = '';
        if (page.content.length === 0) {
          tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--text-muted);">No appointments registered.</td></tr>';
          return;
        }
        page.content.forEach(a => {
          const tr = document.createElement('tr');
          let actionBtn = '';
          if (a.status === 'PENDING' || a.status === 'APPROVED') {
            actionBtn = `<button class="btn-secondary" onclick="window.app.cancelAppointment(${a.id})" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; color: var(--accent); border-color: var(--accent);">Cancel</button>`;
          } else {
            actionBtn = `<span style="color: var(--text-muted); font-size: 0.85rem;">None</span>`;
          }
          tr.innerHTML = `
            <td>#${a.id}</td>
            <td><strong>${a.patientName}</strong></td>
            <td>Dr. ${a.doctorName}</td>
            <td>${a.appointmentDate}</td>
            <td>${a.appointmentTime.substring(0, 5)}</td>
            <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
            <td class="actions-cell">${actionBtn}</td>
          `;
          tableBody.appendChild(tr);
        });
      }
    }

    async deleteDoctor(doctorId) {
      if (confirm('Are you sure you want to remove this doctor from the medical staff?')) {
        const response = await this.apiRequest(`/doctors/${doctorId}`, 'DELETE');
        if (response) {
          this.showToast('Doctor removed successfully', 'success');
          this.loadAdminDoctors();
        }
      }
    }

    async editDoctor(doctorId) {
      const doc = await this.apiRequest(`/doctors/${doctorId}`);
      if (doc) {
        document.getElementById('doctorModalTitle').textContent = 'Edit Doctor Details';
        document.getElementById('editDoctorId').value = doc.id;
        document.getElementById('doctorModalName').value = doc.name;
        document.getElementById('doctorModalEmail').value = doc.email;
        document.getElementById('doctorModalSpecialization').value = doc.specialization;
        document.getElementById('doctorModalAvailable').value = doc.availableStatus ? 'true' : 'false';
        
        document.getElementById('doctorModalPasswordContainer').style.display = 'none';
        document.getElementById('doctorModalPassword').required = false;
        
        this.openModal('addDoctorModal');
      }
    }

    async deletePatient(patientId) {
      if (confirm('Are you sure you want to delete this patient record and all associations?')) {
        const response = await this.apiRequest(`/patients/${patientId}`, 'DELETE');
        if (response) {
          this.showToast('Patient record deleted successfully', 'success');
          this.loadAdminPatients();
        }
      }
    }

    async updateAppointmentStatus(appointmentId, status) {
      const response = await this.apiRequest(`/appointments/${appointmentId}`, 'PATCH', { status });
      if (response) {
        this.showToast(`Appointment status updated to ${status}!`, 'success');
        this.loadViewData(this.state.activeView);
      }
    }

    async openPatientEhrModal(patientId, patientName) {
      document.getElementById('ehrModalTitle').textContent = `Clinical Record for ${patientName}`;
      document.getElementById('ehrPatientId').value = patientId;
      
      const body = document.getElementById('ehrModalBody');
      body.innerHTML = '<div class="spinner"></div>';
      
      this.openModal('viewPatientEhrModal');
      
      const response = await this.apiRequest(`/medical-records?patientId=${patientId}&size=50`);
      if (response && response.content) {
        body.innerHTML = '';
        if (response.content.length === 0) {
          body.innerHTML = '<p style="color: var(--text-muted); padding: 1rem 0;">No consultation history records exist for this patient.</p>';
          return;
        }
        
        response.content.forEach(rec => {
          const recDiv = document.createElement('div');
          recDiv.style.borderBottom = '1px solid var(--border)';
          recDiv.style.padding = '1rem 0';
          recDiv.style.marginBottom = '0.5rem';
          
          let prescriptionsHtml = '';
          if (rec.prescriptions && rec.prescriptions.length > 0) {
            prescriptionsHtml = `
              <div style="margin-top: 0.5rem; padding-left: 1rem; border-left: 2px solid var(--primary);">
                <strong style="font-size: 0.85rem; color: var(--primary);">Prescribed:</strong>
                <ul style="margin: 0.25rem 0 0 0; padding-left: 1rem; font-size: 0.85rem; color: var(--text-muted);">
                  ${rec.prescriptions.map(p => `
                    <li><strong>${p.medication}</strong> - ${p.dosage} (${p.instructions || 'No instructions'})</li>
                  `).join('')}
                </ul>
              </div>
            `;
          }
          
          const dateStr = new Date(rec.createdAt).toLocaleDateString(undefined, {
            year: 'numeric', month: 'short', day: 'numeric'
          });
          
          recDiv.innerHTML = `
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.9rem;">
              <strong>Consulted by: ${rec.doctorName}</strong>
              <span style="color: var(--text-muted); font-size: 0.8rem;">${dateStr}</span>
            </div>
            <div style="font-size: 0.9rem; margin-bottom: 0.25rem;">
              <strong>Diagnosis:</strong> ${rec.diagnosis}
            </div>
            <div style="font-size: 0.9rem;">
              <strong>Treatment Plan:</strong> ${rec.treatment}
            </div>
            ${prescriptionsHtml}
          `;
          body.appendChild(recDiv);
        });
      } else {
        body.innerHTML = '<p style="color: var(--accent);">Failed to load clinical records.</p>';
      }
    }

    // ==========================================
    // UI TOAST / MODAL SYSTEM HELPERS
    // ==========================================
    openModal(modalId) {
      const modal = document.getElementById(modalId);
      if (modal) {
        modal.classList.add('active');
      }
    }

    closeModal(modalId) {
      const modal = document.getElementById(modalId);
      if (modal) {
        modal.classList.remove('active');
      }
    }

    renderTempPrescriptions() {
      const container = document.getElementById('modalPrescriptionList');
      if (!container) return;
      container.innerHTML = '';
      
      this.state.tempPrescriptions.forEach((p, idx) => {
        const item = document.createElement('div');
        item.style.display = 'flex';
        item.style.justifyContent = 'space-between';
        item.style.alignItems = 'center';
        item.style.backgroundColor = 'var(--bg-app)';
        item.style.padding = '0.5rem 1rem';
        item.style.borderRadius = 'var(--radius-sm)';
        item.style.border = '1px solid var(--border)';
        item.style.fontSize = '0.9rem';
        item.style.marginBottom = '0.25rem';
        
        item.innerHTML = `
          <div>
            <strong>${p.medication}</strong> - ${p.dosage} (${p.instructions || 'No instructions'})
          </div>
          <button type="button" class="btn-secondary" onclick="window.app.removeTempPrescription(${idx})" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; color: var(--accent); border-color: var(--accent);">Remove</button>
        `;
        container.appendChild(item);
      });
    }

    removeTempPrescription(index) {
      this.state.tempPrescriptions.splice(index, 1);
      this.renderTempPrescriptions();
    }

    showToast(message, type = 'info') {
      const container = this.elements.toastContainer;
      if (!container) return;
      const toast = document.createElement('div');
      toast.className = `toast toast-${type}`;
      toast.textContent = message;
      container.appendChild(toast);
      
      setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
      }, 4000);
    }
  }

  // Bind app initialization to DOM load
  document.addEventListener('DOMContentLoaded', () => {
    window.app = new EKClinicApp();
    window.app.init();
  });
})();
