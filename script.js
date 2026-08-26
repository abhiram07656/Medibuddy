// ==========================================
// MediBuddy REST API Client & Medical Engine
// ==========================================

const API_BASE_URL = 'http://127.0.0.1:5000/api';

// Token Management
function getAuthToken() {
    return localStorage.getItem('medibuddy_jwt_token') || '';
}

function setAuthToken(token) {
    if (token) localStorage.setItem('medibuddy_jwt_token', token);
    else localStorage.removeItem('medibuddy_jwt_token');
}

// REST API Fetch Wrapper
async function apiRequest(endpoint, method = 'GET', data = null, isFormData = false) {
    const headers = {};
    const token = getAuthToken();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    if (!isFormData && data) {
        headers['Content-Type'] = 'application/json';
    }

    const config = {
        method,
        headers
    };

    if (data) {
        config.body = isFormData ? data : JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        const json = await response.json();

        if (!response.ok) {
            throw new Error(json.error || 'API Request failed');
        }

        return json;
    } catch (error) {
        console.error(`API Error [${method} ${endpoint}]:`, error.message);
        throw error;
    }
}

// --- Default Medical Dataset & Local AI Evaluation ---
const DEFAULT_MEDICAL_DATASET = [
    { id: 'cond_1', name: 'Migraine with Aura', symptoms: ['headache', 'throbbing headache', 'visual aura', 'light sensitivity', 'nausea', 'dizziness'], severity: 'Moderate', treatment: 'Rest in a dark, quiet room. Apply cold compress and stay hydrated.', medications: 'Ibuprofen 400mg, Sumatriptan 50mg', specialist: 'Neurologist' },
    { id: 'cond_2', name: 'Dengue Fever', symptoms: ['high fever', 'fever', 'joint pain', 'body ache', 'pain behind eyes', 'fatigue'], severity: 'High', treatment: 'Strict bed rest, maintain fluid intake, monitor blood platelet count.', medications: 'Paracetamol 650mg', specialist: 'General Physician' },
    { id: 'cond_3', name: 'Viral Respiratory Infection', symptoms: ['fever', 'dry cough', 'cough', 'fatigue', 'sore throat', 'body pain'], severity: 'Moderate', treatment: 'Isolate, monitor oxygen saturation (SpO2), drink warm fluids.', medications: 'Paracetamol, Vitamin C, Zinc', specialist: 'Pulmonologist' },
    { id: 'cond_4', name: 'Acute Gastroenteritis', symptoms: ['stomach pain', 'diarrhea', 'vomiting', 'nausea', 'abdominal cramps'], severity: 'Moderate', treatment: 'Oral Rehydration Solution (ORS), bland BRAT diet.', medications: 'ORS packets, Probiotics', specialist: 'General Physician' },
    { id: 'cond_5', name: 'Hypertension', symptoms: ['dizziness', 'chest tightness', 'shortness of breath', 'headache', 'palpitations'], severity: 'High', treatment: 'Reduce sodium intake, avoid stress, regular BP monitoring.', medications: 'Amlodipine 5mg, Telmisartan 40mg', specialist: 'Cardiologist' }
];

class MedicalAIModel {
    constructor() { this.activeDataset = DEFAULT_MEDICAL_DATASET; }

    evaluateSymptoms(inputText) {
        const lowerInput = inputText.toLowerCase();
        const emergencyKeywords = ['crushing chest pain', 'heart attack', 'left arm pain', 'stroke', 'unconscious', 'severe bleeding'];
        for (const kw of emergencyKeywords) {
            if (lowerInput.includes(kw)) {
                return { isEmergency: true, title: 'EMERGENCY ALERT', summary: 'Emergency care needed immediately. Call 911/108 or go to nearest ER.', treatment: 'Keep patient calm, seated, and unconstricted.' };
            }
        }

        const scoredMatches = this.activeDataset.map(item => {
            let score = 0;
            item.symptoms.forEach(sym => { if (lowerInput.includes(sym.toLowerCase())) score += 2; });
            return { condition: item, score };
        }).filter(m => m.score > 0).sort((a, b) => b.score - a.score);

        if (scoredMatches.length === 0) {
            return { isEmergency: false, title: 'General Health Inquiry', summary: 'Ensure adequate rest and hydration. Consult a physician if symptoms persist.', treatment: 'Maintain healthy diet, drink warm fluids, rest.' };
        }

        const topMatch = scoredMatches[0].condition;
        return { isEmergency: topMatch.severity === 'Emergency', title: `Evaluation: ${topMatch.name}`, matchedCondition: topMatch.name, confidence: Math.min(99, Math.round(75 + scoredMatches[0].score * 8)) + '%', summary: `Symptoms correlate with clinical indicators for ${topMatch.name}.`, treatment: topMatch.treatment, medications: topMatch.medications, specialist: topMatch.specialist };
    }
}

