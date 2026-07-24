// ============================================
// CUSTOMER APP - FIREBASE AUTH ONLY
// NO FIRESTORE REQUIRED FOR REGISTRATION
// ============================================

console.log('🚗 Customer App Loading... (Auth Only)');

let currentUser = null;
let currentUserName = '';
let selectedCar = null;
let availableCars = [];

// DOM Elements
const custEmail = document.getElementById('custEmail');
const custPhone = document.getElementById('custPhone');
const custPassword = document.getElementById('custPassword');
const custSignIn = document.getElementById('custSignIn');
const signOut = document.getElementById('signOut');
const custStatus = document.getElementById('custStatus');
const pickup = document.getElementById('pickup');
const dropoff = document.getElementById('dropoff');
const requestRide = document.getElementById('requestRide');
const rideStatus = document.getElementById('rideStatus');
const rideHistory = document.getElementById('rideHistory');
const availableCarsDiv = document.getElementById('availableCars');
const customerName = document.getElementById('customerName');
const carCount = document.getElementById('carCount');

const CAR_TYPES = [
  { id: 'sedan', name: 'Sedan', icon: 'fa-car', price: 500, seats: 4, category: 'Standard' },
  { id: 'suv', name: 'SUV', icon: 'fa-car', price: 800, seats: 6, category: 'Premium' },
  { id: 'minivan', name: 'Minivan', icon: 'fa-car-side', price: 1000, seats: 7, category: 'Family' },
  { id: 'luxury', name: 'Luxury', icon: 'fa-car', price: 1500, seats: 4, category: 'Luxury' },
  { id: 'electric', name: 'Electric', icon: 'fa-bolt', price: 600, seats: 4, category: 'Eco' }
];

function showStatus(element, message, type = '') {
  element.textContent = message;
  element.className = 'status-message ' + type;
}

function updateUserStatus(user) {
  const dot = document.querySelector('.status-dot');
  const statusText = document.querySelector('.user-status span:last-child');
  if (user) {
    dot.className = 'status-dot online';
    statusText.textContent = `👤 ${user.displayName || user.email || 'User'}`;
  } else {
    dot.className = 'status-dot offline';
    statusText.textContent = 'Not signed in';
  }
}

function showDashboard() {
  document.getElementById('signInSection').style.display = 'none';
  document.getElementById('dashboard').style.display = 'block';
  if (currentUser) {
    customerName.textContent = currentUser.email.split('@')[0];
  }
}

function showSignIn() {
  document.getElementById('signInSection').style.display = 'grid';
  document.getElementById('dashboard').style.display = 'none';
}

// ============================================
// AUTH STATE LISTENER
// ============================================
auth.onAuthStateChanged(function(user) {
  if (user) {
    console.log('✅ User signed in:', user.email);
    currentUser = user;
    updateUserStatus(user);
    showDashboard();
    loadCustomerRides();
  } else {
    console.log('👤 No user signed in');
    currentUser = null;
    updateUserStatus(null);
    showSignIn();
    showStatus(custStatus, 'Enter your details to sign in', '');
  }
});

// ============================================
// 🔥 SIGN IN / SIGN UP - AUTH ONLY
// ============================================
custSignIn.addEventListener('click', async function() {
  const email = custEmail.value.trim();
  const phone = custPhone.value.trim();
  const password = custPassword.value.trim();
  
  console.log('🔐 Button clicked!');
  console.log('📧 Email:', email);
  
  // Validate
  if (!email || !phone || !password) {
    showStatus(custStatus, '❌ Please fill in all fields', 'error');
    return;
  }
  
  if (password.length < 6) {
    showStatus(custStatus, '❌ Password must be at least 6 characters', 'error');
    return;
  }
  
  // Show loading
  custSignIn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
  custSignIn.disabled = true;
  
  try {
    let userCredential = null;
    
    // 🔥 TRY TO CREATE ACCOUNT FIRST
    try {
      console.log('🔐 Creating account...');
      userCredential = await auth.createUserWithEmailAndPassword(email, password);
      console.log('✅ ACCOUNT CREATED!');
      showStatus(custStatus, '✅ Account created! Welcome!', 'success');
      
    } catch (createError) {
      console.log('⚠️ Create error:', createError.code);
      
      // 🔥 IF ALREADY EXISTS, TRY TO SIGN IN
      if (createError.code === 'auth/email-already-in-use') {
        console.log('🔐 Account exists, signing in...');
        try {
          userCredential = await auth.signInWithEmailAndPassword(email, password);
          console.log('✅ SIGNED IN!');
          showStatus(custStatus, '✅ Signed in successfully!', 'success');
        } catch (signInError) {
          if (signInError.code === 'auth/wrong-password') {
            showStatus(custStatus, '❌ Incorrect password. Please try again.', 'error');
          } else {
            throw signInError;
          }
        }
      } else {
        throw createError;
      }
    }
    
    // 🔥 IF WE HAVE A USER, SHOW DASHBOARD
    if (userCredential) {
      currentUser = userCredential.user;
      updateUserStatus(currentUser);
      showDashboard();
      loadCustomerRides();
      showStatus(custStatus, `✅ Welcome, ${currentUser.email.split('@')[0]}!`, 'success');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.code, error.message);
    
    let errorMessage = error.message;
    if (error.code === 'auth/invalid-email') {
      errorMessage = 'Invalid email address.';
    } else if (error.code === 'auth/weak-password') {
      errorMessage = 'Password too weak (min 6 characters).';
    } else if (error.code === 'auth/too-many-requests') {
      errorMessage = 'Too many attempts. Please wait.';
    } else if (error.code === 'auth/network-request-failed') {
      errorMessage = 'Network error. Check internet.';
    }
    
    showStatus(custStatus, `❌ ${errorMessage}`, 'error');
    
  } finally {
    custSignIn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In / Sign Up';
    custSignIn.disabled = false;
  }
});

