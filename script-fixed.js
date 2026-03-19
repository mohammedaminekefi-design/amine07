// Fixed script.js with proper error handling and syntax
// Global vars
let currentUser = null;
let searchResults = [];

// Error handler for Google SignIn
function handleGoogleError(error) {
    console.error('Google SignIn button error:', error);
    showMessage('Google login unavailable - invalid Client ID or network issue. Use guest login.', 'error');
}

// Success handler
function handleGoogleSignIn(response) {
    console.log('Google SignIn response:', response);
    try {
        const idToken = response.credential;
        if (!idToken) {
            throw new Error('No credential received - check Client ID');
        }
        
        // Decode JWT (client-side for demo)
        const payload = JSON.parse(atob(idToken.split('.')[1]));
        currentUser = {
            name: payload.name,
            email: payload.email,
            picture: payload.picture,
            id: payload.sub
        };
        
        localStorage.setItem('flyScannerUser', JSON.stringify(currentUser));
        showUserUI();
        console.log('Login success:', currentUser.email);
    } catch (error) {
        console.error('Google SignIn error:', error);
        showMessage('Login failed: ' + error.message, 'error');
    }
}

// On load: Check localStorage, show modal if not logged in
document.addEventListener('DOMContentLoaded', function() {
    checkUserSession();
    initSlider();
    document.getElementById('departure').min = new Date().toISOString().split('T')[0];
    
    // Guest continue
    document.getElementById('guestBtn').addEventListener('click', continueAsGuest);
    
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', logout);
    
    // Form search
    document.getElementById('bookingForm').addEventListener('submit', handleSearch);
    
    // Email results
    document.getElementById('emailResultsBtn').addEventListener('click', sendResultsToEmail);
});

function checkUserSession() {
    const userData = localStorage.getItem('flyScannerUser');
    if (userData) {
        currentUser = JSON.parse(userData);
        showUserUI();
    } else {
        showModal();
    }
}

function continueAsGuest() {
    currentUser = { name: 'Guest', email: null };
    showUserUI();
}

function showUserUI() {
    // Save user already done in handleGoogleSignIn/continueAsGuest
    
    if (currentUser.email) {
        // Google login - redirect to dashboard
        window.location.href = 'dashboard.html';
    } else {
        // Guest - show main site
        document.getElementById('loginModal').classList.add('hidden');
        document.querySelectorAll('header, section, footer').forEach(el => el.classList.remove('hidden'));
        document.getElementById('userProfile').classList.remove('hidden');
        document.getElementById('profileName').textContent = currentUser.name;
    }
}

function showModal() {
    document.getElementById('loginModal').classList.remove('hidden');
}

function logout() {
    localStorage.removeItem('flyScannerUser');
    currentUser = null;
    showModal();
}

// Smooth scrolling
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Form focus
document.querySelectorAll('input, select').forEach(input => {
    input.addEventListener('focus', function() {
        this.parentNode.style.transform = 'scale(1.02)';
    });
    input.addEventListener('blur', function() {
        this.parentNode.style.transform = 'scale(1)';
    });
});

async function handleSearch(e) {
    e.preventDefault();
    
    const formData = {
        from: document.getElementById('from').value.trim(),
        to: document.getElementById('to').value.trim(),
        departure: document.getElementById('departure').value,
        passengers: document.getElementById('passengers').value,
        classType: document.getElementById('classType').value
    };
    
    if (!validateForm(formData)) return;
    
    showMessage('Searching real flights via TravelPayouts API...', 'loading');
    
    try {
        const API_TOKEN = '2e6dccdcb4e9369fbb867676b8b9c93f';
        const depDate = formData.departure;
        
        const url = `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=${formData.from.toUpperCase()}&destination=${formData.to.toUpperCase()}&departure_at=${depDate}&currency=EUR&token=${API_TOKEN}`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success && data.data && Object.keys(data.data).length > 0) {
            searchResults = Object.entries(data.data).slice(0, 6).map(([date, flights]) => {
                const flight = flights[0];
                return {
                    flight: flight.flight_number || `Flight ${Math.floor(Math.random()*1000)}`,
                    airline: flight.airline || 'Unknown Airline',
                    price: `${flight.price} EUR`,
                    from: formData.from,
                    to: formData.to,
                    departure: date,
                    image: `https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400`
                };
            });
            
            displayResults(searchResults);
            showMessage(`Found ${searchResults.length} real flights!`, 'success');
        } else {
            searchResults = generateMockResults(formData); 
            displayResults(searchResults);
            showMessage('No flights found, showing examples.', 'info');
        }
    } catch (error) {
        console.error('TravelPayouts API Error:', error);
        searchResults = generateMockResults(formData);
        displayResults(searchResults);
        showMessage('API unavailable, using examples.', 'info');
    }
}

