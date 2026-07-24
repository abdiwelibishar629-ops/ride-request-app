// ============================================
// DRIVER APP - FULL FIRESTORE VERSION
// ============================================

console.log('🚗 Driver App Loading with Firestore...');

let currentUser = null;
let currentUserData = null;
let pendingListener = null;
let assignedListener = null;

// DOM Elements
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
const signOut = document.getElementById('signOut');
const driverStatus = document.getElementById('driverStatus');
const driverInfo = document.getElementById('driverInfo');
const driverNameDisplay = document.getElementById('driverNameDisplay');
const availableRides = document.getElementById('availableRides');
const myAssignedRides = document.getElementById('myAssignedRides');
const driverRideHistory = document.getElementById('driverRideHistory');
const pendingRideCount = document.getElementById('pendingRideCount');

function showStatus(element, message, type = '') {
  element.textContent = message;
  element.className = 'status-message ' + type;
}

function updateUserStatus(user) {
  const dot = document.querySelector('.status-dot');
  const statusText = document.querySelector('.user-status span:last-child');
  if (user) {
    dot.className = 'status-dot online';
    statusText.textContent = `🚗 ${user.displayName || user.email || 'Driver'}`;
  } else {
    dot.className = 'status-dot offline';
    statusText.textContent = 'Not signed in';
  }
}

function showDashboard() {
  document.getElementById('signInSection').style.display = 'none';
  document.getElementById('dashboard').style.display = 'block';
  if (currentUserData) {
    driverNameDisplay.textContent = currentUserData.name || currentUserData.email;
  }
}

function showSignIn() {
  document.getElementById('signInSection').style.display = 'grid';
  document.getElementById('dashboard').style.display = 'none';
}

// ============================================
// AUTH STATE LISTENER
// ============================================
auth.onAuthStateChanged(async function(user) {
  if (user) {
    console.log('✅ Driver signed in:', user.email);
    currentUser = user;
    updateUserStatus(user);
    
    try {
      const doc = await db.collection('users').doc(user.uid).get();
      if (doc.exists) {
        currentUserData = { id: user.uid, ...doc.data() };
        console.log('✅ Driver data loaded:', currentUserData);
        if (currentUserData.role === 'driver') {
          showDashboard();
          loadDriverDashboard();
          setupRideListeners();
        } else {
          await auth.signOut();
          showSignIn();
          showStatus(driverStatus, '❌ This account is not a driver', 'error');
        }
      } else {
        await auth.signOut();
        showSignIn();
        showStatus(driverStatus, '❌ Account not found. Please register.', 'error');
      }
    } catch (error) {
      console.error('Error loading driver data:', error);
    }
  } else {
    currentUser = null;
    currentUserData = null;
    updateUserStatus(null);
    showSignIn();
    showStatus(driverStatus, 'Enter your details to register or sign in', '');
    // Cleanup listeners
    if (pendingListener) { pendingListener(); pendingListener = null; }
    if (assignedListener) { assignedListener(); assignedListener = null; }
  }
});

