// ============================================
// ADMIN APP - WITH FIRESTORE
// ============================================

console.log('👑 Admin App Loading with Firestore...');

let currentUser = null;
let currentUserData = null;
let driversListener = null;
let ridesListener = null;

// DOM Elements
const adminEmail = document.getElementById('adminEmail');
const adminPassword = document.getElementById('adminPassword');
const adminSignIn = document.getElementById('adminSignIn');
const signOut = document.getElementById('signOut');
const adminStatus = document.getElementById('adminStatus');
const adminName = document.getElementById('adminName');
const totalDrivers = document.getElementById('totalDrivers');
const totalRides = document.getElementById('totalRides');
const pendingRides = document.getElementById('pendingRides');
const completedRides = document.getElementById('completedRides');
const adminDriverList = document.getElementById('adminDriverList');
const adminActivity = document.getElementById('adminActivity');
const driverCount = document.getElementById('driverCount');
const addDriverStatus = document.getElementById('addDriverStatus');

const newDriverName = document.getElementById('newDriverName');
const newDriverEmail = document.getElementById('newDriverEmail');
const newDriverCar = document.getElementById('newDriverCar');
const newDriverPhone = document.getElementById('newDriverPhone');
const newDriverPassword = document.getElementById('newDriverPassword');
const addDriverBtn = document.getElementById('addDriver');

function showStatus(element, message, type = '') {
  element.textContent = message;
  element.className = 'status-message ' + type;
}

function updateUserStatus(user) {
  const dot = document.querySelector('.status-dot');
  const statusText = document.querySelector('.user-status span:last-child');
  if (user) {
    dot.className = 'status-dot online';
    statusText.textContent = `👑 ${user.displayName || user.email || 'Admin'}`;
  } else {
    dot.className = 'status-dot offline';
    statusText.textContent = 'Not signed in';
  }
}

function showDashboard() {
  document.getElementById('signInSection').style.display = 'none';
  document.getElementById('dashboard').style.display = 'block';
  if (currentUserData) {
    adminName.textContent = currentUserData.name || currentUserData.email;
  }
}

function showSignIn() {
  document.getElementById('signInSection').style.display = 'grid';
  document.getElementById('dashboard').style.display = 'none';
}

function addActivity(message) {
  const item = document.createElement('div');
  item.className = 'activity-item';
  const time = new Date().toLocaleTimeString();
  item.innerHTML = `<span class="time">${time}</span> ${message}`;
  adminActivity.prepend(item);
  while (adminActivity.children.length > 10) {
    adminActivity.removeChild(adminActivity.lastChild);
  }
}

// ============================================
// AUTH STATE LISTENER
// ============================================
auth.onAuthStateChanged(async function(user) {
  if (user) {
    console.log('✅ Admin signed in:', user.email);
    currentUser = user;
    updateUserStatus(user);
    
    try {
      const doc = await db.collection('users').doc(user.uid).get();
      if (doc.exists) {
        currentUserData = { id: user.uid, ...doc.data() };
        if (currentUserData.role === 'admin') {
          showDashboard();
          setupAdminListeners();
          loadAdminData();
          showStatus(adminStatus, '✅ Welcome back, Admin!', 'success');
        } else {
          await auth.signOut();
          showSignIn();
          showStatus(adminStatus, '❌ This account is not an admin', 'error');
        }
      } else {
        await auth.signOut();
        showSignIn();
        showStatus(adminStatus, '❌ Account not found.', 'error');
      }
    } catch (error) {
      console.error('Error loading admin data:', error);
    }
  } else {
    currentUser = null;
    currentUserData = null;
    updateUserStatus(null);
    showSignIn();
    showStatus(adminStatus, 'Enter your admin credentials', '');
    if (driversListener) { driversListener(); driversListener = null; }
    if (ridesListener) { ridesListener(); ridesListener = null; }
  }
});

// ============================================
// ADMIN SIGN IN
// ============================================
adminSignIn.addEventListener('click', async function() {
  const email = adminEmail.value.trim();
  const password = adminPassword.value.trim();
  
  if (!email || !password) {
    showStatus(adminStatus, '❌ Please fill in all fields', 'error');
    return;
  }
  
  adminSignIn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
  adminSignIn.disabled = true;
  
  try {
    const userCredential = await auth.signInWithEmailAndPassword(email, password);
    const doc = await db.collection('users').doc(userCredential.user.uid).get();
    
    if (doc.exists && doc.data().role === 'admin') {
      currentUserData = { id: userCredential.user.uid, ...doc.data() };
      showStatus(adminStatus, '✅ Signed in as Admin!', 'success');
      showDashboard();
      setupAdminListeners();
      loadAdminData();
    } else {
      await auth.signOut();
      showStatus(adminStatus, '❌ This account is not an admin', 'error');
    }
  } catch (error) {
    showStatus(adminStatus, `❌ ${error.message}`, 'error');
  } finally {
    adminSignIn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In as Admin';
    adminSignIn.disabled = false;
  }
});