function validateForm(data) {
    if (!data.from || !data.to || !data.departure || !data.passengers || !data.classType) {
        showMessage('Please fill all fields.', 'error');
        return false;
    }
    if (new Date(data.departure) < new Date()) {
        showMessage('Departure must be future.', 'error');
        return false;
    }
    return true;
}

function generateMockResults(formData) {
    return [
        {
            flight: 'TU123',
            airline: 'Tunisair',
            price: '€89',
            from: formData.from,
            to: formData.to,
            departure: formData.departure,
            image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400'
        },
        {
            flight: 'AF456',
            airline: 'Air France',
            price: '€156',
            from: formData.from,
            to: formData.to,
            departure: formData.departure,
            image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=400'
        }
    ];
}

function displayResults(results) {
    const container = document.getElementById('resultsList');
    container.innerHTML = '';
    
    results.forEach(result => {
        const card = document.createElement('div');
        card.className = 'plane-card';
        card.innerHTML = `
            <img src="${result.image}" alt="${result.airline}">
            <h4>${result.airline || 'Flight'} ✈️</h4>
            <p><strong>Flight:</strong> ${result.flight}</p>
            <p><strong>Route:</strong> ${result.from} → ${result.to}</p>
            <p><strong>Price:</strong> ${result.price}</p>
            <p><strong>Date:</strong> ${new Date(result.departure).toLocaleDateString()}</p>
        `;
        container.appendChild(card);
    });
    
    document.getElementById('searchResults').classList.remove('hidden');
}

function sendResultsToEmail() {
    if (!currentUser || !currentUser.email) {
        showMessage('Login with Gmail to send emails.', 'error');
        return;
    }
    
    if (searchResults.length === 0) {
        showMessage('No search results to send.', 'error');
        return;
    }
    
    // REPLACE WITH YOUR EmailJS CREDENTIALS (free at emailjs.com)
    emailjs.init('YOUR_EMAILJS_PUBLIC_KEY'); // User ID
    
    const templateParams = {
        to_email: currentUser.email,
        user_name: currentUser.name,
        from_city: searchResults[0].from,
        to_city: searchResults[0].to,
        date: searchResults[0].departure,
        results: searchResults.map(r => `${r.flight} - ${r.plane} (${r.registration})`).join('\\n'),
        contact_email: 'mohammedaminekefi@gmail.com' // Your contact
    };
    
    emailjs.send('YOUR_SERVICE_ID', 'YOUR_TEMPLATE_ID', templateParams)
        .then((response) => {
            showMessage(`Results emailed to ${currentUser.email}! Check inbox.`, 'success');
        }, (error) => {
            showMessage('Email failed. Try again or contact support.', 'error');
            console.error('EmailJS Error:', error);
        });
}

function showMessage(text, type = 'info') {
    const message = document.getElementById('formMessage');
    message.textContent = text;
    message.className = type;
    message.style.background = type === 'error' ? '#ff4757' : 
                               type === 'success' ? '#2ed573' : 
                               type === 'loading' ? '#ffd43b' : '#3498db';
    message.style.color = 'white';
}

function initSlider() {
    // Fleet slider placeholder
}