const aiModel = new MedicalAIModel();
let currentUser = null;

// ==========================================
// DOM Initialization & Event Listeners
// ==========================================
document.addEventListener('DOMContentLoaded', async () => {
    // DOM Elements
    const loginBtn = document.getElementById('login-btn');
    const signupBtn = document.getElementById('signup-btn');
    const mobileLoginBtn = document.getElementById('mobile-login-btn');
    const mobileSignupBtn = document.getElementById('mobile-signup-btn');
    const authModalOverlay = document.getElementById('auth-modal-overlay');
    const closeAuthModal = document.getElementById('close-auth-modal');
    const authTabs = document.querySelectorAll('.auth-tab');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');

    const profileAvatarTrigger = document.getElementById('profile-avatar-trigger');
    const userProfileMenu = document.getElementById('user-profile-menu');
    const menuEditProfile = document.getElementById('menu-edit-profile');
    const menuHealthVault = document.getElementById('menu-health-vault');
    const menuLogoutBtn = document.getElementById('menu-logout-btn');

    const hamburger = document.getElementById('hamburger');
    const navLinks = document.getElementById('nav-links');

    const findMedicineBtn = document.getElementById('find-medicine');
    const checkoutModalOverlay = document.getElementById('checkout-modal-overlay');
    const closeCheckoutModal = document.getElementById('close-checkout-modal');
    const checkoutForm = document.getElementById('checkout-form');

    const appointmentModalOverlay = document.getElementById('appointment-modal-overlay');
    const closeAppointmentModal = document.getElementById('close-appointment-modal');
    const appointmentForm = document.getElementById('appointment-form');
    const appointmentSpecialist = document.getElementById('appointment-specialist');
    const bookAppointmentButtons = document.querySelectorAll('.book-appointment');

    const infoTabs = document.querySelectorAll('.info-tab');
    const tabContents = document.querySelectorAll('.tab-content');
    const saveBasicInfoBtn = document.getElementById('save-basic-info');
    const saveHealthInfoBtn = document.getElementById('save-health-info');
    const addContactBtn = document.getElementById('add-contact');
    const contactModalOverlay = document.getElementById('contact-modal-overlay');
    const closeContactModal = document.getElementById('close-contact-modal');
    const contactForm = document.getElementById('contact-form');
    const certificateUpload = document.getElementById('certificateUpload');

    const callModalOverlay = document.getElementById('call-modal-overlay');
    const closeCallModal = document.getElementById('close-call-modal');
    const endCallBtn = document.getElementById('end-call-btn');
    const documentModalOverlay = document.getElementById('document-modal-overlay');
    const closeDocumentModal = document.getElementById('close-document-modal');

    const chatbotIcon = document.getElementById('chatbot-icon');
    const chatbotWindow = document.getElementById('chatbot-window');
    const closeChatbot = document.getElementById('close-chatbot');
    const clearChatBtn = document.getElementById('clear-chat');
    const chatMessages = document.getElementById('chatbot-messages');
    const chatInput = document.getElementById('chatbot-input');
    const sendMessageBtn = document.getElementById('send-message');

    // --- Check Auth Token with Backend API ---
    await checkAuthAndLoadUser();

    // --- Navigation & Mobile Menu ---
    if (hamburger) {
        hamburger.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            hamburger.classList.toggle('active');
        });
    }

    // --- Profile Dropdown Menu ---
    if (profileAvatarTrigger) {
        profileAvatarTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            userProfileMenu.classList.toggle('open');
        });
    }

    document.addEventListener('click', (e) => {
        if (userProfileMenu && !userProfileMenu.contains(e.target)) {
            userProfileMenu.classList.remove('open');
        }
    });

    if (menuEditProfile) {
        menuEditProfile.addEventListener('click', (e) => {
            e.preventDefault();
            userProfileMenu.classList.remove('open');
            const personalInfoSection = document.getElementById('personal-info');
            if (personalInfoSection) personalInfoSection.scrollIntoView({ behavior: 'smooth' });
            infoTabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            const basicTab = document.querySelector('.info-tab[data-tab="basic-info"]');
            const basicContent = document.getElementById('basic-info');
            if (basicTab) basicTab.classList.add('active');
            if (basicContent) basicContent.classList.add('active');
        });
    }

    if (menuHealthVault) {
        menuHealthVault.addEventListener('click', (e) => {
            e.preventDefault();
            userProfileMenu.classList.remove('open');
            const personalInfoSection = document.getElementById('personal-info');
            if (personalInfoSection) personalInfoSection.scrollIntoView({ behavior: 'smooth' });
        });
    }

    if (menuLogoutBtn) {
        menuLogoutBtn.addEventListener('click', () => logout());
    }

    // Preset Avatars Selection
    document.querySelectorAll('.preset-avatar-btn').forEach(img => {
        img.addEventListener('click', () => {
            document.querySelectorAll('.preset-avatar-btn').forEach(i => i.style.borderColor = 'var(--border-color)');
            img.style.borderColor = 'var(--primary)';
            const avatarInput = document.getElementById('profile-avatar-url');
            if (avatarInput) avatarInput.value = img.src;
        });
    });

    // --- Auth Modals ---
    if (loginBtn) loginBtn.addEventListener('click', () => { showModal(authModalOverlay); switchAuthTab('login-form'); });
    if (signupBtn) signupBtn.addEventListener('click', () => { showModal(authModalOverlay); switchAuthTab('signup-form'); });
    if (mobileLoginBtn) mobileLoginBtn.addEventListener('click', () => { showModal(authModalOverlay); switchAuthTab('login-form'); });
    if (mobileSignupBtn) mobileSignupBtn.addEventListener('click', () => { showModal(authModalOverlay); switchAuthTab('signup-form'); });

    closeAuthModal.addEventListener('click', () => hideModal(authModalOverlay));
    authModalOverlay.addEventListener('click', (e) => {
        if (e.target === authModalOverlay) hideModal(authModalOverlay);
    });

    authTabs.forEach(tab => {
        tab.addEventListener('click', () => switchAuthTab(tab.getAttribute('data-form')));
    });

    // Login Submit -> Backend REST API
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value.trim();

        try {
            const data = await apiRequest('/auth/login', 'POST', { email, password });
            setAuthToken(data.token);
            await checkAuthAndLoadUser();
            hideModal(authModalOverlay);
            showToast(`Welcome back, ${data.user.name}!`, 'success');
        } catch (error) {
            showToast(error.message || 'Login failed.', 'error');
        }
    });

    // Signup Submit -> Backend REST API
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value.trim();
        const email = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-password').value.trim();
        const confirm = document.getElementById('signup-confirm').value.trim();

        if (password !== confirm) {
            showToast('Passwords do not match.', 'error');
            return;
        }

        try {
            const data = await apiRequest('/auth/signup', 'POST', { name, email, password });
            setAuthToken(data.token);
            switchAuthTab('login-form');
            document.getElementById('login-email').value = email;
            document.getElementById('login-password').value = '';
            signupForm.reset();
            showToast('Registration successful! Please login with your credentials.', 'success');
        } catch (error) {
            showToast(error.message || 'Registration failed.', 'error');
        }
    });

    // --- Pharmacy Search & Order ---
    findMedicineBtn.addEventListener('click', async () => {
        const location = document.getElementById('location').value.trim() || 'Central City';
        const medicineQuery = document.getElementById('medicine').value.trim();

        showToast(`Searching pharmacies in ${location}...`, 'info');

        try {
            const medicines = await apiRequest(`/pharmacy/search?query=${encodeURIComponent(medicineQuery)}&location=${encodeURIComponent(location)}`);
            renderMedicineResults(medicines);
        } catch (error) {
            showToast('Failed to fetch pharmacy inventory.', 'error');
        }
    });

    closeCheckoutModal.addEventListener('click', () => hideModal(checkoutModalOverlay));

    checkoutForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentUser) {
            showModal(authModalOverlay);
            return;
        }

        const medName = document.getElementById('summary-med-name').value;
        const qty = document.getElementById('order-quantity').value;
        const price = parseFloat(document.getElementById('order-med-price').value);
        const address = document.getElementById('order-address').value;
        const payment = document.getElementById('order-payment').value;

        try {
            const data = await apiRequest('/pharmacy/order', 'POST', { medName, quantity: qty, price, address, payment });
            if (!currentUser.medicineOrders) currentUser.medicineOrders = [];
            currentUser.medicineOrders.unshift(data.order);

            hideModal(checkoutModalOverlay);
            animateDeliveryTracker();
            showToast(`Order ${data.order.id} confirmed! Delivery dispatched.`, 'success');
        } catch (error) {
            showToast(error.message || 'Failed to place order.', 'error');
        }
    });

    // --- Appointment Booking ---
    bookAppointmentButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (!currentUser) {
                showModal(authModalOverlay);
                return;
            }
            const type = btn.getAttribute('data-type') || 'video';
            document.getElementById('appointment-type').value = type;
            populateDoctorOptions(appointmentSpecialist.value);
            showModal(appointmentModalOverlay);
        });
    });

    appointmentSpecialist.addEventListener('change', (e) => {
        populateDoctorOptions(e.target.value);
    });

    closeAppointmentModal.addEventListener('click', () => hideModal(appointmentModalOverlay));

    appointmentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentUser) {
            showModal(authModalOverlay);
            return;
        }

        const type = document.getElementById('appointment-type').value;
        const specialist = appointmentSpecialist.value;
        const selectedDoctorEl = document.querySelector('.doctor-option.selected');
        const docId = selectedDoctorEl ? selectedDoctorEl.getAttribute('data-id') : 'doc_1';
        const date = document.getElementById('appointment-date').value;
        const time = document.getElementById('appointment-time').value;
        const reason = document.getElementById('appointment-reason').value;

        try {
            const data = await apiRequest('/appointments', 'POST', { type, specialist, docId, date, time, reason });
            if (!currentUser.appointments) currentUser.appointments = [];
            currentUser.appointments.unshift(data.appointment);
            renderAppointmentsList();

            hideModal(appointmentModalOverlay);
            showToast(`Appointment confirmed with ${data.appointment.doctorName}!`, 'success');
        } catch (error) {
            showToast(error.message || 'Failed to book appointment.', 'error');
        }
    });

    // --- Profile Tabs ---
    infoTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.getAttribute('data-tab');
            infoTabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            tab.classList.add('active');
            const targetContent = document.getElementById(tabId);
            if (targetContent) targetContent.classList.add('active');
        });
    });

    // Save Demographics -> Backend
    saveBasicInfoBtn.addEventListener('click', async () => {
        if (!currentUser) return;
        const avatarUrl = document.getElementById('profile-avatar-url').value.trim() || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80';

        const payload = {
            fullName: document.getElementById('fullname').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            dob: document.getElementById('dob').value,
            address: document.getElementById('address').value,
            profileImg: avatarUrl
        };

        try {
            await apiRequest('/profile/basic', 'PUT', payload);
            await checkAuthAndLoadUser();
            showToast('Profile & avatar details saved successfully!', 'success');
        } catch (error) {
            showToast(error.message || 'Failed to save profile.', 'error');
        }
    });

    // Save Health Info -> Backend
    saveHealthInfoBtn.addEventListener('click', async () => {
        if (!currentUser) return;
        const payload = {
            bloodType: document.getElementById('bloodtype').value,
            height: document.getElementById('height').value,
            weight: document.getElementById('weight').value,
            allergies: document.getElementById('allergies').value,
            conditions: document.getElementById('conditions').value,
            medications: document.getElementById('medications').value
        };

        try {
            await apiRequest('/profile/health', 'PUT', payload);
            showToast('Health metrics saved successfully!', 'success');
        } catch (error) {
            showToast(error.message || 'Failed to save health metrics.', 'error');
        }
    });

    // --- Emergency Contacts CRUD ---
    addContactBtn.addEventListener('click', () => {
        if (!currentUser) {
            showModal(authModalOverlay);
            return;
        }
        document.getElementById('contact-id').value = '';
        document.getElementById('contact-name').value = '';
        document.getElementById('contact-relationship').value = '';
        document.getElementById('contact-phone').value = '';
        document.getElementById('contact-modal-title').textContent = 'Add Emergency Contact';
        showModal(contactModalOverlay);
    });

    closeContactModal.addEventListener('click', () => hideModal(contactModalOverlay));

    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const cid = document.getElementById('contact-id').value;
        const name = document.getElementById('contact-name').value.trim();
        const rel = document.getElementById('contact-relationship').value.trim();
        const phone = document.getElementById('contact-phone').value.trim();

        try {
            if (cid) {
                await apiRequest(`/contacts/${cid}`, 'PUT', { name, relationship: rel, phone });
            } else {
                await apiRequest('/contacts', 'POST', { name, relationship: rel, phone });
            }
            await reloadUserContacts();
            hideModal(contactModalOverlay);
            showToast('Emergency contact saved!', 'success');
        } catch (error) {
            showToast(error.message || 'Failed to save contact.', 'error');
        }
    });

    // --- Document Upload -> Multer Backend ---
    certificateUpload.addEventListener('change', async (e) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        const formData = new FormData();
        Array.from(files).forEach(file => formData.append('documents', file));

        try {
            const data = await apiRequest('/vault/upload', 'POST', formData, true);
            await reloadUserCertificates();
            showToast(data.message, 'success');
        } catch (error) {
            showToast(error.message || 'Failed to upload document.', 'error');
        }
    });

    // Close Modals
    closeCallModal.addEventListener('click', () => hideModal(callModalOverlay));
    endCallBtn.addEventListener('click', () => { hideModal(callModalOverlay); showToast('Consultation ended.', 'info'); });
    closeDocumentModal.addEventListener('click', () => hideModal(documentModalOverlay));

    // Chatbot
    chatbotIcon.addEventListener('click', () => {
        chatbotWindow.style.display = chatbotWindow.style.display === 'flex' ? 'none' : 'flex';
        chatInput.focus();
    });

    closeChatbot.addEventListener('click', () => chatbotWindow.style.display = 'none');
    clearChatBtn.addEventListener('click', () => {
        chatMessages.innerHTML = `<div class="message bot-message">Chat cleared. How can I help you today?<div class="message-time">Just now</div></div>`;
    });

    sendMessageBtn.addEventListener('click', handleUserChatMessage);
    chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') handleUserChatMessage(); });

    document.querySelectorAll('.quick-reply').forEach(btn => {
        btn.addEventListener('click', () => {
            chatInput.value = btn.getAttribute('data-query');
            handleUserChatMessage();
        });
    });

    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById('appointment-date');
    if (dateInput) { dateInput.min = today; dateInput.value = today; }
});

