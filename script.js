// Store user data (in a real app, this would be server-side)
        const users = JSON.parse(localStorage.getItem('medibuddy_users')) || [];
        let currentUser = JSON.parse(localStorage.getItem('medibuddy_currentUser')) || null;
        
        // DOM Elements
        const loginBtn = document.getElementById('login-btn');
        const signupBtn = document.getElementById('signup-btn');
        const authModalOverlay = document.getElementById('auth-modal-overlay');
        const closeAuthModal = document.getElementById('close-auth-modal');
        const authTabs = document.querySelectorAll('.auth-tab');
        const authForms = document.querySelectorAll('.auth-form');
        const loginForm = document.getElementById('login-form');
        const signupForm = document.getElementById('signup-form');
        const profileName = document.getElementById('profile-name');
        const memberSince = document.getElementById('member-since');
        const hamburger = document.getElementById('hamburger');
        const navLinks = document.getElementById('nav-links');
        const authButtons = document.getElementById('auth-buttons');
        
        // Check if user is logged in
        if (currentUser) {
            updateUIForLoggedInUser();
        }
        
        // Event Listeners
        loginBtn.addEventListener('click', () => {
            if (currentUser) {
                logout();
            } else {
                showAuthModal();
                switchAuthTab('login-form');
            }
        });
        
        signupBtn.addEventListener('click', () => {
            showAuthModal();
            switchAuthTab('signup-form');
        });
        
        closeAuthModal.addEventListener('click', hideAuthModal);
        authModalOverlay.addEventListener('click', (e) => {
            if (e.target === authModalOverlay) hideAuthModal();
        });
        
        authTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const formId = tab.getAttribute('data-form');
                switchAuthTab(formId);
            });
        });
        
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            
            // Check if user exists
            const user = users.find(u => u.email === email && u.password === password);
            
            if (user) {
                // Login successful
                currentUser = user;
                localStorage.setItem('medibuddy_currentUser', JSON.stringify(currentUser));
                updateUIForLoggedInUser();
                hideAuthModal();
                alert('Login successful! Welcome back, ' + user.name);
            } else {
                alert('Invalid email or password. Please try again.');
            }
        });
        
        signupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('signup-name').value;
            const email = document.getElementById('signup-email').value;
            const password = document.getElementById('signup-password').value;
            const confirmPassword = document.getElementById('signup-confirm').value;
            
            // Validate passwords match
            if (password !== confirmPassword) {
                alert('Passwords do not match. Please try again.');
                return;
            }
            
            // Check if user already exists
            if (users.some(user => user.email === email)) {
                alert('This email is already registered. Please login instead.');
                switchAuthTab('login-form');
                return;
            }
            
            // Create new user
            const newUser = {
                name,
                email,
                password,
                joinDate: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
            };
            
            users.push(newUser);
            localStorage.setItem('medibuddy_users', JSON.stringify(users));
            
            // Auto login after signup
            currentUser = newUser;
            localStorage.setItem('medibuddy_currentUser', JSON.stringify(newUser));
            updateUIForLoggedInUser();
            hideAuthModal();
            
            alert('Account created successfully! Welcome to MediBuddy, ' + name);
            
            // Switch to login form for future use
            switchAuthTab('login-form');
        });
        
        // Mobile menu functionality
        hamburger.addEventListener('click', toggleMobileMenu);
        
        function toggleMobileMenu() {
            navLinks.classList.toggle('active');
            authButtons.classList.toggle('active');
            hamburger.classList.toggle('active');
        }
        
        function closeMobileMenu() {
            navLinks.classList.remove('active');
            authButtons.classList.remove('active');
            hamburger.classList.remove('active');
        }
        
        // Functions
        function showAuthModal() {
            authModalOverlay.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }
        
        function hideAuthModal() {
            authModalOverlay.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
        
        function switchAuthTab(formId) {
            authTabs.forEach(tab => {
                if (tab.getAttribute('data-form') === formId) {
                    tab.classList.add('active');
                } else {
                    tab.classList.remove('active');
                }
            });
            
            authForms.forEach(form => {
                if (form.id === formId) {
                    form.classList.add('active');
                } else {
                    form.classList.remove('active');
                }
            });
        }
        
        function updateUIForLoggedInUser() {
            // Update auth buttons
            loginBtn.textContent = 'Logout';
            signupBtn.style.display = 'none';
            
            // Update profile info
            profileName.textContent = currentUser.name;
            memberSince.textContent = currentUser.joinDate;
        }
        
        function logout() {
            currentUser = null;
            localStorage.removeItem('medibuddy_currentUser');
            
            // Reset UI
            loginBtn.textContent = 'Login';
            signupBtn.style.display = 'block';
            
            alert('You have been logged out successfully.');
        }
        
        // Chatbot functionality
        document.getElementById('chatbot-icon').addEventListener('click', function() {
            document.getElementById('chatbot-window').style.display = 'flex';
        });
        
        document.getElementById('close-chatbot').addEventListener('click', function() {
            document.getElementById('chatbot-window').style.display = 'none';
        });
        
        // Tab functionality for personal information
        const infoTabs = document.querySelectorAll('.info-tab');
        const tabContents = document.querySelectorAll('.tab-content');
        
        infoTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const tabId = tab.getAttribute('data-tab');
                
                // Remove active class from all tabs and contents
                infoTabs.forEach(t => t.classList.remove('active'));
                tabContents.forEach(c => c.classList.remove('active'));
                
                // Add active class to clicked tab and corresponding content
                tab.classList.add('active');
                document.getElementById(tabId).classList.add('active');
            });
        });
        
        // Smooth scrolling for navigation links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                
                const targetId = this.getAttribute('href');
                if (targetId === '#') return;
                
                const targetElement = document.querySelector(targetId);
                if (targetElement) {
                    window.scrollTo({
                        top: targetElement.offsetTop - 80,
                        behavior: 'smooth'
                    });
                    
                    // Close mobile menu after clicking a link
                    closeMobileMenu();
                }
            });
        });
        
        // Drag and drop for certificate upload
        const dropZone = document.getElementById('dropZone');
        const fileInput = document.getElementById('certificateUpload');
        
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, preventDefaults, false);
        });
        
        function preventDefaults(e) {
            e.preventDefault();
            e.stopPropagation();
        }
        
        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, highlight, false);
        });
        
        ['dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, unhighlight, false);
        });
        
        function highlight() {
            dropZone.style.borderColor = '#2a7de1';
            dropZone.style.backgroundColor = '#e6f7ff';
        }
        
        function unhighlight() {
            dropZone.style.borderColor = '#ccc';
            dropZone.style.backgroundColor = '#f9f9f9';
        }
        
        dropZone.addEventListener('drop', handleDrop, false);
        
        function handleDrop(e) {
            const dt = e.dataTransfer;
            const files = dt.files;
            handleFiles(files);
        }
        
        function handleFiles(files) {
            if (files.length > 0) {
                alert(`Successfully selected ${files.length} file(s) for upload!`);
                // In a real application, you would process the upload here
            }
        }
        
        fileInput.addEventListener('change', function() {
            handleFiles(this.files);
        });
        
        // Simple animation on scroll
        const observerOptions = {
            root: null,
            rootMargin: '0px',
            threshold: 0.1
        };
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.animation = 'fadeIn 1s ease forwards';
                    observer.unobserve(entry.target);
                }
            });
        }, observerOptions);
        
        document.querySelectorAll('.feature-card, .appointment-option, .personal-info-container').forEach(el => {
            el.style.opacity = '0';
            observer.observe(el);
        });