// ============================================
// SIGN OUT
// ============================================
signOut.addEventListener('click', function() {
  auth.signOut();
  showSignIn();
  showStatus(custStatus, 'Signed out', '');
});

// ============================================
// CUSTOMER FUNCTIONS
// ============================================
async function loadCustomerRides() {
  // For now, show sample data since we're not using Firestore
  rideHistory.innerHTML = `
    <div class="ride-item">
      <div class="ride-info">
        <span class="route">📍 Nairobi CBD → JKIA Airport</span>
        <span class="car-detail">🚗 SUV · KES 800</span>
        <span class="text-muted">Today, 10:30 AM</span>
      </div>
      <span class="badge completed">Completed</span>
    </div>
    <div class="ride-item">
      <div class="ride-info">
        <span class="route">📍 Westlands → Thika Road</span>
        <span class="car-detail">🚗 Sedan · KES 500</span>
        <span class="text-muted">Yesterday, 3:15 PM</span>
      </div>
      <span class="badge completed">Completed</span>
    </div>
  `;
}

function displayAvailableCars() {
  if (availableCars.length === 0) {
    availableCarsDiv.innerHTML = '<p class="text-muted">No cars available for this route</p>';
    carCount.textContent = '0';
    return;
  }
  
  carCount.textContent = availableCars.length;
  availableCarsDiv.innerHTML = `<div class="car-grid">${availableCars.map(car => `
    <div class="car-card ${selectedCar && selectedCar.id === car.id ? 'selected' : ''}" onclick="selectCar('${car.id}')">
      <div class="car-icon"><i class="fas ${car.icon}"></i></div>
      <div class="car-name">${car.name}</div>
      <div class="car-details">${car.category} · ${car.seats} seats</div>
      <div class="car-price">KES ${car.price}</div>
      <button class="select-btn ${selectedCar && selectedCar.id === car.id ? 'selected' : ''}" 
              onclick="event.stopPropagation(); selectCar('${car.id}')">
        ${selectedCar && selectedCar.id === car.id ? '✅ Selected' : 'Select Car'}
      </button>
    </div>
  `).join('')}</div>`;
  
  if (selectedCar) {
    const bookBtn = document.createElement('button');
    bookBtn.className = 'btn btn-success btn-block';
    bookBtn.style.marginTop = '16px';
    bookBtn.innerHTML = '<i class="fas fa-check"></i> Book This Car';
    bookBtn.onclick = bookCar;
    availableCarsDiv.appendChild(bookBtn);
  }
}

window.selectCar = function(carId) {
  const car = availableCars.find(c => c.id === carId);
  if (car) {
    selectedCar = car;
    displayAvailableCars();
    rideStatus.textContent = `✅ Selected: ${car.name} - KES ${car.price}`;
    rideStatus.className = 'status-message success';
  }
};

window.bookCar = function() {
  if (!selectedCar) {
    showStatus(rideStatus, '❌ Please select a car first', 'error');
    return;
  }
  
  showStatus(rideStatus, `✅ ${selectedCar.name} booked! KES ${selectedCar.price}`, 'success');
  loadCustomerRides();
  selectedCar = null;
  availableCars = [];
  displayAvailableCars();
};

requestRide.addEventListener('click', function() {
  if (!currentUser) {
    showStatus(rideStatus, '❌ Please sign in first', 'error');
    return;
  }
  
  const pickupVal = pickup.value.trim();
  const dropoffVal = dropoff.value.trim();
  
  if (!pickupVal || !dropoffVal) {
    showStatus(rideStatus, '❌ Please enter pickup and dropoff', 'error');
    return;
  }
  
  const fare = Math.floor(Math.random() * 20) + 10;
  availableCars = CAR_TYPES.map(car => ({ ...car, price: car.price + fare * 10 }));
  displayAvailableCars();
  selectedCar = null;
  showStatus(rideStatus, `🚗 Found ${availableCars.length} cars! Please select one.`, '');
});

console.log('🚗 Customer App loaded!');
console.log('✅ Using Firebase Auth ONLY (No Firestore)');