// ==========================================
// Auth & Data Loading Helpers
// ==========================================

async function checkAuthAndLoadUser() {
    const token = getAuthToken();
    const authModalOverlay = document.getElementById('auth-modal-overlay');

    if (!token) {
        currentUser = null;
        updateUIForLoggedInUser();
        setTimeout(() => {
            showModal(authModalOverlay);
            switchAuthTab('login-form');
        }, 400);
        return;
    }

    try {
        currentUser = await apiRequest('/auth/me');
        updateUIForLoggedInUser();
    } catch (error) {
        setAuthToken('');
        currentUser = null;
        updateUIForLoggedInUser();
        setTimeout(() => {
            showModal(authModalOverlay);
            switchAuthTab('login-form');
        }, 400);
    }
}

function updateUIForLoggedInUser() {
    const authButtons = document.getElementById('auth-buttons');
    const mobileAuthButtons = document.getElementById('mobile-auth-buttons');
    const userProfileMenu = document.getElementById('user-profile-menu');
    const profileName = document.getElementById('profile-name');
    const memberSince = document.getElementById('member-since');
    const navProfileImg = document.getElementById('nav-profile-img');
    const navUserName = document.getElementById('nav-user-name');
    const dropdownProfileImg = document.getElementById('dropdown-profile-img');
    const dropdownUserName = document.getElementById('dropdown-user-name');
    const dropdownUserEmail = document.getElementById('dropdown-user-email');
    const vaultProfilePic = document.getElementById('vault-profile-pic');

    if (currentUser) {
        if (authButtons) authButtons.style.display = 'none';
        if (mobileAuthButtons) mobileAuthButtons.style.display = 'none';
        if (userProfileMenu) userProfileMenu.style.display = 'block';

        const imgUrl = currentUser.profileImg || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80';

        if (navProfileImg) navProfileImg.src = imgUrl;
        if (navUserName) navUserName.textContent = currentUser.name;
        if (dropdownProfileImg) dropdownProfileImg.src = imgUrl;
        if (dropdownUserName) dropdownUserName.textContent = currentUser.name;
        if (dropdownUserEmail) dropdownUserEmail.textContent = currentUser.email;
        if (vaultProfilePic) vaultProfilePic.src = imgUrl;

        if (profileName) profileName.textContent = currentUser.name;
        if (memberSince) memberSince.textContent = currentUser.joinDate;

        if (currentUser.personalInfo) {
            document.getElementById('fullname').value = currentUser.personalInfo.fullName || currentUser.name || '';
            document.getElementById('email').value = currentUser.personalInfo.email || currentUser.email || '';
            document.getElementById('phone').value = currentUser.personalInfo.phone || '';
            document.getElementById('dob').value = currentUser.personalInfo.dob || '';
            document.getElementById('address').value = currentUser.personalInfo.address || '';
            const avatarInput = document.getElementById('profile-avatar-url');
            if (avatarInput) avatarInput.value = imgUrl;
        }

        if (currentUser.healthInfo) {
            document.getElementById('bloodtype').value = currentUser.healthInfo.bloodType || 'AB+';
            document.getElementById('height').value = currentUser.healthInfo.height || 175;
            document.getElementById('weight').value = currentUser.healthInfo.weight || 72;
            document.getElementById('allergies').value = currentUser.healthInfo.allergies || '';
            document.getElementById('conditions').value = currentUser.healthInfo.conditions || '';
            document.getElementById('medications').value = currentUser.healthInfo.medications || '';
        }

        renderEmergencyContacts();
        renderCertificates();
        renderAppointmentsList();
    } else {
        if (authButtons) authButtons.style.display = 'flex';
        if (mobileAuthButtons) mobileAuthButtons.style.display = 'flex';
        if (userProfileMenu) userProfileMenu.style.display = 'none';
    }
}