// ============================================
// SIGN OUT
// ============================================
signOut.addEventListener('click', function() {
  auth.signOut();
  showSignIn();
  showStatus(adminStatus, 'Signed out', '');
});

// ============================================
// 🔥 REAL-TIME ADMIN LISTENERS
// ============================================
function setupAdminListeners() {
  if (!currentUser) return;
  
  // Listen for drivers
  if (driversListener) { driversListener(); driversListener = null; }
  
  driversListener = db.collection('users')
    .where('role', '==', 'driver')
    .onSnapshot(function(snapshot) {
      console.log('🔄 Drivers updated!');
      const drivers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      totalDrivers.textContent = drivers.length;
      driverCount.textContent = drivers.length;
      
      if (drivers.length === 0) {
        adminDriverList.innerHTML = '<p class="text-muted">No drivers registered</p>';
      } else {
        adminDriverList.innerHTML = drivers.map(d => {
          const details = d.driverDetails || {};
          return `
            <div class="driver-item">
              <div>
                <span class="driver-name">${d.name}</span>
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
    }, function(error) {
      console.error('❌ Drivers listener error:', error);
    });
  
  // Listen for rides
  if (ridesListener) { ridesListener(); ridesListener = null; }
  
  ridesListener = db.collection('rides')
    .orderBy('createdAt', 'desc')
    .onSnapshot(function(snapshot) {
      console.log('🔄 Rides updated!');
      const rides = snapshot.docs.map(doc => doc.data());
      totalRides.textContent = rides.length;
      
      const pending = rides.filter(r => r.status === 'pending' || r.status === 'assigned');
      pendingRides.textContent = pending.length;
      
      const completed = rides.filter(r => r.status === 'completed');
      completedRides.textContent = completed.length;
    }, function(error) {
      console.error('❌ Rides listener error:', error);
    });
}

// ============================================
// LOAD ADMIN DATA
// ============================================
async function loadAdminData() {
  try {
    // Load drivers
    const driversSnapshot = await db.collection('users')
      .where('role', '==', 'driver')
      .get();
    
    totalDrivers.textContent = driversSnapshot.size;
    driverCount.textContent = driversSnapshot.size;
    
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
    
    // Load rides
    const ridesSnapshot = await db.collection('rides').get();
    totalRides.textContent = ridesSnapshot.size;
    
    const pending = ridesSnapshot.docs.filter(doc => 
      doc.data().status === 'pending' || doc.data().status === 'assigned'
    );
    pendingRides.textContent = pending.length;
    
    const completed = ridesSnapshot.docs.filter(doc => doc.data().status === 'completed');
    completedRides.textContent = completed.length;
    
  } catch (error) {
    console.error('Error loading admin data:', error);
  }
}

// ============================================
// ADD DRIVER
// ============================================
addDriverBtn.addEventListener('click', async function() {
  const name = newDriverName.value.trim();
  const email = newDriverEmail.value.trim();
  const car = newDriverCar.value.trim();
  const phone = newDriverPhone.value.trim();
  const password = newDriverPassword.value.trim();
  
  if (!name || !email || !car || !phone || !password) {
    showStatus(addDriverStatus, '❌ Please fill in all fields', 'error');
    return;
  }
  
  if (password.length < 6) {
    showStatus(addDriverStatus, '❌ Password must be at least 6 characters', 'error');
    return;
  }
  
  addDriverBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';
  addDriverBtn.disabled = true;
  
  try {
    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
    
    await db.collection('users').doc(userCredential.user.uid).set({
      email: email,
      phone: phone,
      name: name,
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
    showStatus(addDriverStatus, `✅ Driver ${name} added successfully!`, 'success');
    loadAdminData();
    
    newDriverName.value = '';
    newDriverEmail.value = '';
    newDriverCar.value = '';
    newDriverPhone.value = '';
    newDriverPassword.value = '';
    
  } catch (error) {
    showStatus(addDriverStatus, `❌ ${error.message}`, 'error');
  } finally {
    addDriverBtn.innerHTML = '<i class="fas fa-plus"></i> Add Driver';
    addDriverBtn.disabled = false;
  }
});

console.log('👑 Admin App loaded with Firestore!');
console.log('✅ Real-time admin updates enabled!');