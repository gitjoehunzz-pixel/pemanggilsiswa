const fs = require('fs');

// 1. Modify index.html to include Firebase SDK
let html = fs.readFileSync('index.html', 'utf8');
if (!html.includes('firebase-app-compat.js')) {
    html = html.replace(
        /<script src="app\.js"><\/script>/,
        `<!-- Firebase SDKs for Hosting -->
    <script src="/__/firebase/10.12.2/firebase-app-compat.js"></script>
    <script src="/__/firebase/10.12.2/firebase-firestore-compat.js"></script>
    <script src="/__/firebase/init.js"></script>
    
    <script src="app.js"></script>`
    );
    fs.writeFileSync('index.html', html);
}

// 2. Modify app.js to actually initialize Firebase
let appJs = fs.readFileSync('app.js', 'utf8');
appJs = appJs.replace(
    /function initFirebase\(\) \{[\s\S]*?\}\n\n\s*function setFirebaseOfflineUI/,
    `function initFirebase() {
        try {
            if (typeof firebase !== 'undefined') {
                db = firebase.firestore();
                isFirebaseOnline = true;
                if (firebaseStatusBadge) {
                    firebaseStatusBadge.className = 'firebase-status-badge online';
                    if (firebaseStatusText) firebaseStatusText.textContent = 'Online (Firebase)';
                }
                console.log("Firebase is ONLINE");
                fetchFirebaseQueue();
            } else {
                console.warn("Firebase SDK not found, falling back to Local Offline Mode");
                setFirebaseOfflineUI();
            }
        } catch (e) {
            console.error("Firebase init error:", e);
            setFirebaseOfflineUI();
        }
    }

    function setFirebaseOfflineUI`
);

fs.writeFileSync('app.js', appJs);
console.log('Firebase online integration implemented successfully.');
