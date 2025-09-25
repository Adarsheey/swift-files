document.addEventListener('DOMContentLoaded', () => {
  // Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyBknXovXmhG4hYSuWR0BkK-lwPJV8BGzTw",
    authDomain: "innovoult.firebaseapp.com",
    projectId: "innovoult",
    storageBucket: "innovoult.firebasestorage.app",
    messagingSenderId: "301857931103",
    appId: "1:301857931103:web:98316e5b6112714f81c0ea",
    measurementId: "G-8HHB8H47SQ"
  };

  // Initialize Firebase
  firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const storage = firebase.storage();
  const db = firebase.firestore();
  const googleProvider = new firebase.auth.GoogleAuthProvider();

  // DOM Elements
  const authContainer = document.getElementById('auth-container');
  const appContainer = document.getElementById('app-container');
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const loginBtn = document.getElementById('login-btn');
  const googleLoginBtn = document.getElementById('google-login-btn');
  const loginEmailInput = document.getElementById('login-email');
  const loginPasswordInput = document.getElementById('login-password');
  const loginError = document.getElementById('login-error');
  const signupBtn = document.getElementById('signup-btn');
  const signupUsernameInput = document.getElementById('signup-username');
  const signupEmailInput = document.getElementById('signup-email');
  const signupPasswordInput = document.getElementById('signup-password');
  const profilePicUpload = document.getElementById('profile-pic-upload');
  const profilePicPreview = document.getElementById('profile-pic-preview');
  const signupError = document.getElementById('signup-error');
  const logoutBtn = document.getElementById('logout-btn');
  const headerProfilePic = document.getElementById('header-profile-pic');
  const menuUsername = document.getElementById('menu-username');
  const menuProfilePic = document.getElementById('menu-profile-pic');
  const homeScreen = document.getElementById('home-screen');
  const detailScreen = document.getElementById('detail-screen');
  const profileScreen = document.getElementById('profile-screen');
  const assetsGrid = document.getElementById('assets-grid');
  const addAssetBtn = document.getElementById('add-asset-btn');
  const backToHomeBtn = document.getElementById('back-to-home-btn');
  const assetDetailContent = document.getElementById('asset-detail-content');
  const addAssetModal = document.getElementById('add-asset-modal');
  const documentViewerModal = document.getElementById('document-viewer-modal');
  const saveAssetBtn = document.getElementById('save-asset-btn');
  const cancelAssetBtn = document.getElementById('cancel-asset-btn');
  const newAssetNameInput = document.getElementById('new-asset-name');
  const newAssetCategorySelect = document.getElementById('new-asset-category');
  const searchInput = document.getElementById('search-assets');
  const authTabs = document.querySelectorAll('.auth-tab');
  const closeModalBtns = document.querySelectorAll('.close-modal');
  const navItems = document.querySelectorAll('.nav-item');
  const changeProfilePicBtn = document.getElementById('change-profile-pic');
  const profilePictureInput = document.getElementById('profile-picture-input');
  const profilePicture = document.getElementById('profile-picture');
  const profileDisplayName = document.getElementById('profile-display-name');
  const profileEmail = document.getElementById('profile-email');
  const memberSince = document.getElementById('member-since');
  const editDisplayName = document.getElementById('edit-display-name');
  const editEmail = document.getElementById('edit-email');
  const editPhone = document.getElementById('edit-phone');
  const profileEditForm = document.getElementById('profile-edit-form');
  const cancelEditBtn = document.getElementById('cancel-edit');
  const documentFrame = document.getElementById('document-frame');
  const downloadDocumentBtn = document.getElementById('download-document');
  const closeViewerBtn = document.getElementById('close-viewer');
  const documentViewerTitle = document.getElementById('document-viewer-title');

  let assets = [];
  let currentAssetId = null;
  let currentDocument = null;

  // Auth state listener
  auth.onAuthStateChanged(user => {
    if (user) {
      authContainer.style.display = 'none';
      appContainer.style.display = 'block';
      updateUserInfo(user);
      loadAssets();
      loadUserProfile(user);
    } else {
      authContainer.style.display = 'flex';
      appContainer.style.display = 'none';
    }
  });

  // Update user info in header and sidebar
  function updateUserInfo(user) {
    const photoURL = user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || 'User')}&background=4361ee&color=fff`;
    headerProfilePic.src = photoURL;
    menuProfilePic.src = photoURL;
    menuUsername.textContent = user.displayName || 'User';
  }

  // Load user profile data
  function loadUserProfile(user) {
    profileDisplayName.textContent = user.displayName || 'User';
    profileEmail.textContent = user.email || 'No email';
    editDisplayName.value = user.displayName || '';
    editEmail.value = user.email || '';
    
    // Set member since date
    if (user.metadata && user.metadata.creationTime) {
      const createdDate = new Date(user.metadata.creationTime);
      memberSince.textContent = createdDate.getFullYear();
    }
    
    // Load additional user data from Firestore
    db.collection("users").doc(user.uid).get().then(doc => {
      if (doc.exists) {
        const userData = doc.data();
        editPhone.value = userData.phoneNumber || '';
      }
    });
  }

  // Firestore functions
  async function loadAssets() {
    const user = auth.currentUser;
    if (!user) return;
    
    try {
      const snapshot = await db.collection("users").doc(user.uid).collection("assets").get();
      assets = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Get document counts for each asset
      for (let asset of assets) {
        const docsSnapshot = await db.collection("users").doc(user.uid)
          .collection("assets").doc(asset.id)
          .collection("documents").get();
        asset.documentCount = docsSnapshot.size;
      }
      
      renderAssets();
    } catch (error) {
      console.error("Error loading assets:", error);
    }
  }

  async function saveAsset(asset) {
    const user = auth.currentUser;
    if (!user) return;
    
    try {
      await db.collection("users").doc(user.uid).collection("assets").doc(asset.id).set(asset);
    } catch (error) {
      console.error("Error saving asset:", error);
      throw error;
    }
  }

  async function uploadDocument(assetId, docName, docFile) {
    const user = auth.currentUser;
    if (!user) return;

    console.log("Uploading document:", docName, docFile);

    const filePath = `documents/${user.uid}/${assetId}/${Date.now()}_${docFile.name}`;
    const storageRef = storage.ref(filePath);
    const snapshot = await storageRef.put(docFile);
    const url = await snapshot.ref.getDownloadURL();

    const docData = { 
      id: Date.now().toString(), 
      name: docName, 
      fileName: docFile.name, 
      url, 
      uploadedAt: new Date().toISOString() 
    };
    
    await db.collection("users").doc(user.uid)
      .collection("assets").doc(assetId)
      .collection("documents").doc(docData.id).set(docData);

    return docData;
  }

  async function getDocuments(assetId) {
    const user = auth.currentUser;
    if (!user) return [];
    
    try {
      const snapshot = await db.collection("users").doc(user.uid)
        .collection("assets").doc(assetId)
        .collection("documents").get();
      return snapshot.docs.map(d => d.data());
    } catch (error) {
      console.error("Error getting documents:", error);
      return [];
    }
  }

  async function deleteDocument(assetId, docId) {
    const user = auth.currentUser;
    if (!user) return;
    
    try {
      await db.collection("users").doc(user.uid)
        .collection("assets").doc(assetId)
        .collection("documents").doc(docId).delete();
    } catch (error) {
      console.error("Error deleting document:", error);
      throw error;
    }
  }

  // UI render functions
  function renderAssets(filteredAssets = null) {
    const assetsToRender = filteredAssets || assets;
    
    if (assetsToRender.length === 0) {
      assetsGrid.innerHTML = `
        <div class="text-center" style="grid-column: 1 / -1; padding: 40px;">
          <i class="fas fa-box-open" style="font-size: 48px; color: #ccc; margin-bottom: 15px;"></i>
          <h3>No assets found</h3>
          <p>Add your first asset to get started</p>
        </div>
      `;
      return;
    }
    
    assetsGrid.innerHTML = '';
    
    assetsToRender.forEach(asset => {
      const card = document.createElement("div");
      card.className = "asset-card";
      
      const docCount = asset.documentCount || 0;
      
      card.innerHTML = `
        <div class="asset-header">
          <div class="asset-icon">
            <i class="fas fa-${getAssetIcon(asset.category)}"></i>
          </div>
          <div class="asset-actions">
            <button class="btn-icon delete-asset-btn" data-id="${asset.id}">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
        <div class="asset-name">${asset.name}</div>
        <div class="asset-category">
          <i class="fas fa-tag"></i> ${asset.category}
        </div>
        <div class="asset-stats">
          <div class="stat">
            <div class="stat-value">${docCount}</div>
            <div class="stat-label">Documents</div>
          </div>
          <div class="stat">
            <div class="stat-value">-</div>
            <div class="stat-label">Value</div>
          </div>
          <div class="stat">
            <div class="stat-value">-</div>
            <div class="stat-label">Insured</div>
          </div>
        </div>
      `;
      
      card.onclick = () => showDetail(asset.id);
      
      card.querySelector(".delete-asset-btn").onclick = async (e) => {
        e.stopPropagation();
        if (confirm("Are you sure you want to delete this asset?")) {
          const user = auth.currentUser;
          try {
            await db.collection("users").doc(user.uid).collection("assets").doc(asset.id).delete();
            assets = assets.filter(a => a.id !== asset.id);
            renderAssets();
          } catch (error) {
            console.error("Error deleting asset:", error);
            alert("Failed to delete asset: " + error.message);
          }
        }
      };
      
      assetsGrid.appendChild(card);
    });
  }

  function getAssetIcon(category) {
    const icons = {
      'Electronics': 'laptop',
      'Vehicles': 'car',
      'Properties': 'home',
      'Investments': 'chart-line',
      'Education': 'graduation-cap',
      'Other': 'cube'
    };
    return icons[category] || 'cube';
  }

  async function showDetail(assetId) {
    currentAssetId = assetId;
    const asset = assets.find(a => a.id === assetId);
    if (!asset) return;

    // Get documents for this asset
    const documents = await getDocuments(assetId);
    
    assetDetailContent.innerHTML = `
      <div class="asset-info">
        <div class="asset-header">
          <div class="asset-icon large">
            <i class="fas fa-${getAssetIcon(asset.category)}"></i>
          </div>
          <div>
            <h3>${asset.name}</h3>
            <p class="asset-category">
              <i class="fas fa-tag"></i> ${asset.category}
            </p>
          </div>
        </div>
      </div>
    `;

    const docList = document.getElementById("document-list");
    renderDocs(documents, docList, assetId);

    // Fix: Properly attach the upload form event listener
    const uploadForm = document.getElementById("upload-form");
    // Remove any existing event listeners
    const newUploadForm = uploadForm.cloneNode(true);
    uploadForm.parentNode.replaceChild(newUploadForm, uploadForm);
    
    newUploadForm.onsubmit = async (e) => {
      e.preventDefault();
      const docName = document.getElementById("new-doc-name").value;
      const docFileInput = document.getElementById("new-doc-file");
      const docFile = docFileInput.files[0];
      
      if (!docName || !docFile) {
        alert("Please provide both a document name and file");
        return;
      }
      
      try {
        await uploadDocument(assetId, docName, docFile);
        document.getElementById("new-doc-name").value = "";
        docFileInput.value = "";
        
        // Refresh the document list
        const updatedDocs = await getDocuments(assetId);
        renderDocs(updatedDocs, docList, assetId);
        
        // Update the asset's document count
        const assetIndex = assets.findIndex(a => a.id === assetId);
        if (assetIndex !== -1) {
          assets[assetIndex].documentCount = updatedDocs.length;
          renderAssets();
        }
        
        alert("Document uploaded successfully!");
      } catch (error) {
        console.error("Error uploading document:", error);
        alert("Failed to upload document: " + error.message);
      }
    };

    showScreen('detail-screen');
  }

  function renderDocs(documents, container, assetId) {
    if (documents.length === 0) {
      container.innerHTML = `
        <div class="text-center" style="padding: 30px;">
          <i class="fas fa-file-alt" style="font-size: 48px; color: #ccc; margin-bottom: 15px;"></i>
          <h4>No documents yet</h4>
          <p>Upload your first document to get started</p>
        </div>
      `;
      return;
    }
    
    container.innerHTML = '';
    
    documents.forEach(doc => {
      const docCard = document.createElement("div");
      docCard.className = "document-card";
      
      // Get file extension for icon
      const fileExt = doc.fileName.split('.').pop().toLowerCase();
      const fileIcon = getFileIcon(fileExt);
      
      docCard.innerHTML = `
        <div class="document-info">
          <div class="document-icon">
            <i class="fas fa-${fileIcon}"></i>
          </div>
          <div class="document-details">
            <h4>${doc.name}</h4>
            <p>${doc.fileName} • ${new Date(doc.uploadedAt).toLocaleDateString()}</p>
          </div>
        </div>
        <div class="document-actions">
          <button class="btn btn-primary view-doc-btn" data-id="${doc.id}">
            <i class="fas fa-eye"></i> View
          </button>
          <button class="btn btn-danger delete-doc-btn" data-id="${doc.id}">
            <i class="fas fa-trash"></i> Remove
          </button>
        </div>
      `;
      
      // View document
      docCard.querySelector(".view-doc-btn").onclick = (e) => {
        e.stopPropagation();
        currentDocument = doc;
        openDocumentViewer(doc);
      };
      
      // Delete document
      docCard.querySelector(".delete-doc-btn").onclick = async (e) => {
        e.stopPropagation();
        if (confirm("Are you sure you want to delete this document?")) {
          try {
            await deleteDocument(assetId, doc.id);
            const updatedDocs = await getDocuments(assetId);
            renderDocs(updatedDocs, container, assetId);
            
            // Update the asset's document count
            const assetIndex = assets.findIndex(a => a.id === assetId);
            if (assetIndex !== -1) {
              assets[assetIndex].documentCount = updatedDocs.length;
              renderAssets();
            }
          } catch (error) {
            console.error("Error deleting document:", error);
            alert("Failed to delete document: " + error.message);
          }
        }
      };
      
      container.appendChild(docCard);
    });
  }

  function getFileIcon(extension) {
    const iconMap = {
      'pdf': 'file-pdf',
      'doc': 'file-word',
      'docx': 'file-word',
      'xls': 'file-excel',
      'xlsx': 'file-excel',
      'ppt': 'file-powerpoint',
      'pptx': 'file-powerpoint',
      'jpg': 'file-image',
      'jpeg': 'file-image',
      'png': 'file-image',
      'gif': 'file-image',
      'txt': 'file-alt',
      'zip': 'file-archive',
      'rar': 'file-archive'
    };
    return iconMap[extension] || 'file';
  }

  function openDocumentViewer(doc) {
    documentViewerTitle.textContent = doc.name;
    documentFrame.src = doc.url;
    downloadDocumentBtn.href = doc.url;
    downloadDocumentBtn.download = doc.fileName;
    documentViewerModal.classList.add('active');
  }

  function showScreen(screenId) {
    // Hide all screens
    document.querySelectorAll('.screen').forEach(screen => {
      screen.classList.remove('active');
    });
    
    // Show the target screen
    document.getElementById(screenId).classList.add('active');
    
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
    });
    
    if (screenId === 'home-screen') {
      document.querySelector('[data-screen="home"]').classList.add('active');
    } else if (screenId === 'profile-screen') {
      document.querySelector('[data-screen="profile"]').classList.add('active');
    }
  }

  // Event listeners
  authTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      authTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      loginForm.classList.toggle('active', tab.dataset.tab === 'login');
      signupForm.classList.toggle('active', tab.dataset.tab === 'signup');
    });
  });

  // Navigation
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const screen = item.dataset.screen;
      if (screen) {
        showScreen(screen + '-screen');
      }
    });
  });

  // Authentication
  loginBtn.addEventListener('click', async () => {
    const email = loginEmailInput.value;
    const password = loginPasswordInput.value;
    
    try {
      await auth.signInWithEmailAndPassword(email, password);
      loginError.textContent = "";
    } catch (error) {
      loginError.textContent = error.message;
    }
  });

  googleLoginBtn.addEventListener('click', async () => {
    try {
      await auth.signInWithPopup(googleProvider);
    } catch (error) {
      loginError.textContent = error.message;
    }
  });

  signupBtn.addEventListener('click', async () => {
    const username = signupUsernameInput.value;
    const email = signupEmailInput.value;
    const password = signupPasswordInput.value;
    
    try {
      const { user } = await auth.createUserWithEmailAndPassword(email, password);
      await user.updateProfile({ displayName: username });
      
      // Upload profile picture if selected
      if (profilePicUpload.files[0]) {
        const file = profilePicUpload.files[0];
        const storageRef = storage.ref(`profile_pictures/${user.uid}`);
        await storageRef.put(file);
        const photoURL = await storageRef.getDownloadURL();
        await user.updateProfile({ photoURL });
      }
      
      // Save user data to Firestore
      await db.collection("users").doc(user.uid).set({
        displayName: username,
        email: email,
        createdAt: new Date().toISOString()
      });
      
      signupError.textContent = "";
    } catch (error) {
      signupError.textContent = error.message;
    }
  });

  // Profile picture handling
  profilePicPreview.addEventListener('click', () => {
    profilePicUpload.click();
  });

  profilePicUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        profilePicPreview.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  });

  changeProfilePicBtn.addEventListener('click', () => {
    profilePictureInput.click();
  });

  profilePictureInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      const user = auth.currentUser;
      if (!user) return;
      
      try {
        // Upload new profile picture
        const storageRef = storage.ref(`profile_pictures/${user.uid}`);
        const snapshot = await storageRef.put(file);
        const photoURL = await snapshot.ref.getDownloadURL();
        
        // Update user profile
        await user.updateProfile({ photoURL });
        
        // Update UI
        profilePicture.src = photoURL;
        headerProfilePic.src = photoURL;
        menuProfilePic.src = photoURL;
        
        alert("Profile picture updated successfully!");
      } catch (error) {
        console.error("Error updating profile picture:", error);
        alert("Failed to update profile picture: " + error.message);
      }
    }
  });

  // Profile editing
  profileEditForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) return;
    
    const newDisplayName = editDisplayName.value;
    const phoneNumber = editPhone.value;
    
    try {
      // Update display name
      await user.updateProfile({ displayName: newDisplayName });
      
      // Update user data in Firestore
      await db.collection("users").doc(user.uid).set({
        displayName: newDisplayName,
        phoneNumber: phoneNumber,
        email: user.email,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      
      // Update UI
      updateUserInfo(user);
      profileDisplayName.textContent = newDisplayName;
      loadUserProfile(user);
      
      alert("Profile updated successfully!");
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Failed to update profile: " + error.message);
    }
  });

  cancelEditBtn.addEventListener('click', () => {
    // Reset form to current values
    const user = auth.currentUser;
    if (user) {
      editDisplayName.value = user.displayName || '';
      editPhone.value = '';
      
      // Reload phone number from Firestore
      db.collection("users").doc(user.uid).get().then(doc => {
        if (doc.exists) {
          const userData = doc.data();
          editPhone.value = userData.phoneNumber || '';
        }
      });
    }
  });

  logoutBtn.addEventListener('click', () => {
    auth.signOut();
  });

  // Asset management
  addAssetBtn.addEventListener('click', () => {
    addAssetModal.classList.add('active');
  });

  closeModalBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      addAssetModal.classList.remove('active');
      documentViewerModal.classList.remove('active');
    });
  });

  cancelAssetBtn.addEventListener('click', () => {
    addAssetModal.classList.remove('active');
  });

  saveAssetBtn.addEventListener('click', async () => {
    const name = newAssetNameInput.value.trim();
    const category = newAssetCategorySelect.value;
    
    if (!name) {
      alert("Please enter an asset name");
      return;
    }
    
    const asset = {
      id: Date.now().toString(),
      name,
      category,
      createdAt: new Date().toISOString(),
      documentCount: 0
    };
    
    try {
      await saveAsset(asset);
      assets.push(asset);
      renderAssets();
      addAssetModal.classList.remove('active');
      newAssetNameInput.value = "";
    } catch (error) {
      console.error("Error saving asset:", error);
      alert("Failed to save asset: " + error.message);
    }
  });

  backToHomeBtn.addEventListener('click', () => {
    showScreen('home-screen');
  });

  closeViewerBtn.addEventListener('click', () => {
    documentViewerModal.classList.remove('active');
  });

  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    if (query.trim() === '') {
      renderAssets();
      return;
    }
    
    const filtered = assets.filter(asset => 
      asset.name.toLowerCase().includes(query) || 
      asset.category.toLowerCase().includes(query)
    );
    renderAssets(filtered);
  });

  // Close modal when clicking outside
  window.addEventListener('click', (e) => {
    if (e.target === addAssetModal) {
      addAssetModal.classList.remove('active');
    }
    if (e.target === documentViewerModal) {
      documentViewerModal.classList.remove('active');
    }
  });
});