function logout() {
    setAuthToken('');
    currentUser = null;
    updateUIForLoggedInUser();

    const authModalOverlay = document.getElementById('auth-modal-overlay');
    showModal(authModalOverlay);
    switchAuthTab('login-form');
    showToast('Logged out successfully.', 'info');
}

function switchAuthTab(formId) {
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.classList.toggle('active', tab.getAttribute('data-form') === formId);
    });
    document.querySelectorAll('.auth-form').forEach(form => {
        form.classList.toggle('active', form.id === formId);
    });
}

async function populateDoctorOptions(specialist) {
    const grid = document.getElementById('doctor-select-grid');
    if (!grid) return;
    grid.innerHTML = '<p style="color:var(--dark-muted); font-size:0.8rem;">Loading doctors...</p>';

    try {
        const doctors = await apiRequest(`/appointments/doctors?specialty=${encodeURIComponent(specialist || '')}`);
        grid.innerHTML = '';
        doctors.forEach((doc, idx) => {
            const div = document.createElement('div');
            div.className = `doctor-option ${idx === 0 ? 'selected' : ''}`;
            div.setAttribute('data-id', doc.id);
            div.innerHTML = `
                <img src="${doc.image}" alt="${doc.name}">
                <h5>${doc.name}</h5>
                <p>${doc.specialty}</p>
                <span style="font-size:0.75rem; color:var(--primary); font-weight:bold;">${doc.rating} ($${doc.fee})</span>
            `;
            div.addEventListener('click', () => {
                document.querySelectorAll('.doctor-option').forEach(d => d.classList.remove('selected'));
                div.classList.add('selected');
            });
            grid.appendChild(div);
        });
    } catch (error) {
        grid.innerHTML = '<p style="color:var(--accent); font-size:0.8rem;">Failed to load doctors list.</p>';
    }
}

