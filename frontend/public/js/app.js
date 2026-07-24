// ============================================
// RIDE REQUEST APP - COMPLETE
// ============================================

// State
let currentUser = null;
let currentUserData = null;
let selectedCar = null;
let availableCars = [];

// ============================================
// DOM Elements
// ============================================
// Customer
const custEmail = document.getElementById('custEmail');
const custPhone = document.getElementById('custPhone');
const custPassword = document.getElementById('custPassword');
const custSignIn = document.getElementById('custSignIn');
const custSignOut = document.getElementById('custSignOut2');
const custStatus = document.getElementById('custStatus');
const pickup = document.getElementById('pickup');
const dropoff = document.getElementById('dropoff');
const requestRide = document.getElementById('requestRide');
const rideStatus = document.getElementById('rideStatus');
const rideHistory = document.getElementById('rideHistory');
const availableCarsDiv = document.getElementById('availableCars');
const customerName = document.getElementById('customerName');
const carCount = document.getElementById('carCount');

// Driver
const driverName = document.getElementById('driverName');
const driverEmail = document.getElementById('driverEmail');
const driverPhone = document.getElementById('driverPhone');
const driverPassword = document.getElementById('driverPassword');
const licensePhoto = document.getElementById('licensePhoto');
const carCategory = document.getElementById('carCategory');
const carModel = document.getElementById('carModel');
const carColor = document.getElementById('carColor');
const plateNumber = document.getElementById('plateNumber');
const driverSignIn = document.getElementById('driverSignIn');
const driverSignOut = document.getElementById('driverSignOut');
const driverStatus = document.getElementById('driverStatus');
const driverInfo = document.getElementById('driverInfo');
const availableRides = document.getElementById('availableRides');
const myAssignedRides = document.getElementById('myAssignedRides');
const driverRideHistory = document.getElementById('driverRideHistory');
const pendingRideCount = document.getElementById('pendingRideCount');

// Admin
const newDriverName = document.getElementById('newDriverName');
const newDriverEmail = document.getElementById('newDriverEmail');
const newDriverCar = document.getElementById('newDriverCar');
const newDriverPhone = document.getElementById('newDriverPhone');
const newDriverPassword = document.getElementById('newDriverPassword');
const addDriverBtn = document.getElementById('addDriver');
const adminDriverList = document.getElementById('adminDriverList');
const adminActivity = document.getElementById('adminActivity');
const totalDrivers = document.getElementById('totalDrivers');
const totalRides = document.getElementById('totalRides');
const pendingRides = document.getElementById('pendingRides');
const completedRides = document.getElementById('completedRides');

// ============================================
// CAR DATA (Kenya specific)
// ============================================
const CAR_TYPES = [
  { id: 'sedan', name: 'Sedan', icon: 'fa-car', price: 500, seats: 4, category: 'Standard' },
  { id: 'suv', name: 'SUV', icon: 'fa-car', price: 800, seats: 6, category: 'Premium' },
  { id: 'minivan', name: 'Minivan', icon: 'fa-car-side', price: 1000, seats: 7, category: 'Family' },
  { id: 'luxury', name: 'Luxury', icon: 'fa-car', price: 1500, seats: 4, category: 'Luxury' },
  { id: 'electric', name: 'Electric', icon: 'fa-bolt', price: 600, seats: 4, category: 'Eco' }
];

// ============================================
// UTILITY FUNCTIONS
// ============================================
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

function addActivity(message) {
  const item = document.createElement('div');
  item.className = 'activity-item';
  const time = new Date().toLocaleTimeString();
  item.innerHTML = `<span class="time">${time}</span> ${message}`;
  if (adminActivity) {
    adminActivity.prepend(item);
    while (adminActivity.children.length > 10) {
      adminActivity.removeChild(adminActivity.lastChild);
    }
  }
}

function showCustomerDashboard() {
  document.getElementById('customerSignInSection').style.display = 'none';
  document.getElementById('customerDashboard').style.display = 'block';
  if (currentUserData) {
    customerName.textContent = currentUserData.name || currentUserData.email;
  }
}

function showCustomerSignIn() {
  document.getElementById('customerSignInSection').style.display = 'grid';
  document.getElementById('customerDashboard').style.display = 'none';
}