// ============================================
// DRIVER SIGN IN / REGISTER
// ============================================
driverSignIn.addEventListener('click', async function() {
  const name = driverName.value.trim();
  const email = driverEmail.value.trim();
  const phone = driverPhone.value.trim();
  const password = driverPassword.value.trim();
  const license = licensePhoto.value.trim();
  const category = carCategory.value;
  const model = carModel.value.trim();
  const color = carColor.value.trim();
  const plate = plateNumber.value.trim();
  
  console.log('🔐 Driver button clicked!');
  console.log('📧 Email:', email);
  
  if (!name || !email || !phone || !password || !license || !model || !color || !plate) {
    showStatus(driverStatus, '❌ Please fill in all fields', 'error');
    return;
  }
  
  if (password.length < 6) {
    showStatus(driverStatus, '❌ Password must be at least 6 characters', 'error');
    return;
  }
  
  driverSignIn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
  driverSignIn.disabled = true;
  
  try {
    let userCredential = null;
    
    try {
      console.log('🔐 Creating driver account...');
      userCredential = await auth.createUserWithEmailAndPassword(email, password);
      console.log('✅ DRIVER ACCOUNT CREATED!');
      
      await db.collection('users').doc(userCredential.user.uid).set({
        email: email,
        phone: phone,
        name: name,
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
      });
      console.log('✅ Driver Firestore document created!');
      showStatus(driverStatus, '✅ Driver account created! Welcome!', 'success');
      
    } catch (createError) {
      console.log('⚠️ Create error:', createError.code);
      
      if (createError.code === 'auth/email-already-in-use') {
        console.log('🔐 Account exists, signing in...');
        try {
          userCredential = await auth.signInWithEmailAndPassword(email, password);
          console.log('✅ SIGNED IN!');
          showStatus(driverStatus, '✅ Signed in successfully!', 'success');
        } catch (signInError) {
          if (signInError.code === 'auth/wrong-password') {
            showStatus(driverStatus, '❌ Incorrect password. Please try again.', 'error');
          } else {
            throw signInError;
          }
        }
      } else {
        throw createError;
      }
    }
    
    if (userCredential) {
      currentUser = userCredential.user;
      updateUserStatus(currentUser);
      
      const doc = await db.collection('users').doc(userCredential.user.uid).get();
      if (doc.exists && doc.data().role === 'driver') {
        currentUserData = { id: userCredential.user.uid, ...doc.data() };
        showDashboard();
        loadDriverDashboard();
        setupRideListeners();
        showStatus(driverStatus, `✅ Welcome, ${currentUserData.name}!`, 'success');
      } else {
        await auth.signOut();
        showStatus(driverStatus, '❌ This account is not a driver', 'error');
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error.code, error.message);
    showStatus(driverStatus, `❌ ${error.message}`, 'error');
  } finally {
    driverSignIn.innerHTML = '<i class="fas fa-user-plus"></i> Register / Sign In';
    driverSignIn.disabled = false;
  }
});

// ============================================
// SIGN OUT
// ============================================
signOut.addEventListener('click', function() {
  auth.signOut();
  showSignIn();
  showStatus(driverStatus, 'Signed out', '');
});

// ============================================
// LOAD DRIVER DASHBOARD
// ============================================
function loadDriverDashboard() {
  if (!currentUserData) return;
  
  const details = currentUserData.driverDetails || {};
  driverInfo.innerHTML = `
    <div><strong>${currentUserData.name}</strong></div>
    <div>🚗 ${details.carCategory || 'N/A'} - ${details.carModel || 'N/A'}</div>
    <div>📧 ${currentUserData.email}</div>
    <div>📱 ${currentUserData.phone || 'N/A'}</div>
    <div>🟢 ${details.isOnline ? 'Online' : 'Offline'}</div>
    <div><span class="badge">✅ Verified</span></div>
    <button class="btn btn-sm btn-outline" onclick="toggleDriverOnline()" style="margin-top: 8px;">
      ${details.isOnline ? 'Go Offline' : 'Go Online'}
    </button>
  `;
}

// ============================================
// TOGGLE ONLINE STATUS
// ============================================
window.toggleDriverOnline = async function() {
  if (!currentUser) return;
  try {
    const doc = await db.collection('users').doc(currentUser.uid).get();
    const currentStatus = doc.data().driverDetails?.isOnline || false;
    await db.collection('users').doc(currentUser.uid).update({
      'driverDetails.isOnline': !currentStatus
    });
    const updatedDoc = await db.collection('users').doc(currentUser.uid).get();
    currentUserData = { id: currentUser.uid, ...updatedDoc.data() };
    loadDriverDashboard();
  } catch (error) {
    console.error('Error toggling status:', error);
  }
};

// ============================================
// 🔥 REAL-TIME RIDE LISTENERS
// ============================================
function setupRideListeners() {
  if (!currentUser) return;
  
  // Clean up old listeners
  if (pendingListener) { pendingListener(); pendingListener = null; }
  if (assignedListener) { assignedListener(); assignedListener = null; }
  
  // 1. Listen for PENDING rides (available to accept)
  pendingListener = db.collection('rides')
    .where('status', '==', 'pending')
    .orderBy('createdAt', 'desc')
    .onSnapshot(function(snapshot) {
      console.log('🔄 Pending rides updated!');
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
    }, function(error) {
      console.error('❌ Pending rides listener error:', error);
    });
  
  // 2. Listen for rides ASSIGNED to this driver
  assignedListener = db.collection('rides')
    .where('driverId', '==', currentUser.uid)
    .orderBy('createdAt', 'desc')
    .onSnapshot(function(snapshot) {
      console.log('🔄 Driver assigned rides updated!');
      const allRides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Assigned rides (pending completion)
      const assigned = allRides.filter(r => r.status === 'assigned' || r.status === 'in_progress');
      
      if (assigned.length === 0) {
        myAssignedRides.innerHTML = '<p class="text-muted">No assigned rides</p>';
      } else {
        myAssignedRides.innerHTML = assigned.map(ride => `
          <div class="ride-item">
            <div class="ride-info">
              <span class="customer">${ride.customerName || 'Customer'}</span>
              <span class="route">📍 ${ride.pickup?.address || 'Unknown'} → ${ride.dropoff?.address || 'Unknown'}</span>
              <span class="car-detail">🚗 ${ride.selectedCar || 'Standard'} · KES ${ride.fare || 0}</span>
            </div>
            <div>
              <span class="badge assigned">${ride.status}</span>
              <button class="btn btn-primary btn-sm" onclick="completeRide('${ride.id}')">
                <i class="fas fa-check"></i> Complete
              </button>
            </div>
          </div>
        `).join('');
      }
      
      // Completed rides (history)
      const completed = allRides.filter(r => r.status === 'completed' || r.status === 'cancelled');
      
      if (completed.length === 0) {
        driverRideHistory.innerHTML = '<p class="text-muted">No completed rides yet</p>';
      } else {
        driverRideHistory.innerHTML = completed.map(ride => `
          <div class="ride-item">
            <div class="ride-info">
              <span class="customer">${ride.customerName || 'Customer'}</span>
              <span class="route">📍 ${ride.pickup?.address || 'Unknown'} → ${ride.dropoff?.address || 'Unknown'}</span>
              <span class="text-muted">KES ${ride.fare || 0}</span>
            </div>
            <span class="badge completed">${ride.status}</span>
          </div>
        `).join('');
      }
    }, function(error) {
      console.error('❌ Driver rides listener error:', error);
    });
}

// ============================================
// ACCEPT RIDE
// ============================================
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
    console.log('✅ Ride accepted!');
  } catch (error) {
    alert('❌ Error accepting ride: ' + error.message);
  }
};

// ============================================
// COMPLETE RIDE
// ============================================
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
    console.log('✅ Ride completed!');
    
    // Update driver stats
    const doc = await db.collection('users').doc(currentUser.uid).get();
    const currentTotal = doc.data().driverDetails?.totalRides || 0;
    await db.collection('users').doc(currentUser.uid).update({
      'driverDetails.totalRides': currentTotal + 1
    });
  } catch (error) {
    alert('❌ Error completing ride: ' + error.message);
  }
};

console.log('🚗 Driver App loaded with Firestore!');
console.log('✅ Real-time ride updates enabled!');