function renderMedicineResults(medicines) {
    const container = document.getElementById('medicine-results-container');
    if (!container) return;
    container.style.display = 'grid';
    container.innerHTML = '';

    if (!medicines || medicines.length === 0) {
        container.innerHTML = '<p style="grid-column: 1/-1; text-align:center; padding: 20px; color:var(--dark-muted);">No exact medicines found. Try searching Paracetamol, Amoxicillin, or Ibuprofen.</p>';
        return;
    }

    medicines.forEach(med => {
        const card = document.createElement('div');
        card.className = 'medicine-card';
        card.innerHTML = `
            <div>
                <div class="medicine-header">
                    <h4>${med.name}</h4>
                    <span class="medicine-price">$${parseFloat(med.price).toFixed(2)}</span>
                </div>
                <p class="pharmacy-tag"><i class="fas fa-store"></i> ${med.pharmacy} (${med.distance})</p>
                <p style="font-size: 0.85rem; color: #10b981; margin-top: 5px;"><i class="fas fa-check-circle"></i> ${med.stock}</p>
            </div>
            <button class="btn btn-primary" style="margin-top: 15px;" onclick="openCheckoutModal('${med.name}', ${med.price})">Order Delivery</button>
        `;
        container.appendChild(card);
    });
}

function openCheckoutModal(medName, price) {
    document.getElementById('summary-med-name').value = medName;
    document.getElementById('order-med-name').value = medName;
    document.getElementById('order-med-price').value = price;
    showModal(document.getElementById('checkout-modal-overlay'));
}