// ============================================
// AUTHENTICATION
// ============================================
auth.onAuthStateChanged(async (user) => {
  if (user) {
    currentUser = user;
    updateUserStatus(user);
    
    try {
      const doc = await db.collection('users').doc(user.uid).get();
      if (doc.exists) {
        currentUserData = { id: user.uid, ...doc.data() };
        console.log('✅ User data loaded:', currentUserData);
        if (currentUserData.role === 'customer') {
          showCustomerDashboard();
          loadCustomerRides();
        } else if (currentUserData.role === 'driver') {
          loadDriverDashboard();
        } else if (currentUserData.role === 'admin') {
          loadAdminData();
        }
      } else {
        await db.collection('users').doc(user.uid).set({
          email: user.email,
          name: user.email.split('@')[0],
          role: 'customer',
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        currentUserData = { id: user.uid, email: user.email, name: user.email.split('@')[0], role: 'customer' };
        showCustomerDashboard();
      }
    } catch (error) {
      console.error('❌ Error loading user data:', error);
    }
  } else {
    currentUser = null;
    currentUserData = null;
    updateUserStatus(null);
    showCustomerSignIn();
  }
});

// Customer Sign In
custSignIn.addEventListener('click', async () => {
  const email = custEmail.value.trim();
  const phone = custPhone.value.trim();
  const password = custPassword.value.trim();
  
  if (!email || !phone || !password) {
    showStatus(custStatus, '❌ Please fill in all fields', 'error');
    return;
  }
  
  if (password.length < 6) {
    showStatus(custStatus, '❌ Password must be at least 6 characters', 'error');
    return;
  }
  
  try {
    let userCredential;
    try {
      userCredential = await auth.signInWithEmailAndPassword(email, password);
    } catch (signInError) {
      if (signInError.code === 'auth/user-not-found') {
        userCredential = await auth.createUserWithEmailAndPassword(email, password);
        await db.collection('users').doc(userCredential.user.uid).set({
          email: email,
          phone: phone,
          name: email.split('@')[0],
          role: 'customer',
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        showStatus(custStatus, `✅ Account created!`, 'success');
      } else {
        throw signInError;
      }
    }
    
    const doc = await db.collection('users').doc(userCredential.user.uid).get();
    if (doc.exists) {
      currentUserData = { id: userCredential.user.uid, ...doc.data() };
    }
    
    showStatus(custStatus, `✅ Signed in as ${email}`, 'success');
    showCustomerDashboard();
    loadCustomerRides();
    
  } catch (error) {
    showStatus(custStatus, `❌ ${error.message}`, 'error');
  }
});

// Sign Out
custSignOut.addEventListener('click', () => {
  auth.signOut();
  showCustomerSignIn();
});

// ============================================
// CUSTOMER FUNCTIONS
// ============================================
async function loadCustomerRides() {
  if (!currentUser) return;
  
  try {
    const snapshot = await db.collection('rides')
      .where('customerId', '==', currentUser.uid)
      .orderBy('createdAt', 'desc')
      .limit(10)
      .get();
    
    if (snapshot.empty) {
      rideHistory.innerHTML = '<p class="text-muted">No ride history yet</p>';
      return;
    }
    
    rideHistory.innerHTML = snapshot.docs.map(doc => {
      const ride = doc.data();
      const date = ride.createdAt?.toDate ? new Date(ride.createdAt.toDate()).toLocaleString() : 'Just now';
      const car = ride.selectedCar || 'Standard';
      return `
        <div class="ride-item">
          <div class="ride-info">
            <span class="route">📍 ${ride.pickup?.address || 'Unknown'} → ${ride.dropoff?.address || 'Unknown'}</span>
            <span class="car-detail">🚗 ${car} · $${ride.fare || 0}</span>
            <span class="text-muted">${date}</span>
          </div>
          <span class="badge ${ride.status}">${ride.status || 'pending'}</span>
        </div>
      `;
    }).join('');
  } catch (error) {
    console.error('❌ Error loading rides:', error);
  }
}

// Display available cars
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
  
  // Add Book button if car is selected
  if (selectedCar) {
    const bookBtn = document.createElement('button');
    bookBtn.className = 'btn btn-success btn-block';
    bookBtn.style.marginTop = '16px';
    bookBtn.innerHTML = '<i class="fas fa-check"></i> Book This Car';
    bookBtn.onclick = bookCar;
    availableCarsDiv.appendChild(bookBtn);
  }
}

// Select a car
window.selectCar = function(carId) {
  const car = availableCars.find(c => c.id === carId);
  if (car) {
    selectedCar = car;
    displayAvailableCars();
    rideStatus.textContent = `✅ Selected: ${car.name} - KES ${car.price}`;
    rideStatus.className = 'status-message success';
  }
};

// Book selected car
window.bookCar = async function() {
  if (!selectedCar) {
    showStatus(rideStatus, '❌ Please select a car first', 'error');
    return;
  }
  
  const pickupVal = pickup.value.trim();
  const dropoffVal = dropoff.value.trim();
  
  try {
    const rideData = {
      customerId: currentUser.uid,
      customerName: currentUserData?.name || currentUser.email,
      customerPhone: currentUserData?.phone || '',
      pickup: { address: pickupVal },
      dropoff: { address: dropoffVal },
      selectedCar: selectedCar.name,
      carCategory: selectedCar.category,
      fare: selectedCar.price,
      status: 'pending',
      distance: Math.floor(Math.random() * 10) + 5,
      duration: Math.floor(Math.random() * 30) + 10,
      paymentMethod: 'cash',
      paymentStatus: 'pending',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    await db.collection('rides').add(rideData);
    
    showStatus(rideStatus, `✅ ${selectedCar.name} booked! KES ${selectedCar.price}`, 'success');
    addActivity(`🚗 ${currentUserData?.name} booked ${selectedCar.name} from ${pickupVal} to ${dropoffVal}`);
    loadCustomerRides();
    selectedCar = null;
    availableCars = [];
    displayAvailableCars();
    
  } catch (error) {
    showStatus(rideStatus, `❌ ${error.message}`, 'error');
  }
};

// Request Ride
requestRide.addEventListener('click', async () => {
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
  
  // Find available cars based on distance/route
  const fare = Math.floor(Math.random() * 20) + 10;
  availableCars = CAR_TYPES.map(car => ({
    ...car,
    price: car.price + fare * 10
  }));
  
  displayAvailableCars();
  selectedCar = null;
  showStatus(rideStatus, `🚗 Found ${availableCars.length} cars! Please select one.`, '');
});

// ============================================
// DRIVER FUNCTIONS
// ============================================
driverSignIn.addEventListener('click', async () => {
  const name = driverName.value.trim();
  const email = driverEmail.value.trim();
  const phone = driverPhone.value.trim();
  const password = driverPassword.value.trim();
  const license = licensePhoto.value.trim();
  const category = carCategory.value;
  const model = carModel.value.trim();
  const color = carColor.value.trim();
  const plate = plateNumber.value.trim();
  
  if (!name || !email || !phone || !password || !license || !model || !color || !plate) {
    showStatus(driverStatus, '❌ Please fill in all fields', 'error');
    return;
  }
  
  try {
    let userCredential;
    try {
      userCredential = await auth.signInWithEmailAndPassword(email, password);
    } catch (error) {
      if (error.code === 'auth/user-not-found') {
        userCredential = await auth.createUserWithEmailAndPassword(email, password);
      } else {
        throw error;
      }
    }
    
    await db.collection('users').doc(userCredential.user.uid).set({
      email,
      phone,
      name,
      role: 'driver',
      driverDetails: {
        licensePhoto: license,
        carCategory: category,
        carModel: model,
        carColor: color,
        plateNumber: plate,
        isVerified: true,
        rating: 0,
        totalRides: 0,
        isOnline: true
      },
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    
    currentUserData = { id: userCredential.user.uid, email, phone, name, role: 'driver' };
    showStatus(driverStatus, `✅ Registered as driver: ${name}`, 'success');
    loadDriverDashboard();
    
  } catch (error) {
    showStatus(driverStatus, `❌ ${error.message}`, 'error');
  }
});

driverSignOut.addEventListener('click', () => {
  auth.signOut();
  showStatus(driverStatus, 'Signed out', '');
});

async function loadDriverDashboard() {
  if (!currentUser) return;
  
  try {
    const doc = await db.collection('users').doc(currentUser.uid).get();
    if (doc.exists) {
      const data = doc.data();
      const details = data.driverDetails || {};
      driverInfo.innerHTML = `
        <div><strong>${data.name}</strong></div>
        <div>🚗 ${details.carCategory || 'N/A'} - ${details.carModel || 'N/A'}</div>
        <div>📧 ${data.email}</div>
        <div>🟢 ${details.isOnline ? 'Online' : 'Offline'}</div>
        <div><span class="badge">✅ Verified</span></div>
        <button class="btn btn-sm btn-outline" onclick="toggleDriverOnline()" style="margin-top: 8px;">
          ${details.isOnline ? 'Go Offline' : 'Go Online'}
        </button>
      `;
    }
    
    loadAvailableRides();
    loadMyAssignedRides();
    loadDriverRideHistory();
  } catch (error) {
    console.error('❌ Error loading driver dashboard:', error);
  }
}

window.toggleDriverOnline = async function() {
  if (!currentUser) return;
  
  try {
    const doc = await db.collection('users').doc(currentUser.uid).get();
    const currentStatus = doc.data().driverDetails?.isOnline || false;
    
    await db.collection('users').doc(currentUser.uid).update({
      'driverDetails.isOnline': !currentStatus
    });
    
    loadDriverDashboard();
  } catch (error) {
    console.error('❌ Error toggling status:', error);
  }
};

async function loadAvailableRides() {
  if (!currentUser) return;
  
  try {
    const snapshot = await db.collection('rides')
      .where('status', '==', 'pending')
      .orderBy('createdAt', 'desc')
      .get();
    
    const rides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    pendingRideCount.textContent = rides.length;
    
    if (rides.length === 0) {
      availableRides.innerHTML = '<p class="text-muted">No pending rides available</p>';
      return;
    }
    
    availableRides.innerHTML = rides.map(ride => `
      <div class="ride-item">
        <div class="ride-info">
          <span class="customer">${ride.customerName || 'Customer'}</span>
          <span class="route">📍 ${ride.pickup?.address || 'Unknown'} → ${ride.dropoff?.address || 'Unknown'}</span>
          <span class="car-detail">🚗 ${ride.selectedCar || 'Standard'} · KES ${ride.fare || 0}</span>
        </div>
        <div>
          <span class="badge pending">${ride.status}</span>
          <button class="btn btn-success btn-sm" onclick="acceptRide('${ride.id}')">
            <i class="fas fa-check"></i> Accept
          </button>
        </div>
      </div>
    `).join('');
  } catch (error) {
    console.error('❌ Error loading available rides:', error);
  }
}

async function loadMyAssignedRides() {
  if (!currentUser) return;
  
  try {
    const snapshot = await db.collection('rides')
      .where('driverId', '==', currentUser.uid)
      .where('status', 'in', ['assigned', 'in_progress'])
      .orderBy('createdAt', 'desc')
      .get();
    
    if (snapshot.empty) {
      myAssignedRides.innerHTML = '<p class="text-muted">No assigned rides</p>';
      return;
    }
    
    myAssignedRides.innerHTML = snapshot.docs.map(doc => {
      const ride = doc.data();
      return `
        <div class="ride-item">
          <div class="ride-info">
            <span class="customer">${ride.customerName || 'Customer'}</span>
            <span class="route">📍 ${ride.pickup?.address || 'Unknown'} → ${ride.dropoff?.address || 'Unknown'}</span>
            <span class="car-detail">🚗 ${ride.selectedCar || 'Standard'} · KES ${ride.fare || 0}</span>
          </div>
          <div>
            <span class="badge assigned">${ride.status}</span>
            <button class="btn btn-primary btn-sm" onclick="completeRide('${doc.id}')">
              <i class="fas fa-check"></i> Complete
            </button>
          </div>
        </div>
      `;
    }).join('');
  } catch (error) {
    console.error('❌ Error loading assigned rides:', error);
  }
}

async function loadDriverRideHistory() {
  if (!currentUser) return;
  
  try {
    const snapshot = await db.collection('rides')
      .where('driverId', '==', currentUser.uid)
      .where('status', 'in', ['completed', 'cancelled'])
      .orderBy('createdAt', 'desc')
      .limit(5)
      .get();
    
    if (snapshot.empty) {
      driverRideHistory.innerHTML = '<p class="text-muted">No completed rides yet</p>';
      return;
    }
    
    driverRideHistory.innerHTML = snapshot.docs.map(doc => {
      const ride = doc.data();
      return `
        <div class="ride-item">
          <div class="ride-info">
            <span class="customer">${ride.customerName || 'Customer'}</span>
            <span class="route">📍 ${ride.pickup?.address || 'Unknown'} → ${ride.dropoff?.address || 'Unknown'}</span>
            <span class="text-muted">KES ${ride.fare || 0}</span>
          </div>
          <span class="badge ${ride.status}">${ride.status}</span>
        </div>
      `;
    }).join('');
  } catch (error) {
    console.error('❌ Error loading driver history:', error);
  }
}

window.acceptRide = async function(rideId) {
  if (!currentUser) {
    alert('Please sign in as driver first');
    return;
  }
  
  try {
    await db.collection('rides').doc(rideId).update({
      driverId: currentUser.uid,
      driverName: currentUserData?.name || currentUser.email,
      status: 'assigned',
      assignedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    addActivity(`✅ ${currentUserData?.name || 'Driver'} accepted ride #${rideId}`);
    loadAvailableRides();
    loadMyAssignedRides();
    loadDriverRideHistory();
  } catch (error) {
    alert('❌ Error accepting ride: ' + error.message);
  }
};

window.completeRide = async function(rideId) {
  if (!currentUser) {
    alert('Please sign in as driver first');
    return;
  }
  
  if (!confirm('Complete this ride?')) return;
  
  try {
    await db.collection('rides').doc(rideId).update({
      status: 'completed',
      completedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    addActivity(`✅ ${currentUserData?.name} completed ride #${rideId}`);
    loadAvailableRides();
    loadMyAssignedRides();
    loadDriverRideHistory();
  } catch (error) {
    alert('❌ Error completing ride: ' + error.message);
  }
};

// ============================================
// ADMIN FUNCTIONS
// ============================================
addDriverBtn.addEventListener('click', async () => {
  const name = newDriverName.value.trim();
  const email = newDriverEmail.value.trim();
  const car = newDriverCar.value.trim();
  const phone = newDriverPhone.value.trim();
  const password = newDriverPassword.value.trim();
  
  if (!name || !email || !car || !phone || !password) {
    alert('❌ Please fill in all driver fields');
    return;
  }
  
  try {
    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
    
    await db.collection('users').doc(userCredential.user.uid).set({
      email,
      phone,
      name,
      role: 'driver',
      driverDetails: {
        carModel: car,
        carCategory: 'SUV',
        isVerified: true,
        isOnline: false,
        rating: 0,
        totalRides: 0
      },
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    addActivity(`➕ Admin added driver: ${name} (${car})`);
    loadAdminData();
    
    newDriverName.value = '';
    newDriverEmail.value = '';
    newDriverCar.value = '';
    newDriverPhone.value = '';
    newDriverPassword.value = '';
  } catch (error) {
    alert('❌ Error adding driver: ' + error.message);
  }
});

async function loadAdminData() {
  try {
    const driversSnapshot = await db.collection('users')
      .where('role', '==', 'driver')
      .get();
    
    totalDrivers.textContent = driversSnapshot.size;
    
    if (driversSnapshot.empty) {
      adminDriverList.innerHTML = '<p class="text-muted">No drivers registered</p>';
    } else {
      adminDriverList.innerHTML = driversSnapshot.docs.map(doc => {
        const data = doc.data();
        const details = data.driverDetails || {};
        return `
          <div class="driver-item">
            <div>
              <span class="driver-name">${data.name}</span>
              <span class="driver-car">🚗 ${details.carModel || 'N/A'}</span>
            </div>
            <div>
              <span class="badge">${details.isVerified ? '✅ Verified' : '⏳ Pending'}</span>
              <span class="badge ${details.isOnline ? '' : 'offline'}">${details.isOnline ? '🟢 Online' : '⚫ Offline'}</span>
            </div>
          </div>
        `;
      }).join('');
    }
    
    const ridesSnapshot = await db.collection('rides').get();
    totalRides.textContent = ridesSnapshot.size;
    
    const pending = ridesSnapshot.docs.filter(doc => doc.data().status === 'pending');
    pendingRides.textContent = pending.length;
    
    const completed = ridesSnapshot.docs.filter(doc => doc.data().status === 'completed');
    completedRides.textContent = completed.length;
    
  } catch (error) {
    console.error('❌ Error loading admin data:', error);
  }
}

// ============================================
// REAL-TIME LISTENERS
// ============================================
function listenForNewRides() {
  db.collection('rides')
    .where('status', '==', 'pending')
    .onSnapshot(() => {
      if (currentUserData?.role === 'driver') {
        loadAvailableRides();
      }
      if (currentUserData?.role === 'admin') {
        loadAdminData();
      }
    });
}

function listenForRideUpdates() {
  if (!currentUser) return;
  
  db.collection('rides')
    .where('customerId', '==', currentUser.uid)
    .orderBy('createdAt', 'desc')
    .onSnapshot(() => {
      if (currentUserData?.role === 'customer') {
        loadCustomerRides();
      }
    });
}

// Start listeners
setTimeout(() => {
  listenForNewRides();
  listenForRideUpdates();
}, 1000);

// ============================================
// TAB SWITCHING
// ============================================
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    const panelId = this.dataset.role + 'Panel';
    document.getElementById(panelId).classList.add('active');
    
    if (currentUserData) {
      if (currentUserData.role === 'customer') {
        loadCustomerRides();
      } else if (currentUserData.role === 'driver') {
        loadDriverDashboard();
      } else if (currentUserData.role === 'admin') {
        loadAdminData();
      }
    }
  });
});

// ============================================
// INITIALIZATION
// ============================================
console.log('🚗 RideRequest App with Logo');
console.log('🔥 Firebase is ready!');
console.log('🇰🇪 Kenya Operations');
console.log('📁 Project ID: riderequestapp-cf974');