async function reloadUserContacts() {
    try {
        currentUser.emergencyContacts = await apiRequest('/contacts');
        renderEmergencyContacts();
    } catch (e) {}
}

function renderEmergencyContacts() {
    const container = document.getElementById('emergency-contacts-list');
    if (!container) return;
    container.innerHTML = '';

    const contacts = currentUser ? (currentUser.emergencyContacts || []) : [];
    if (contacts.length === 0) {
        container.innerHTML = '<p style="color: var(--dark-muted);">No emergency contacts added yet.</p>';
        return;
    }

    contacts.forEach(c => {
        const div = document.createElement('div');
        div.className = 'contact-card';
        div.innerHTML = `
            <div class="contact-actions">
                <button onclick="editContact(${c.id})"><i class="fas fa-edit"></i></button>
                <button onclick="deleteContact(${c.id})"><i class="fas fa-trash"></i></button>
            </div>
            <h4>${c.name}</h4>
            <p>Relationship: ${c.relationship}</p>
            <p>Phone: ${c.phone}</p>
        `;
        container.appendChild(div);
    });
}

function editContact(id) {
    if (!currentUser || !currentUser.emergencyContacts) return;
    const c = currentUser.emergencyContacts.find(item => item.id == id);
    if (!c) return;
    document.getElementById('contact-id').value = c.id;
    document.getElementById('contact-name').value = c.name;
    document.getElementById('contact-relationship').value = c.relationship;
    document.getElementById('contact-phone').value = c.phone;
    document.getElementById('contact-modal-title').textContent = 'Edit Emergency Contact';
    showModal(document.getElementById('contact-modal-overlay'));
}

async function deleteContact(id) {
    if (!currentUser) return;
    if (confirm('Delete this emergency contact?')) {
        try {
            await apiRequest(`/contacts/${id}`, 'DELETE');
            await reloadUserContacts();
            showToast('Contact deleted.', 'info');
        } catch (error) {
            showToast('Failed to delete contact.', 'error');
        }
    }
}

async function reloadUserCertificates() {
    try {
        currentUser.certificates = await apiRequest('/vault/documents');
        renderCertificates();
    } catch (e) {}
}

function renderCertificates() {
    const grid = document.getElementById('certificates-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const certs = currentUser ? (currentUser.certificates || []) : [];

    if (certs.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; color: var(--dark-muted); text-align:center; padding: 20px;">No medical documents stored yet. Select or drag & drop PDF/image files above to upload.</p>';
        return;
    }

    certs.forEach(doc => {
        let iconClass = 'fa-file-medical';
        if (doc.type === 'pdf') iconClass = 'fa-file-pdf';
        if (doc.type === 'image') iconClass = 'fa-file-image';

        const card = document.createElement('div');
        card.className = 'certificate-card';
        card.innerHTML = `
            <div class="certificate-preview">
                <i class="fas ${iconClass}"></i>
            </div>
            <div class="certificate-details">
                <h4>${doc.name}</h4>
                <p><i class="far fa-calendar"></i> Uploaded: ${doc.date}</p>
                <p><i class="fas fa-tag"></i> ${doc.category || 'Medical Document'}</p>
            </div>
            <div class="certificate-actions">
                <button title="View Document" onclick="previewDocument('${doc.id}', '${doc.name.replace(/'/g, "\\'")}', '${doc.date}', '${doc.filePath || ''}', '${doc.mimeType || ''}')"><i class="fas fa-eye"></i> View</button>
                <button title="Download File" onclick="downloadDocument('${doc.id}', '${doc.name.replace(/'/g, "\\'")}')"><i class="fas fa-download"></i> Download</button>
                <button title="Delete" onclick="deleteDocument('${doc.id}')"><i class="fas fa-trash"></i></button>
            </div>
        `;
        grid.appendChild(card);
    });
}

function previewDocument(id, name, date, filePath, mimeType) {
    document.getElementById('doc-modal-title').textContent = name;
    document.getElementById('doc-modal-date').textContent = 'Uploaded: ' + date;
    const previewContent = document.getElementById('doc-preview-content');

    if (mimeType && mimeType.includes('image') && filePath) {
        previewContent.innerHTML = `
            <div style="text-align: center;">
                <img src="http://127.0.0.1:5000/uploads/documents/${filePath}" alt="${name}" style="max-width: 100%; max-height: 420px; border-radius: 8px; border: 1px solid var(--border-color); box-shadow: var(--shadow-sm); object-fit: contain;">
                <p style="margin-top: 10px; font-weight: 600; color: var(--dark);">${name}</p>
            </div>
        `;
    } else if (filePath || (id && id.startsWith('DOC-'))) {
        previewContent.innerHTML = `
            <div style="text-align: center;">
                <iframe src="http://127.0.0.1:5000/api/vault/view/${id}" style="width: 100%; height: 380px; border: 1px solid var(--border-color); border-radius: 8px; background: white;"></iframe>
                <p style="margin-top: 8px; font-weight: 600; color: var(--dark);">${name}</p>
            </div>
        `;
    } else {
        previewContent.innerHTML = `
            <div style="text-align: center; padding: 20px;">
                <i class="fas fa-file-pdf" style="font-size: 4rem; color: var(--primary); margin-bottom: 12px;"></i>
                <h4 style="color: var(--dark); margin-bottom: 6px;">${name}</h4>
                <p style="color: var(--dark-muted); font-size: 0.85rem;">Encrypted Medical Document</p>
            </div>
        `;
    }

    const downloadBtn = document.getElementById('download-doc-btn');
    if (downloadBtn) {
        downloadBtn.onclick = () => downloadDocument(id, name);
    }

    showModal(document.getElementById('document-modal-overlay'));
}

function downloadDocument(id, name) {
    if (id && id.startsWith('DOC-')) {
        showToast(`Starting download for "${name}"...`, 'success');
        const downloadUrl = `http://127.0.0.1:5000/api/vault/download/${id}`;
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    } else {
        showToast(`Downloading "${name}"...`, 'info');
    }
}

async function deleteDocument(id) {
    if (!currentUser) return;
    if (confirm('Delete this medical document?')) {
        try {
            await apiRequest(`/vault/documents/${id}`, 'DELETE');
            await reloadUserCertificates();
            showToast('Document deleted.', 'info');
        } catch (error) {
            showToast('Failed to delete document.', 'error');
        }
    }
}

function renderAppointmentsList() {
    const list = document.getElementById('my-appointments-list');
    if (!list) return;
    list.innerHTML = '';

    const apts = currentUser ? (currentUser.appointments || []) : [];
    if (apts.length === 0) {
        list.innerHTML = '<p style="color: var(--dark-muted);">No appointments scheduled. Click "Book Doctor Consultation" to schedule one.</p>';
        return;
    }

    apts.forEach(apt => {
        const item = document.createElement('div');
        item.className = 'appointment-card-item';
        item.innerHTML = `
            <div>
                <h4><i class="fas fa-user-md" style="color: var(--primary);"></i> ${apt.doctorName || 'Doctor Consultation'}</h4>
                <p style="font-size: 0.85rem; color: var(--dark);"><strong>${apt.type}</strong> - ${apt.specialist}</p>
                <p style="font-size: 0.85rem; color: var(--dark-muted);"><i class="far fa-calendar"></i> ${apt.date} at ${apt.time}</p>
                <p style="font-size: 0.8rem; color: #64748b;">Reason: ${apt.reason}</p>
            </div>
            <div style="display: flex; gap: 8px; align-items: center;">
                <span class="order-badge status-scheduled">${apt.status}</span>
                <button class="btn btn-primary" style="padding: 6px 14px; font-size: 0.8rem;" onclick="launchConsultation('${apt.doctorName}', '${apt.doctorImg}')"><i class="fas fa-video"></i> Start Room</button>
            </div>
        `;
        list.appendChild(item);
    });
}

function launchConsultation(docName, docImg) {
    document.getElementById('call-doctor-name').textContent = docName || 'Dr. Sarah Jenkins';
    if (docImg) document.getElementById('call-doctor-img').src = docImg;
    showModal(document.getElementById('call-modal-overlay'));
}

function animateDeliveryTracker() {
    const progressFill = document.getElementById('tracker-progress-fill');
    if (!progressFill) return;

    const steps = [
        { fill: '25%', activeId: 'step-1' },
        { fill: '50%', activeId: 'step-2' },
        { fill: '75%', activeId: 'step-3' },
        { fill: '100%', activeId: 'step-4' }
    ];

    steps.forEach((s, idx) => {
        setTimeout(() => {
            progressFill.style.width = s.fill;
            const stepEl = document.getElementById(s.activeId);
            if (stepEl) stepEl.classList.add('active');
        }, (idx + 1) * 600);
    });
}

function showModal(modalEl) {
    if (!modalEl) return;
    modalEl.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function hideModal(modalEl) {
    if (!modalEl) return;
    modalEl.style.display = 'none';
    document.body.style.overflow = 'auto';
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = 'toast show';
    switch (type) {
        case 'success': toast.style.borderColor = 'var(--primary)'; break;
        case 'error': toast.style.borderColor = 'var(--accent)'; break;
        case 'info': toast.style.borderColor = 'var(--info)'; break;
    }
    setTimeout(() => { toast.className = 'toast'; }, 3500);
}

function handleUserChatMessage() {
    const input = document.getElementById('chatbot-input');
    const msg = input.value.trim();
    if (!msg) return;

    appendChatMessage(msg, 'user');
    input.value = '';

    setTimeout(() => {
        const evalResult = aiModel.evaluateSymptoms(msg);
        let botText = '';

        if (evalResult.isEmergency) {
            botText = `🚨 **${evalResult.title}**\n\n${evalResult.summary}\n\n**First Aid:** ${evalResult.treatment}`;
        } else if (evalResult.confidence) {
            botText = `🩺 **${evalResult.title}** (${evalResult.confidence} match)\n\n**Likely Condition:** ${evalResult.matchedCondition}\n\n**Recommended Care:** ${evalResult.treatment}\n\n**Medications:** ${evalResult.medications}\n\n**Specialist:** ${evalResult.specialist}`;
        } else {
            botText = `Hello! I am MediBuddy AI Assistant. How can I help you today? You can ask about doctor appointments, doorstep medicine delivery, or describe symptoms!`;
        }

        appendChatMessage(botText, 'bot');
    }, 400);
}

function appendChatMessage(text, sender) {
    const messages = document.getElementById('chatbot-messages');
    if (!messages) return;
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${sender}-message`;
    msgDiv.style.whiteSpace = 'pre-line';

    const textDiv = document.createElement('div');
    textDiv.innerHTML = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    msgDiv.appendChild(textDiv);

    const timeDiv = document.createElement('div');
    timeDiv.className = 'message-time';
    const now = new Date();
    timeDiv.textContent = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
    msgDiv.appendChild(timeDiv);

    messages.appendChild(msgDiv);
    messages.scrollTop = messages.scrollHeight;
}