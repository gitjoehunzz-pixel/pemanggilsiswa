/**
 * Pemanggil Siswa Application Logic
 * Modern Queue Management & Web Speech API (2x Speech + 10s Inter-student Delay)
 */

document.addEventListener('DOMContentLoaded', () => {
    window.addEventListener('error', function(e) {
        alert("Global Error: " + e.message + " at " + e.filename + ":" + e.lineno);
    });

    if (typeof require !== 'undefined') {
        try {
            const { ipcRenderer } = require('electron');
            ipcRenderer.on('request-close-password', () => {
                requireAdminAuth(() => {
                    ipcRenderer.send('confirm-close');
                });
            });
        } catch (e) { }
    }
    // --- Application Constants & Config ---
    const CLASSES = [
        '1A', '1B', '1C',
        '2A', '2B', '2C',
        '3A', '3B', '3C',
        '4A', '4B', '4C',
        '5A', '5B', '5C',
        '6A', '6B', '6C'
    ];

    const ADMIN_PASSWORDS = [
        'Johann123',
        '@Priangan123',
        '321321',
        'admin123'
    ];
    const STORAGE_KEY = 'pemanggil_siswa_data';
    const QUEUE_STORAGE_KEY = 'pemanggil_siswa_queue_data';

    // --- State ---
    let currentSelectedClass = '1A';
    let studentsData = {};
    let callQueue = []; // Array of queue items
    let activeQueueItem = null;
    let isQueueProcessing = false;
    let isQueuePaused = false;
    
    // Speech & Timer Controls
    let currentSpeechUtterance = null;
    let delayCountdownInterval = null;
    let delayTimeout = null;
    let isAdminLoggedIn = false;

    // Default Sample Data Generator
    const SAMPLE_NAMES = {
        "3B": [
            "Affandi Atharrizqi Ephifanio",
            "Aldebaran El Fathan",
            "Alinka Safiya Alesha",
            "Annisa Dzakiya Humaira Setiawan",
            "Aqsa Mulky Rajendra",
            "Asmanaya Arundari Parinduri",
            "Azmya Raisa Putri Utomo",
            "Bumi Dannendra Kurniawan",
            "Chahna Alindya Mahendrarta",
            "Daniyal Athallah Putra",
            "Gifarel Birru Alberga",
            "Indhira Sophie Nugraha",
            "Kanaya Azkadina Ramadhani",
            "Kaylendra Friz Deschanel",
            "Kenzie Atharazka Hadid",
            "Kirana Azkayla Nour Gumara",
            "Mahira Elzira",
            "Mikaila Shafira Hamjayani",
            "Muhammad Daniel Rafisqy",
            "Nathan Alfatih Winatapraja",
            "Navisha Shanum Augarfi",
            "Neal Muhammad Prawira",
            "Rasya Alfath Permana",
            "Romeesa Azkadina F Kautsarrazky"
        ],
        "2A": [
            "Achilla Khumaira Azzahra",
            "Ainaya Fathiyaturahma Rizkya",
            "Aiza Sabiya Nasution",
            "Alfiandra Ahmad Hidayat",
            "Alluna Khayra Maitra Prawiranata",
            "Almeera Rumaisha Andriani",
            "Alula Mishall Isar",
            "Bilal Qawi Insani",
            "Dahayu Nuha Azkadina",
            "Elzein Ravindra Putrairfi",
            "Elvina Nadira Kusumaputri",
            "Fathan Kaivandra Abizar",
            "Freya Eltsany Aiza",
            "Ibrahim Risyad Abqary",
            "Ifa Mariska Amalia",
            "Kamael Irtiza Rahman",
            "Kayden Razqa Raqila",
            "Kirania Alesha Halim",
            "Muhammad Aqwam Aatmadeva",
            "Muhammad Daffa Faiza",
            "Naladhipa Rasyiqul Abid",
            "Qalisha Zahra Humaira",
            "Radhika Arsya Al-Khalifi",
            "Safa Kirana Wibowo",
            "Syafiq Al-Farisi",
            "Zaviar Rasya Putra"
        ],
        "2B": [
            "Abizar Tariq Subarkah",
            "Ahmad Langit Cakradinata",
            "Alby Syauqi Maulana",
            "Ammar Brilliant Azhafani",
            "Aqilla Shafiyah Mashel",
            "Aqsha Sabiya Almahyra",
            "Arsyila Ilma Salsabila",
            "Auleeya Almahyra Putri",
            "Emilia Salvina Waluyo",
            "Haziq Kai Dzakir Erwanto",
            "Kai Azzura Dharmawangsa",
            "Kaivan Rakai Arrayyan",
            "Kaylila Zara Algiffari",
            "Khadijah Nazla",
            "Khaira Kireyna Farzana Firmansyah",
            "Mikhayla Naura Zeba",
            "Muhammad Fachrezy Arrasyiid Putra",
            "Nashita Thalita Yumna",
            "Rasyid Ali Hussein Hazmi",
            "Saura Ayesha Devanya",
            "Shakila Naura Almira Budiman",
            "Uwais Adhytama Riadhy",
            "Uwais Zanki Al Fatih",
            "Xhaka Pradipta Mahendra"
        ],
        "6A": [
            "Aisha Kamila Muttaqin",
            "Al Farabi Awalul Haq",
            "Annisa Fathiyyah",
            "Aura Latisha Aquina Sholehah",
            "Banu Mibras Naufal",
            "Bintang Chico Wijaya Junior",
            "Bintang Khalif Rizal",
            "Cordelia Khansa Rafani",
            "Daffandra Arsenio Gunawan",
            "Kemina Gienka Setyawan",
            "Kennes Ayunindya Bismantara",
            "Laika Aprillia Sulaeman",
            "Muhammad Raditya Satriatama Andrenike",
            "Nacita Adzkia",
            "Naura Verisha Jatnika",
            "Qiandra Allody Aksalia",
            "Raifa Fathina Azkia",
            "Ratu Fathia Yuniar",
            "Razarine Zabdan Putri Waluya",
            "Sandji Arsyad",
            "Steve Aprilio Wijaya",
            "Tanisha Diandra Putri",
            "Yashvir Dilan"
        ],
        "1C": [
            "Abdillah Hamka",
            "Abdul Malik Regiansah",
            "Alika Giska Santosa",
            "Alkhalifi Ksatria Sakhi",
            "Atiya Kirana",
            "Ceisya Saffa Sabia",
            "Chiara Sky",
            "Elvano Putra Sasongko",
            "Emir Fatih Alfarizqi",
            "Galaxia Bintang Damarlangit",
            "Ganesha Malika Al Hakim",
            "Hikam Zayd Gafi",
            "Ibrahim Al Muzzammil Nor",
            "Inara Putri Vindra",
            "Khaira Afia Yumna",
            "Khalisa Fernanda",
            "Kinara Latisha Sakhi",
            "Labib Haider Hilaby",
            "Muhammad Al Fatih",
            "Muhammad Kaysan Bara Alghazzi",
            "Muhammad Maghali Haidirrahman",
            "Muhammad Tsaqif Bukhori Sulistyo",
            "Rezvan Virgil Al-Khawarizmi Surianto",
            "Senja Anjani Putri",
            "Shaquille Arrayan Rosasona",
            "Tabina Azkiya Khairani"
        ],
        "1A": [
            "Abimana Praga Aksara",
            "Abinaya Keano Parasyad",
            "Ahmad Haidar Ali Darmawan",
            "Aiyra Al Lathiif",
            "Alira Attahiyya Albiruni",
            "Almeer Tsabtaqi Haaziq",
            "Areta Nirankara Suryadi",
            "Athmar Mahathir Hidayat",
            "Aurozalea Kaina Isar",
            "Clarish Nafeesa Satrya",
            "Clemira Manha Kalila",
            "Enzo Melviano Giel",
            "Gwen Callista Adreena",
            "Kalandra Xaquille Calief Rinaldhi",
            "Kalluna Kamidya Iskandar",
            "Kasyafani Fatih Alkarim",
            "Kavin Aulian Luthfi",
            "Lafizia Randika Fallah",
            "Lavina Noushin Boerhan",
            "Laylanafasya Anakahdin",
            "Muhammad Radeya Shakti Irdiansyah",
            "Muhammad Zayn Alhanan",
            "Namira Gya Falisha",
            "Naufal Zavian Alfarisqy",
            "Raffasya Ghaniy Wibowo",
            "Zhafran Tama Pranoto"
        ],
        "5A": [
            "Afina Syakila Ramadhani",
            "Ahmad Rayyan Adam",
            "Akhtar Samir Al - Arkan Erwanto",
            "Alexa Cotrunnada Classicamadrid",
            "Chanpilar Triaz Putra",
            "Cinta Putrianza Prasetya",
            "Fabian Malik Khalfani",
            "Humaira Shidqia Aqilah Syanandra",
            "Kaneishia Kinandari Parinduri",
            "Mahameru Arka Pratista",
            "Mikail Arnesta",
            "Muhammad Najwan Mahawira Dhyaulhaq",
            "Muhammad Viggo Lateef Sulistyo",
            "Muhammad Zain Nabeel",
            "Rafazka Hafizh Muzakki Zulraj",
            "Safeya Aisyah Azkadina",
            "Shara Dzakiya Adinda Setiawan",
            "Siti Sylvia Arif",
            "Velocette Charlotte Syahkilla Subekti"
        ],
        "4B": [
            "Abudzar Alghifari Abshar",
            "Al Neevan Faustin",
            "Alesha Aulia Maqdis",
            "Almira Bebbie Adrian",
            "Almira Khaliluna Yasmin Syarif",
            "Aryandaru Wiranandra Wibisono",
            "Fabian Kamil Atalla",
            "Ghatan Atharazka Pramudya",
            "Khaliluna Andara Putri",
            "Khayra Azeeqa Syabania",
            "Muhammad Zayd Alfarisi",
            "Naila Azka Ramadhani",
            "Rashya Arkhan Wiratama",
            "Reynand Alfandy Susilo",
            "Sabiya Qori Almahyra",
            "Tanisha Adreena",
            "Zia Aurora Putrianza Prasetya"
        ],
        "5C": [],
        "2C": [
            "Abizar Ali Asfarry",
            "Adheera Azskara Wardhana",
            "Alifiandra Hadid Athariz",
            "Aurora Oktafiq Wisyasunda",
            "Binar Dahayu Keshwari",
            "Clemira Zakiyyah Adinti",
            "Dheandra Abrianna Jasmine",
            "Emiryl Rumi Adisyam",
            "Evren Armaghan Devasa",
            "Fatimah Tazkia Shahab",
            "Hasna Azkadina",
            "Jasmine Marissa Madani",
            "Kamala Aisha Libertian",
            "Khalifa Atthariz Gunawan",
            "Kiyandra Kamania Athaya Bhumi",
            "Muhamad Althaf Keanu Aditya",
            "Muhammad Andrusha Keenandra Abalardi",
            "Muhammad Hafiz Al Qarni",
            "Naura Edelweis Mounira",
            "Nayazka Raqila Darmawan",
            "Parisya Ariella Taruni Megananda",
            "Shakeel Alhanan Ramadhan",
            "Shaqueena Shezan Nalendra",
            "Shena Arsyanarendra Setiyawan"
        ],
        "4A": [
            "Adreena Malika Aprilia",
            "Anindya Putri Abimanyu",
            "Arshen Hilmi Alfatih",
            "Arzetu Zea Almaira Pratama",
            "Genta Pratama Putra",
            "Gibran Maheswara Putra",
            "Hamizan Karim Leksono",
            "Inara Shaleha Aisyahyara",
            "Jordana Yanaiza Manika",
            "Kamandaru Kurniadi",
            "Karla Dzakirah Sulistyo",
            "Lovelia Azzahra Firmansyah",
            "Muhammad Zain Habibie",
            "Raden Ali Syafi Rachdiansyah",
            "Raden Maheswari Tsurayya Kaysi Fajjriani",
            "Reynard Dzikri Suryowibowo",
            "Toby Pradipta Darmawan",
            "Viola Rafanda Almeera Furqani"
        ],
        "1B": [
            "Akleema Meysharuna Kinara",
            "Aldebaran Maliq Pramudya",
            "Almahyra Nafeeza Wiramsyah",
            "Alvarendra Oxy Pradipta",
            "Alzio Zavier Murod",
            "Athar Rashya Darmawan",
            "Atila Lautan Arrahman Dinata",
            "Cattaleya Kiandra Dian",
            "Edzard Zanki Ramadhan",
            "Elok Enggar Sabda Lukito",
            "Farrah Medina Nurfitri",
            "Haikal Pradipta Nishad Kurnia",
            "Hana Anasera Shezan",
            "Jeshan Batsya Rahman",
            "Kayrra Rachman",
            "Khalid Zulfiqar Mahavira",
            "Khanza Shanum Azzahra",
            "Muhammad Agira Hamizan",
            "Muhammad Kalandra Arrayan",
            "Muhammad Ryuga Prahasta",
            "Nadir Ramadanish Alfarizy",
            "Nafeesha Saila Qisty",
            "Raffasya Aufar Rizky",
            "Rakay Djiwa Andiryanto",
            "Ramadhan Arriza Raharjo",
            "Widhinakara Warashika Wiraprasastha"
        ],
        "3C": [],
        "6C": [],
        "6B": [],
        "4C": [],
        "3A": [
            "Adlan Gyanendra Iskandar",
            "Alejandro Fariq Ash-Shabir",
            "Arka Ibrahim Abisatya",
            "Arshad Shafiulla Shakeel",
            "Azwidadari Alimah Sakanti",
            "Benami Abhinav Granada",
            "Bhaskoro Bilal Pradana",
            "Bima Nattaradja Putra Caesar",
            "Devara Abhirama",
            "Elmeera Vidiar Khaireen",
            "Faradina Ameera Putri",
            "Ghaniya Alikah Riadhy",
            "Kafiya Hannun Nisa",
            "Khayra Anindita Humaira Narayana",
            "Lashira Alula Azkadina",
            "Misykah Ainur Shaqeena",
            "Muhammad Ghalib Al Ghazy",
            "Muhammad Nouval Sabian Hermansyah",
            "Noureen Falisha Natashary",
            "Reiga Jalu Rainata",
            "Shafira Azzahra",
            "Shaqueena Almahyra Shanum",
            "Sutan Ashiiran Fath",
            "Tivanka Azkia Almahyra"
        ]
    };

    // --- DOM Elements ---
    const classGrid = document.getElementById('classGrid');
    const studentTableBody = document.getElementById('studentTableBody');
    const activeClassTitle = document.getElementById('activeClassTitle');
    const totalStudentsCount = document.getElementById('totalStudentsCount');
    const searchInput = document.getElementById('searchInput');
    const emptyState = document.getElementById('emptyState');
    const liveClock = document.getElementById('clockTime');

    // Announcement Banner Elements
    const announcementBanner = document.getElementById('announcementBanner');
    const announceStatusTag = document.getElementById('announceStatusTag');
    const announceRepeatBadge = document.getElementById('announceRepeatBadge');
    const announceStudentName = document.getElementById('announceStudentName');
    const announceClassName = document.getElementById('announceClassName');
    const announceTime = document.getElementById('announceTime');
    const delayCountdownBar = document.getElementById('delayCountdownBar');
    const delayProgressFill = document.getElementById('delayProgressFill');
    const delayText = document.getElementById('delayText');
    const btnRepeatCall = document.getElementById('btnRepeatCall');
    const btnSkipCurrentCall = document.getElementById('btnSkipCurrentCall');

    // Queue Section Elements
    const queueList = document.getElementById('queueList');
    const emptyQueueState = document.getElementById('emptyQueueState');
    const queueCountBadge = document.getElementById('queueCountBadge');
    const btnTogglePauseQueue = document.getElementById('btnTogglePauseQueue');
    const iconPauseQueue = document.getElementById('iconPauseQueue');
    const textPauseQueue = document.getElementById('textPauseQueue');
    const btnClearQueue = document.getElementById('btnClearQueue');

    // Class Students Selection Popup Elements
    const classStudentsModal = document.getElementById('classStudentsModal');
    const btnCloseClassStudentsModal = document.getElementById('btnCloseClassStudentsModal');
    const classModalTitle = document.getElementById('classModalTitle');
    const classModalSearchInput = document.getElementById('classModalSearchInput');
    const classModalStudentsGrid = document.getElementById('classModalStudentsGrid');
    const classModalEmptyState = document.getElementById('classModalEmptyState');
    
    // History Elements
    const historyModal = document.getElementById('historyModal');
    const btnOpenHistory = document.getElementById('btnOpenHistory');
    const btnCloseHistoryModal = document.getElementById('btnCloseHistoryModal');
    const historyTableBody = document.getElementById('historyTableBody');
    const historyEmptyState = document.getElementById('historyEmptyState');

    // Telegram Elements
    const btnToggleTelegramConfig = document.getElementById('btnToggleTelegramConfig');
    const telegramConfigPanel = document.getElementById('telegramConfigPanel');
    const telegramBotToken = document.getElementById('telegramBotToken');
    const telegramChatId = document.getElementById('telegramChatId');
    const telegramAutoSend = document.getElementById('telegramAutoSend');
    const btnSaveTelegramConfig = document.getElementById('btnSaveTelegramConfig');
    const btnTestTelegram = document.getElementById('btnTestTelegram');

    const TELEGRAM_STORAGE_KEY = 'pemanggil_siswa_telegram_config';
    const classModalStudentCount = document.getElementById('classModalStudentCount');
    const btnAddAllClassToQueue = document.getElementById('btnAddAllClassToQueue');
    const btnOpenClassModal = document.getElementById('btnOpenClassModal');
    const btnRefreshClass = document.getElementById('btnRefreshClass');

    // Admin Elements
    const btnOpenAdminLogin = document.getElementById('btnOpenAdminLogin');
    const loginModal = document.getElementById('loginModal');
    const btnCloseLoginModal = document.getElementById('btnCloseLoginModal');
    const loginForm = document.getElementById('loginForm');
    const adminPasswordInput = document.getElementById('adminPassword');
    const loginError = document.getElementById('loginError');

    const adminDashboardModal = document.getElementById('adminDashboardModal');
    const btnCloseAdminModal = document.getElementById('btnCloseAdminModal');
    const btnLogoutAdmin = document.getElementById('btnLogoutAdmin');
    const adminClassSelect = document.getElementById('adminClassSelect');
    const adminStudentTableBody = document.getElementById('adminStudentTableBody');
    const adminClassStudentCount = document.getElementById('adminClassStudentCount');

    // Admin Forms & Tabs
    const addSingleForm = document.getElementById('addSingleForm');
    const singleStudentName = document.getElementById('singleStudentName');
    const addBatchForm = document.getElementById('addBatchForm');
    const batchStudentNames = document.getElementById('batchStudentNames');
    const btnClearClassData = document.getElementById('btnClearClassData');

    // Edit Modal Elements
    const editModal = document.getElementById('editModal');
    const btnCloseEditModal = document.getElementById('btnCloseEditModal');
    const editStudentForm = document.getElementById('editStudentForm');
    const editStudentId = document.getElementById('editStudentId');
    const editStudentClass = document.getElementById('editStudentClass');
    const editStudentName = document.getElementById('editStudentName');

    // --- Firebase Configuration & Firestore Setup ---
    const firebaseConfig = {
      apiKey: "AIzaSyCe3wwUB88mfo15xhEIGin86x3PZYWNBmo",
      authDomain: "sdpi-bee96.firebaseapp.com",
      projectId: "sdpi-bee96",
      storageBucket: "sdpi-bee96.firebasestorage.app",
      messagingSenderId: "126328001169",
      appId: "1:126328001169:web:5ebe479f7196cc2cf8a530",
      measurementId: "G-3DNBER5G3W"
    };

    let db = null;
    let isFirebaseOnline = false;
    let localHistoryState = [];
    let isAudioModeActive = true; // True for CPU Speaker, false for HP Satpam

    // Header Elements
    const firebaseStatusBadge = document.getElementById('firebaseStatusBadge');
    const firebaseStatusText = document.getElementById('firebaseStatusText');
    const btnToggleAudioMode = document.getElementById('btnToggleAudioMode');
    const iconAudioMode = document.getElementById('iconAudioMode');
    const textAudioMode = document.getElementById('textAudioMode');
    let isAudioUnlocked = false;

    function playChimeSound() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            if (ctx.state === 'suspended') ctx.resume();

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
            osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
            gain.gain.setValueAtTime(0.12, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.4);
        } catch (e) {
            console.warn("Chime sound error:", e);
        }
    }

    function unlockChromeAudio() {
        if (isAudioUnlocked) return;
        isAudioUnlocked = true;

        try {
            if ('speechSynthesis' in window) {
                if (window.speechSynthesis.paused) {
                    window.speechSynthesis.resume();
                }
            }
        } catch (e) {
            console.warn("Speech API resume error:", e);
        }
    }

    // --- Initialization ---
    function init() {
        initSpeechVoices();
        initFirebase();
        loadData();
        loadQueueData();
        startClock();
        renderClassGrid();
        renderAdminClassSelect();
        renderQueueList();
        renderStudentTable();

        setupEventListeners();

        // Resume queue processing if audio mode is active and there are waiting items
        if (isAudioModeActive && callQueue.some(item => item.status === 'waiting' || item.status === 'calling')) {
            triggerQueueProcessing();
        }
    }

    const socket = (typeof io !== 'undefined') ? io() : null;

    if (socket) {
        socket.on('initialQueue', (q) => {
            // Only use Socket.io data if Firebase is offline
            if (!isFirebaseOnline && callQueue.length === 0) {
                callQueue = q;
                renderQueueList();
            }
        });
        socket.on('queueUpdate', (q) => {
            // Only use Socket.io data if Firebase is offline
            if (!isFirebaseOnline) {
                callQueue = q;
                renderQueueList();
                if (isAudioModeActive) triggerQueueProcessing();
            }
        });
    }

    function initFirebase() {
        try {
            if (typeof firebase !== 'undefined') {
                // Firebase Hosting injects firebaseConfig through /__/firebase/init.js.
                // Local Electron loads from file://, so initialize the same project explicitly.
                if (!firebase.apps || firebase.apps.length === 0) {
                    firebase.initializeApp(firebaseConfig);
                }
                db = firebase.firestore();

                // Disable Firestore offline cache to always get fresh data
                try {
                    db.settings({ experimentalForceLongPolling: true });
                } catch (settingsErr) {
                    console.warn("Firestore settings warning:", settingsErr);
                }

                isFirebaseOnline = true;
                if (firebaseStatusBadge) {
                    firebaseStatusBadge.className = 'firebase-status-badge online';
                    if (firebaseStatusText) firebaseStatusText.textContent = 'Online (Firebase)';
                }
                console.log("Firebase is ONLINE");

                // Clear Firestore cache on init to prevent stale data
                try {
                    db.clearPersistence().catch(() => {});
                } catch (e) { /* ignore if not supported */ }

                fetchFirebaseQueue();
                fetchHistoryOnLoad();
                // listenToFirebaseStudents(); // DISABLED to save 95% Firebase quota (Spark Plan). Students loaded from local data.json
            } else {
                console.warn("Firebase SDK not found, falling back to Local Offline Mode");
                setFirebaseOfflineUI();
            }
        } catch (e) {
            console.error("Firebase init error:", e);
            setFirebaseOfflineUI();
        }
    }

    function setFirebaseOfflineUI() {
        isFirebaseOnline = false;
        if (firebaseStatusBadge) {
            firebaseStatusBadge.className = 'firebase-status-badge';
            if (firebaseStatusText) firebaseStatusText.textContent = 'Lokal (Offline)';
        }
    }

    // --- Realtime Network Status Listeners ---
    window.addEventListener('offline', () => {
        if (firebaseStatusBadge) {
            firebaseStatusBadge.className = 'firebase-status-badge';
            if (firebaseStatusText) firebaseStatusText.textContent = 'Lokal (Offline)';
        }
    });

    window.addEventListener('online', () => {
        // Only set back to green if Firebase SDK was successfully initialized initially
        if (firebaseStatusBadge && isFirebaseOnline) {
            firebaseStatusBadge.className = 'firebase-status-badge online';
            if (firebaseStatusText) firebaseStatusText.textContent = 'Online (Firebase)';
        }
    });

    let unsubscribeQueue = null;
    function fetchFirebaseQueue() {
        if (!isFirebaseOnline || !db) return;
        try {
            if (unsubscribeQueue) unsubscribeQueue();
            unsubscribeQueue = db.collection('callQueue').onSnapshot(snapshot => {
                const remoteItems = [];
                snapshot.forEach(doc => {
                    remoteItems.push({ queueId: doc.id, ...doc.data() });
                });
                remoteItems.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
                callQueue = remoteItems;
                saveQueueData();
                renderQueueList();
                renderClassModalGrid();
                renderStudentTable();
                if (isAudioModeActive) triggerQueueProcessing();
            }, err => console.error(err));
        } catch (err) {
            console.error(err);
        }
    }

    let unsubscribeStudents = null;
    function listenToFirebaseStudents() {
        if (!isFirebaseOnline || !db) return;
        try {
            if (unsubscribeStudents) unsubscribeStudents();
            unsubscribeStudents = db.collection('students').onSnapshot(snapshot => {
                // MIGRATION: If Firebase is empty, upload local data to Firebase
                if (snapshot.empty && studentsData && Object.keys(studentsData).length > 0) {
                    let hasLocalDataToUpload = false;
                    for (const cls of CLASSES) {
                        if (studentsData[cls] && studentsData[cls].length > 0) {
                            hasLocalDataToUpload = true;
                            studentsData[cls].forEach(st => {
                                const newStudent = {
                                    id: st.id,
                                    name: st.name,
                                    class: cls, // Ensure class is included
                                    status: st.status || 'waiting',
                                    lastCalledAt: st.lastCalledAt || null
                                };
                                db.collection('students').doc(st.id).set(newStudent).catch(e => console.error(e));
                            });
                        }
                    }
                    if (hasLocalDataToUpload) {
                        console.log("Migrating local students to Firebase...");
                        return; // Snapshot will re-trigger once data is uploaded
                    }
                }

                const newData = {};
                CLASSES.forEach(c => newData[c] = []);
                
                snapshot.forEach(doc => {
                    const student = doc.data();
                    const cls = student.class || student.className; 
                    if (cls && newData[cls]) {
                        newData[cls].push(student);
                    }
                });
                
                // Sort students by name alphabetically within each class
                CLASSES.forEach(cls => {
                    if (newData[cls]) {
                        newData[cls].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                    }
                });

                studentsData = newData;
                saveDataLocal();
                
                renderClassGrid();
                renderClassModalGrid();
                renderStudentTable();
                if (typeof adminStudentTableBody !== 'undefined' && typeof adminDashboardModal !== 'undefined' && adminDashboardModal && !adminDashboardModal.classList.contains('hidden')) {
                    renderAdminManageTable();
                }
            }, err => console.error("Firestore students snapshot error:", err));
        } catch (err) {
            console.error(err);
        }
    }

    async function fetchStudentsByClass(cls, forceRefresh = false) {
        // Since we are now using real-time listener (listenToFirebaseStudents), 
        // we don't need to fetch manually anymore when Firebase is online.
        if (isFirebaseOnline) return; 
        
        // Pagination / Caching: If we already have data and not forcing, skip.
        if (!forceRefresh && studentsData[cls] && studentsData[cls].length > 0) return;
    }

    // --- Data Persistence ---
    async function loadData() {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            try {
                studentsData = JSON.parse(stored);
                if (!studentsData || typeof studentsData !== 'object') {
                    await initDataFromJSON();
                }
            } catch (e) {
                console.error("Failed to parse storage", e);
                await initDataFromJSON();
            }
        } else {
            await initDataFromJSON();
        }
    }

    async function initDataFromJSON() {
        try {
            const response = await fetch('data.json');
            if (!response.ok) throw new Error("HTTP error " + response.status);
            const data = await response.json();
            const classFields = data.fields.classes.mapValue.fields;
            
            studentsData = {};
            CLASSES.forEach(cls => { studentsData[cls] = []; });
            
            for (const className in classFields) {
                const studentsArray = classFields[className].arrayValue.values || [];
                studentsData[className] = studentsArray.map(v => {
                    const fields = v.mapValue.fields;
                    return {
                        id: fields.id ? fields.id.stringValue : (Date.now().toString(36) + Math.random().toString(36).substr(2, 5)),
                        name: fields.name ? fields.name.stringValue : 'Unknown',
                        status: fields.status && fields.status.stringValue ? fields.status.stringValue : 'waiting',
                        lastCalledAt: fields.lastCalledAt && fields.lastCalledAt.stringValue ? fields.lastCalledAt.stringValue : null
                    };
                });
            }
            saveDataLocal();
            
            // Re-render
            renderClassGrid();
            renderAdminClassSelect();
            renderStudentTable();
            console.log("Successfully loaded local base data from data.json");
        } catch (error) {
            console.error("Failed to load data.json, falling back to SAMPLE_NAMES:", error);
            initDefaultData();
        }
    }

    function initDefaultData() {
        studentsData = {};
        CLASSES.forEach(cls => {
            if (SAMPLE_NAMES[cls]) {
                studentsData[cls] = SAMPLE_NAMES[cls].map((name, index) => ({
                    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5) + index,
                    name: name,
                    status: 'waiting',
                    lastCalledAt: null
                }));
            } else {
                studentsData[cls] = [];
            }
        });
        saveDataLocal();
        renderClassGrid();
        renderAdminClassSelect();
        renderStudentTable();
    }

    function saveData() {
        saveDataLocal();
    }

    function saveDataLocal() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(studentsData));
    }

    function loadQueueData() {
        const storedQueue = localStorage.getItem(QUEUE_STORAGE_KEY);
        if (storedQueue) {
            try {
                callQueue = JSON.parse(storedQueue);
                if (!Array.isArray(callQueue)) callQueue = [];
                // Reset stuck calling state to waiting on load
                callQueue.forEach(item => {
                    if (item.status === 'calling' || item.status === 'delay') {
                        item.status = 'waiting';
                        item.currentRepetition = 0;
                    }
                });
            } catch (e) {
                callQueue = [];
            }
        } else {
            callQueue = [];
        }
    }

    function saveQueueData() {
        localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(callQueue));
    }

    // --- Clock Engine (UTC+7 Asia/Jakarta WIB) ---
    async function clearAllHistory() {
        if (!isFirebaseOnline || !db) {
            // Offline: clear local
            if (localHistoryState.length > 0) {
                localHistoryState = [];
                renderMainHistoryUI();
                console.log('Riwayat lokal dibersihkan (tengah malam).');
            }
            return;
        }
        try {
            const snapshot = await db.collection('callHistory')
                .orderBy('timestamp', 'desc')
                .limit(450)
                .get();
            if (snapshot.empty) return;

            let batch = db.batch();
            let batchCount = 0;
            let deletedCount = 0;

            for (const doc of snapshot.docs) {
                batch.delete(doc.ref);
                batchCount++;
                deletedCount++;
                if (batchCount === 450) {
                    await batch.commit();
                    batch = db.batch();
                    batchCount = 0;
                }
            }

            if (batchCount > 0) await batch.commit();
            console.log(`Riwayat dibersihkan (tengah malam): ${deletedCount} item.`);
        } catch (err) {
            console.error("Error clearing history:", err);
        }
    }
    
        let unsubscribeHistory = null;
    function fetchHistoryOnLoad() {
        if (!db) return;
        try {
            if (unsubscribeHistory) unsubscribeHistory();
            unsubscribeHistory = db.collection('callHistory').orderBy('timestamp', 'desc').limit(50).onSnapshot(snapshot => {
                localHistoryState = [];
                snapshot.forEach(doc => localHistoryState.push({ id: doc.id, ...doc.data() }));
                renderMainHistoryUI();
            }, e => console.error(e));
        } catch(e) { console.error(e); }
    }

    function renderMainHistoryUI() {
        const mainList = document.getElementById('mainHistoryList');
        const emptyState = document.getElementById('emptyHistoryState');
        if (!mainList || !emptyState) return;

        emptyState.classList.add('hidden'); // Always hide the global empty state

        const grades = { '1': [], '2': [], '3': [], '4': [], '5': [], '6': [] };
        let hasLainnya = false;
        
        localHistoryState.forEach(h => {
            const grade = h.className ? h.className.charAt(0) : 'Lainnya';
            if (grades[grade]) {
                grades[grade].push(h);
            } else {
                if (!grades['Lainnya']) grades['Lainnya'] = [];
                grades['Lainnya'].push(h);
                hasLainnya = true;
            }
        });

        const keysToRender = ['1', '2', '3', '4', '5', '6'];
        if (hasLainnya) keysToRender.push('Lainnya');

        let htmlStr = '';
        keysToRender.forEach(gradeKey => {
            const items = grades[gradeKey];
            const title = gradeKey === 'Lainnya' ? 'Kelas Lainnya' : `Kelas ${gradeKey}`;
            
            htmlStr += `<div style="margin-top: 0px; margin-bottom: 10px; min-width: 250px;">
                <div style="font-weight: bold; color: #dc2626; padding-bottom: 8px; border-bottom: 2px solid #fee2e2; margin-bottom: 12px; font-size: 1.1rem; display: flex; align-items: center;">
                    <i class="fa-solid fa-users" style="color: #f87171; margin-right: 8px;"></i> ${title}
                </div>`;
            
            if (items.length === 0) {
                htmlStr += `<div style="text-align: center; color: #94a3b8; padding: 20px 0; font-size: 0.85rem; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px;">
                    Belum ada
                </div>`;
            } else {
                const subClasses = {};
                items.forEach(h => {
                    const sc = h.className || 'Lainnya';
                    if (!subClasses[sc]) subClasses[sc] = [];
                    subClasses[sc].push(h);
                });
                const sortedSubClasses = Object.keys(subClasses).sort();
                sortedSubClasses.forEach(sc => {
                    htmlStr += `<div style="font-weight: 700; color: #ef4444; font-size: 0.85rem; margin-top: 10px; margin-bottom: 6px; padding-bottom: 2px; border-bottom: 1px dashed #fca5a5;">Kelas ${sc}</div>`;
                    htmlStr += subClasses[sc].map(h => {
                        return `<div class="history-item" style="display: flex; justify-content: space-between; padding: 10px 12px; border: 1px solid #e2e8f0; align-items: center; background: white; border-radius: 6px; margin-bottom: 8px; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">
                            <div style="overflow: hidden;">
                                <div style="font-weight: 600; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${h.studentName}</div>
                                <div style="font-size: 0.75rem; color: #94a3b8; margin-top: 2px;"><i class="fa-regular fa-clock"></i> ${h.timeString}</div>
                            </div>
                            <div style="font-size: 0.75rem; background: #e0f2fe; color: #0284c7; padding: 3px 6px; border-radius: 4px; font-weight: 600; flex-shrink: 0; margin-left: 10px;">
                                <i class="fa-solid fa-check"></i>
                            </div>
                        </div>`;
                    }).join('');
                });
            }
            
            htmlStr += `</div>`;
        });

        mainList.innerHTML = htmlStr;
    }

    const btnManualClearHistory = document.getElementById('btnManualClearHistory');
    if (btnManualClearHistory) {
        btnManualClearHistory.addEventListener('click', () => {
            requireAdminAuth(async () => {
                if (!confirm('Hapus semua riwayat pemanggilan?')) return;
                if (!db || !isFirebaseOnline) {
                    localHistoryState = [];
                    renderMainHistoryUI();
                    alert('Riwayat lokal dibersihkan.');
                    return;
                }
                try {
                    const snapshot = await db.collection('callHistory').get();
                    for (let i = 0; i < snapshot.docs.length; i += 450) {
                        const batch = db.batch();
                        snapshot.docs.slice(i, i + 450).forEach(doc => batch.delete(doc.ref));
                        await batch.commit();
                    }
                    localHistoryState = [];
                    renderMainHistoryUI();
                    alert(`Riwayat berhasil dibersihkan (${snapshot.size} item).`);
                } catch(e) {
                    console.error('Clear history error:', e);
                    alert(`Gagal menghapus riwayat: ${e.message || e}`);
                }
            });
        });
    }

    // ========== TELEGRAM BOT INTEGRATION ==========

    // Keep credentials out of the distributed frontend. Configure Telegram via the UI if needed.
    const TELEGRAM_DEFAULT_CONFIG = {
        botToken: '',
        chatId: '',
        autoSend: false
    };

    function getTelegramConfig() {
        try {
            const raw = localStorage.getItem(TELEGRAM_STORAGE_KEY);
            if (raw) {
                const saved = JSON.parse(raw);
                // Merge with defaults (so new fields get default values)
                return { ...TELEGRAM_DEFAULT_CONFIG, ...saved };
            }
            return { ...TELEGRAM_DEFAULT_CONFIG };
        } catch (e) { return { ...TELEGRAM_DEFAULT_CONFIG }; }
    }

    function saveTelegramConfig(config) {
        localStorage.setItem(TELEGRAM_STORAGE_KEY, JSON.stringify(config));
    }

    function loadTelegramConfigToForm() {
        const cfg = getTelegramConfig();
        if (telegramBotToken) telegramBotToken.value = cfg.botToken || '';
        if (telegramChatId) telegramChatId.value = cfg.chatId || '';
        if (telegramAutoSend) telegramAutoSend.checked = cfg.autoSend || false;
    }

    // Auto-send: kirim langsung setiap ada panggilan
    let autoSendPending = false;
    function scheduleAutoSendToTelegram() {
        const cfg = getTelegramConfig();
        if (!cfg.botToken || !cfg.chatId) return;
        if (autoSendPending) return;
        if (!localHistoryState || localHistoryState.length === 0) return;

        autoSendPending = true;
        sendToTelegram(localHistoryState, true).then(success => {
            if (success) console.log('Auto-send OK');
            else console.error('Auto-send failed');
            autoSendPending = false;
        }).catch(e => {
            console.error('Auto-send error:', e);
            autoSendPending = false;
        });
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text || '';
        return div.innerHTML;
    }

    function formatHistoryForTelegram(historyItems) {
        if (!historyItems || historyItems.length === 0) return null;

        const now = new Date();
        const dateStr = now.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        const timeStr = getJakartaTimeString();

        // Group by class
        const groups = {};
        historyItems.forEach(h => {
            const cls = h.className || 'Lainnya';
            if (!groups[cls]) groups[cls] = [];
            groups[cls].push(h);
        });

        const sortedClasses = Object.keys(groups).sort();
        let totalCount = historyItems.length;

        let msg = `<b>📋 RIWAYAT PEMANGGILAN SISWA</b>\n`;
        msg += `📅 ${escapeHtml(dateStr)}\n`;
        msg += `🕐 Sampai pukul: ${escapeHtml(timeStr)} WIB\n`;
        msg += `📊 Total dipanggil: <b>${totalCount}</b> siswa\n`;
        msg += `\n────────────────────────\n`;

        sortedClasses.forEach(cls => {
            const items = groups[cls];
            msg += `\n📌 <b>Kelas ${escapeHtml(cls)}</b> (${items.length} siswa)\n`;
            items.forEach((h, i) => {
                msg += `  ${i + 1}. ${escapeHtml(h.studentName)} — ${escapeHtml(h.timeString)}\n`;
            });
        });

        msg += `\n────────────────────────\n`;
        msg += `🏫 <i>SD Priangan Istiqamah</i>`;

        return msg;
    }

    function parseChatIds(chatIdStr) {
        if (!chatIdStr) return [];
        // Support comma, newline, or semicolon as separator
        return chatIdStr
            .split(/[,\n;]+/)
            .map(s => s.trim())
            .filter(s => s.length > 0);
    }

    async function sendToSingleChat(botToken, chatId, msg, silent = true) {
        const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: msg,
                    parse_mode: 'HTML',
                    disable_web_page_preview: true
                })
            });
            const result = await response.json();
            if (!result.ok) {
                console.error(`Telegram API error for chat ${chatId}:`, result);
                return { chatId, success: false, error: result.description || 'Unknown error' };
            }
            return { chatId, success: true };
        } catch (err) {
            console.error(`Telegram send error for chat ${chatId}:`, err);
            return { chatId, success: false, error: 'Connection failed' };
        }
    }

    async function sendToTelegram(historyItems, silent = false) {
        const cfg = getTelegramConfig();
        if (!cfg.botToken || !cfg.chatId) {
            if (!silent) alert('⚠️ Konfigurasi Telegram belum diatur. Klik tombol gear untuk mengatur Bot Token & Chat ID.');
            return false;
        }

        const msg = formatHistoryForTelegram(historyItems);
        if (!msg) {
            if (!silent) alert('⚠️ Tidak ada riwayat untuk dikirim.');
            return false;
        }

        const chatIds = parseChatIds(cfg.chatId);
        if (chatIds.length === 0) {
            if (!silent) alert('⚠️ Chat ID tidak valid.');
            return false;
        }

        // Send to all chat IDs in parallel
        const results = await Promise.all(
            chatIds.map(cid => sendToSingleChat(cfg.botToken, cid, msg))
        );

        const failed = results.filter(r => !r.success);
        const succeeded = results.filter(r => r.success);

        console.log(`Telegram: ${succeeded.length} OK, ${failed.length} gagal`);
        if (failed.length > 0 && !silent) {
            const failedIds = failed.map(f => `${f.chatId}: ${f.error}`).join('\n');
            alert(`⚠️ Sebagian gagal terkirim:\n${succeeded.length} berhasil, ${failed.length} gagal\n\nGagal:\n${failedIds}`);
        }

        return succeeded.length > 0;
    }

    // --- REALTIME QUEUE SYNC VIA TELEGRAM ---
    let queueSyncPending = false;
    function sendQueueStatusToTelegram() {
        const cfg = getTelegramConfig();
        if (!cfg.botToken || !cfg.chatId) return;
        if (queueSyncPending) return;

        queueSyncPending = true;
        
        const activeItems = callQueue.filter(q => q.status !== 'completed');
        const now = getJakartaTimeString(false);
        
        let msg = `<b>📋 ANTRIAN REAL-TIME</b>\n`;
        msg += `🕐 ${now} WIB\n`;
        msg += `📊 ${activeItems.length} siswa dalam antrian\n`;
        msg += `\n────────────────────────\n`;
        
        if (activeItems.length === 0) {
            msg += `\n✅ <i>Antrian kosong</i>\n`;
        } else {
            activeItems.forEach((item, i) => {
                let statusIcon = '⏳';
                if (item.status === 'calling') statusIcon = '🔊';
                else if (item.status === 'delay') statusIcon = '⏸️';
                
                msg += `${i + 1}. ${statusIcon} <b>${escapeHtml(item.studentName)}</b> - Kelas ${item.className}\n`;
            });
        }
        
        msg += `\n────────────────────────\n`;
        msg += `🏫 <i>SD Priangan Istiqamah</i>`;

        const chatIds = parseChatIds(cfg.chatId);
        Promise.all(chatIds.map(cid => sendToSingleChat(cfg.botToken, cid, msg, true)))
            .finally(() => { queueSyncPending = false; });
    }

    // Event: Toggle Telegram Config panel (admin only)
    if (btnToggleTelegramConfig) {
        btnToggleTelegramConfig.addEventListener('click', () => {
            requireAdminAuth(() => {
                dismissAudioOverlay();
                loadTelegramConfigToForm();
                if (telegramConfigPanel) {
                    telegramConfigPanel.classList.toggle('hidden');
                    if (!telegramConfigPanel.classList.contains('hidden')) {
                        setTimeout(() => {
                            if (telegramBotToken) telegramBotToken.focus();
                        }, 100);
                    }
                }
            });
        });
    }

    // Event: Save Telegram Config
    if (btnSaveTelegramConfig) {
        btnSaveTelegramConfig.addEventListener('click', () => {
            const config = {
                botToken: telegramBotToken.value.trim(),
                chatId: telegramChatId.value.trim(),
                autoSend: telegramAutoSend.checked
            };
            saveTelegramConfig(config);
            alert('✅ Konfigurasi Telegram disimpan!');
        });
    }

    // Event: Test Telegram
    if (btnTestTelegram) {
        btnTestTelegram.addEventListener('click', async () => {
            const tempConfig = {
                botToken: telegramBotToken.value.trim(),
                chatId: telegramChatId.value.trim()
            };
            if (!tempConfig.botToken || !tempConfig.chatId) {
                alert('⚠️ Isi Bot Token dan Chat ID terlebih dahulu.');
                return;
            }
            // Save temp config first
            saveTelegramConfig({ ...tempConfig, autoSend: telegramAutoSend.checked });

            btnTestTelegram.disabled = true;
            const origHTML = btnTestTelegram.innerHTML;
            btnTestTelegram.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Tes...';

            const testMsg = `<b>🧪 TEST PESAN</b>\n\n✅ Bot Telegram berhasil terhubung!\n📅 ${new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })}\n🕐 ${getJakartaTimeString()} WIB\n\n🏫 <i>SD Priangan Istiqamah</i>`;

            const chatIds = parseChatIds(tempConfig.chatId);
            const results = await Promise.all(
                chatIds.map(cid => sendToSingleChat(tempConfig.botToken, cid, testMsg))
            );

            const failed = results.filter(r => !r.success);
            const succeeded = results.filter(r => r.success);

            if (failed.length === 0) {
                alert(`✅ Tes berhasil! Pesan terkirim ke ${succeeded.length} chat ID.`);
            } else {
                const failedInfo = failed.map(f => `${f.chatId}: ${f.error}`).join('\n');
                alert(`⚠️ ${succeeded.length} berhasil, ${failed.length} gagal.\n\nGagal:\n${failedInfo}`);
            }

            btnTestTelegram.disabled = false;
            btnTestTelegram.innerHTML = origHTML;
        });
    }

    async function renderHistory() {
        if (!historyTableBody) return;
        historyTableBody.innerHTML = '<tr><td colspan="4" class="text-center"><i class="fa-solid fa-spinner fa-spin"></i> Memuat riwayat...</td></tr>';
        
        if (!isFirebaseOnline || !db) {
            historyTableBody.innerHTML = '';
            if (historyEmptyState) historyEmptyState.classList.remove('hidden');
            return;
        }
        
        try {
            const snapshot = await db.collection('callHistory')
                .orderBy('timestamp', 'desc')
                .limit(100)
                .get();
                
            historyTableBody.innerHTML = '';
            if (snapshot.empty) {
                if (historyEmptyState) historyEmptyState.classList.remove('hidden');
                return;
            } else {
                if (historyEmptyState) historyEmptyState.classList.add('hidden');
            }
            
            let no = 1;
            snapshot.forEach(doc => {
                const data = doc.data();
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${no++}</td>
                    <td>${data.timeString}</td>
                    <td>${escapeHtml(data.studentName)}</td>
                    <td>Kelas ${data.className}</td>
                `;
                historyTableBody.appendChild(tr);
            });
        } catch (err) {
            console.error("Error fetching history:", err);
            historyTableBody.innerHTML = '<tr><td colspan="4" class="text-center text-danger">Gagal memuat riwayat.</td></tr>';
        }
    }

    function getJakartaTimeString(includeSeconds = false) {
        return new Date().toLocaleTimeString('id-ID', {
            timeZone: 'Asia/Jakarta',
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            ...(includeSeconds ? { second: '2-digit' } : {})
        }).replace(/\./g, ':');
    }

    const HISTORY_CLEAR_DATE_KEY = 'pemanggil_siswa_last_clear_date';
    function startClock() {
        function updateTime() {
            const timeStr = getJakartaTimeString(true);
            if (liveClock) liveClock.textContent = `${timeStr} WIB`;

            // Clear history setiap ganti hari (cek setiap 10 detik)
            const todayStr = new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' });
            const lastClear = localStorage.getItem(HISTORY_CLEAR_DATE_KEY);
            if (lastClear !== todayStr) {
                localStorage.setItem(HISTORY_CLEAR_DATE_KEY, todayStr);
                clearAllHistory();
                console.log('🕛 Ganti hari — riwayat otomatis dibersihkan.');
            }
        }
        updateTime();
        setInterval(updateTime, 1000);
    }

    // --- Render Class Buttons & Open Modal on Click ---
    function renderClassGrid() {
        if (!classGrid) return;
        classGrid.innerHTML = '';
        CLASSES.forEach(cls => {
            const count = (studentsData && studentsData[cls]) ? studentsData[cls].length : 0;
            const btn = document.createElement('button');
            btn.className = `btn-class ${cls === currentSelectedClass ? 'active' : ''}`;
            btn.dataset.class = cls;
            btn.innerHTML = `
                Kelas ${cls}
                ${count > 0 ? `<span class="count-badge">${count}</span>` : ''}
            `;
            
            btn.addEventListener('click', () => {
                currentSelectedClass = cls;
                renderClassGrid();
                renderStudentTable();
                openClassStudentsModal(cls);
            });
            
            classGrid.appendChild(btn);
        });
    }

    function renderAdminClassSelect() {
        if (!adminClassSelect) return;
        adminClassSelect.innerHTML = '';
        CLASSES.forEach(cls => {
            const option = document.createElement('option');
            option.value = cls;
            option.textContent = `Kelas ${cls} (${(studentsData && studentsData[cls]) ? studentsData[cls].length : 0} Siswa)`;
            if (cls === currentSelectedClass) option.selected = true;
            adminClassSelect.appendChild(option);
        });
    }

    // --- Class Students Modal (Popup) ---
    function openClassStudentsModal(cls) {
        currentSelectedClass = cls;
        classModalTitle.textContent = `Pilih Siswa Kelas ${cls}`;
        classModalSearchInput.value = '';
        classStudentsModal.classList.remove('hidden');
        renderClassModalGrid();
        
        fetchStudentsByClass(cls);
    }

    function renderClassModalGrid() {
        const cls = currentSelectedClass;
        const list = studentsData[cls] || [];
        const query = classModalSearchInput.value.toLowerCase().trim();
        const filtered = list.filter(s => s.name.toLowerCase().includes(query));

        classModalStudentCount.textContent = `Total: ${filtered.length} Siswa`;
        classModalStudentsGrid.innerHTML = '';

        if (filtered.length === 0) {
            classModalEmptyState.classList.remove('hidden');
            return;
        } else {
            classModalEmptyState.classList.add('hidden');
        }

        filtered.forEach(student => {
            // Check if student is already in queue
            const inQueueItem = callQueue.find(q => q.studentId === student.id && (q.status === 'waiting' || q.status === 'calling' || q.status === 'delay'));

            const card = document.createElement('div');
            card.className = `class-student-card ${inQueueItem ? 'in-queue' : ''}`;

            let actionButtonHtml = '';
            if (inQueueItem) {
                actionButtonHtml = `<button class="btn-card-add added" disabled><i class="fa-solid fa-check"></i> Dalam Antrian</button>`;
            } else {
                actionButtonHtml = `<button class="btn-card-add"><i class="fa-solid fa-plus"></i> Antrikan</button>`;
            }

            card.innerHTML = `
                <div class="card-student-info">
                    <span class="card-student-name">${escapeHtml(student.name)}</span>
                    <span class="card-student-class">Kelas ${cls}</span>
                </div>
                ${actionButtonHtml}
            `;

            if (!inQueueItem) {
                card.addEventListener('click', () => {
                    addToQueue(student, cls);
                    renderClassModalGrid();
                });
            }

            classModalStudentsGrid.appendChild(card);
        });
    }

    function updateQueueStatusInFirestore(queueId, status, currentRepetition = 0) {
        if (isFirebaseOnline && db && queueId) {
            db.collection('callQueue').doc(queueId).update({
                status: status,
                currentRepetition: currentRepetition
            }).catch(err => console.warn("Firestore update error:", err));
        }
    }

    // --- Queue System Logic ---
    function addToQueue(student, className) {
        // Check duplicate active queue item
        const existing = callQueue.find(q => q.studentId === student.id && (q.status === 'waiting' || q.status === 'calling' || q.status === 'delay'));
        if (existing) {
            alert(`${student.name} sudah ada dalam daftar antrian!`);
            return;
        }

        const queueId = 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
        const queueItem = {
            queueId: queueId,
            studentId: student.id,
            studentName: student.name,
            className: className,
            status: 'waiting', // 'waiting' | 'calling' | 'delay' | 'completed'
            currentRepetition: 0,
            addedAt: `${getJakartaTimeString(false)} WIB`,
            createdAt: Date.now()
        };

        if (isFirebaseOnline && db) {
            // Firebase-first: write to Firestore, onSnapshot will update callQueue automatically
            db.collection('callQueue').doc(queueId).set(queueItem)
                .catch(err => console.error("Firestore add error:", err));
        } else {
            // Offline fallback: update local array directly
            callQueue.push(queueItem);
            saveQueueData();
            renderQueueList();
            renderStudentTable();
            if (isAudioModeActive) triggerQueueProcessing();
            if (socket) socket.emit('addQueue', queueItem);
        }
        
        sendQueueStatusToTelegram();
    }

    function addAllClassToQueue(cls) {
        const list = studentsData[cls] || [];
        let addedCount = 0;

        if (isFirebaseOnline && db) {
            const batch = db.batch();
            list.forEach(student => {
                const existing = callQueue.find(q => q.studentId === student.id && (q.status === 'waiting' || q.status === 'calling' || q.status === 'delay'));
                if (!existing) {
                    const queueId = 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5) + addedCount;
                    const docRef = db.collection('callQueue').doc(queueId);
                    batch.set(docRef, {
                        queueId: queueId,
                        studentId: student.id,
                        studentName: student.name,
                        className: cls,
                        status: 'waiting',
                        currentRepetition: 0,
                        addedAt: `${getJakartaTimeString(false)} WIB`,
                        createdAt: Date.now() + addedCount
                    });
                    addedCount++;
                }
            });

            if (addedCount > 0) {
                batch.commit().catch(err => console.error("Batch add error:", err));
            } else {
                alert(`Semua siswa kelas ${cls} sudah berada dalam antrian.`);
            }
        } else {
            list.forEach(student => {
                const existing = callQueue.find(q => q.studentId === student.id && (q.status === 'waiting' || q.status === 'calling' || q.status === 'delay'));
                if (!existing) {
                    callQueue.push({
                        queueId: 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5) + addedCount,
                        studentId: student.id,
                        studentName: student.name,
                        className: cls,
                        status: 'waiting',
                        currentRepetition: 0,
                        addedAt: `${getJakartaTimeString(false)} WIB`,
                        createdAt: Date.now() + addedCount
                    });
                    addedCount++;
                }
            });

            if (addedCount > 0) {
                saveQueueData();
                renderQueueList();
                renderClassModalGrid();
                renderStudentTable();
                if (isAudioModeActive) triggerQueueProcessing();
            } else {
                alert(`Semua siswa kelas ${cls} sudah berada dalam antrian.`);
            }
        }
    }

    function removeFromQueue(queueId) {
        const itemIndex = callQueue.findIndex(q => q.queueId === queueId);
        if (itemIndex === -1) return;

        const isActive = (activeQueueItem && activeQueueItem.queueId === queueId);

        // Firebase delete ALWAYS fires (fix: was inside else branch before)
        if (isFirebaseOnline && db) {
            db.collection('callQueue').doc(queueId).delete()
                .catch(err => console.error("Firestore delete error:", err));
        } else {
            // Offline fallback
            callQueue.splice(itemIndex, 1);
            saveQueueData();
            if (socket) socket.emit('removeQueue', queueId);
        }

        if (isActive) {
            cancelCurrentSpeechAndTimers();
            activeQueueItem = null;
            isQueueProcessing = false;
            if (isAudioModeActive) triggerQueueProcessing();
        }

        renderQueueList();
        renderClassModalGrid();
        renderStudentTable();
        sendQueueStatusToTelegram();
    }

    function clearAllQueue() {
        if (confirm("Apakah Anda yakin ingin menghapus SEMUA daftar antrian?")) {
            cancelCurrentSpeechAndTimers();

            if (isFirebaseOnline && db) {
                db.collection('callQueue').get().then(snapshot => {
                    const batch = db.batch();
                    snapshot.forEach(doc => batch.delete(doc.ref));
                    return batch.commit();
                }).catch(err => console.error("Firestore clear error:", err));
            }

            callQueue = [];
            activeQueueItem = null;
            isQueueProcessing = false;
            saveQueueData();
            sendQueueStatusToTelegram();

            announcementBanner.classList.add('hidden');
            renderQueueList();
            renderClassModalGrid();
            renderStudentTable();
        }
    }

    function renderQueueList() {
        const activeItems = callQueue.filter(q => q.status !== 'completed');
        queueCountBadge.textContent = `${activeItems.length} Siswa`;

        queueList.innerHTML = '';

        if (activeItems.length === 0) {
            emptyQueueState.classList.remove('hidden');
            if (!activeQueueItem || activeQueueItem.status === 'completed') {
                announcementBanner.classList.add('hidden');
            }
            return;
        } else {
            emptyQueueState.classList.add('hidden');
        }

        activeItems.forEach((item, index) => {
            const itemDiv = document.createElement('div');
            let statusBadge = '';
            let statusClass = '';

            if (item.status === 'calling') {
                statusClass = 'is-calling';
                statusBadge = `<span class="q-badge q-badge-calling"><i class="fa-solid fa-bullhorn fa-beat"></i> Dipanggil (${item.currentRepetition}/3)</span>`;
            } else if (item.status === 'delay') {
                statusClass = 'is-delay';
                statusBadge = `<span class="q-badge q-badge-delay"><i class="fa-solid fa-hourglass-half fa-spin"></i> Jeda Antrian</span>`;
            } else {
                statusClass = 'is-waiting';
                statusBadge = `<span class="q-badge q-badge-waiting"><i class="fa-regular fa-clock"></i> Menunggu</span>`;
            }

            itemDiv.className = `queue-item ${statusClass}`;
            itemDiv.innerHTML = `
                <div class="q-index">#${index + 1}</div>
                <div class="q-info">
                    <span class="q-name">${escapeHtml(item.studentName)}</span>
                    <span class="q-class">Kelas ${item.className} • ${item.addedAt}</span>
                </div>
                <div class="q-status">${statusBadge}</div>
                <button class="q-btn-remove" title="Hapus dari Antrian" data-id="${item.queueId}">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            `;

            itemDiv.querySelector('.q-btn-remove').addEventListener('click', (e) => {
                e.stopPropagation();
                requireAdminAuth(() => {
                    removeFromQueue(item.queueId);
                });
            });

            queueList.appendChild(itemDiv);
        });
    }

    // --- Automated Queue Processor (2x Speech + 10s Inter-student Delay) ---
    function triggerQueueProcessing() {
        if (isQueueProcessing || isQueuePaused) return;

        const nextItem = callQueue.find(q => q.status === 'waiting');
        if (!nextItem) {
            isQueueProcessing = false;
            if (!activeQueueItem || activeQueueItem.status === 'completed') {
                announcementBanner.classList.add('hidden');
                activeQueueItem = null;
            }
            renderQueueList();
            return;
        }

        isQueueProcessing = true;
        activeQueueItem = nextItem;
        nextItem.status = 'calling';
        nextItem.currentRepetition = 0;

        // Push 'calling' status to Firebase so other devices know it's being handled
        updateQueueStatusInFirestore(nextItem.queueId, 'calling', 0);

        renderQueueList();
        updateAnnouncementBanner(nextItem);

        // Start 2x Repetition Calling Sequence
        start3xCallSequence(nextItem);
    }

    function updateAnnouncementBanner(item) {
        announceStudentName.textContent = item.studentName;
        announceClassName.textContent = `Kelas ${item.className}`;
        announceTime.textContent = `${getJakartaTimeString(false)} WIB`;
        announceStatusTag.innerHTML = `<i class="fa-solid fa-bullhorn fa-beat"></i> MEMANGGIL SISWA`;
        announceRepeatBadge.classList.remove('hidden');
        announceRepeatBadge.textContent = `Panggilan 1/2`;
        delayCountdownBar.classList.add('hidden');
        announcementBanner.classList.remove('hidden');
    }

    // --- Speech Synthesis & Indonesian Voice Engine ---
    let cachedVoices = [];

    function initSpeechVoices() {
        if ('speechSynthesis' in window) {
            cachedVoices = window.speechSynthesis.getVoices();
            if (window.speechSynthesis.onvoiceschanged !== undefined) {
                window.speechSynthesis.onvoiceschanged = () => {
                    cachedVoices = window.speechSynthesis.getVoices();
                };
            }
        }
    }

    function getBestIndonesianVoice() {
        if (!('speechSynthesis' in window)) return null;

        const voices = window.speechSynthesis.getVoices();
        if (!voices || voices.length === 0) return null;

        // Priority 1: Indonesian Female/Neural Voices (Microsoft Gadis, Google Bahasa Indonesia, etc.)
        const indonesianFemaleVoice = voices.find(v => {
            const lang = (v.lang || '').toLowerCase();
            const name = (v.name || '').toLowerCase();
            const isIndonesian = lang.startsWith('id') || lang.includes('id-id') || lang.includes('id_id') || name.includes('indonesia') || name.includes('bahasa');
            const isFemale = name.includes('gadis') || name.includes('female') || name.includes('wanita') || name.includes('google') || name.includes('natural');
            return isIndonesian && isFemale;
        });
        if (indonesianFemaleVoice) return indonesianFemaleVoice;

        // Priority 2: Any Indonesian Voice (Microsoft Andika, etc.)
        const anyIndonesianVoice = voices.find(v => {
            const lang = (v.lang || '').toLowerCase();
            const name = (v.name || '').toLowerCase();
            return lang.startsWith('id') || lang.includes('id-id') || lang.includes('id_id') || name.includes('indonesia') || name.includes('bahasa');
        });
        if (anyIndonesianVoice) return anyIndonesianVoice;

        // Priority 3: Fallback by language tag
        const langIdVoice = voices.find(v => (v.lang || '').toLowerCase().startsWith('id'));
        if (langIdVoice) return langIdVoice;

        return null;
    }

    // Convert class name like "1A" to natural Indonesian pronunciation "Satu A"
    function formatClassNameForSpeech(className) {
        if (!className) return '';

        const classMap = {
            '1': 'Satu',
            '2': 'Dua',
            '3': 'Tiga',
            '4': 'Empat',
            '5': 'Lima',
            '6': 'Enam'
        };

        const match = className.trim().match(/^([1-6])([A-Za-z]+)$/i);
        if (match) {
            const digitWord = classMap[match[1]] || match[1];
            const letter = match[2].toUpperCase();
            return `${digitWord} ${letter}`;
        }
        return className;
    }

    function start3xCallSequence(item) {
        // Panggilan 1
        speakSingleRepetition(item, 1, 0, () => {
            if (item.status !== 'calling' || isQueuePaused) return;
            // Panggilan 2 -> Selesai, dilanjutkan Jeda 10 Detik antar murid
            speakSingleRepetition(item, 2, 0, () => {
                if (item.status !== 'calling' || isQueuePaused) return;
                start10SecondInterStudentDelay(item);
            });
        });
    }

    function sanitizeFileName(name) {
        return name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    }

    function speakGoogleTTS(text, postDelayMs, item, repNumber, onFinish) {
        playChimeSound();
        
        setTimeout(() => {
            if (item.status !== 'calling' || isQueuePaused) {
                if (onFinish) onFinish();
                return;
            }

            let hasFinished = false;
            const finish = () => {
                if (hasFinished) return;
                hasFinished = true;

                if (postDelayMs > 0 && item.status === 'calling' && !isQueuePaused) {
                    startIntraCallDelay(item, repNumber, postDelayMs, onFinish);
                } else {
                    if (onFinish) onFinish();
                }
            };

            // Tier 3: Web Speech API (Offline built-in fallback)
            const playWebSpeechFallback = () => {
                const voice = getBestIndonesianVoice();
                if (voice && 'speechSynthesis' in window) {
                    const utterance = new SpeechSynthesisUtterance(text);
                    utterance.voice = voice;
                    utterance.lang = 'id-ID';
                    utterance.rate = 0.95;
                    utterance.onend = finish;
                    utterance.onerror = finish;
                    window.speechSynthesis.speak(utterance);
                } else {
                    finish();
                }
            };

            // Tier 2: Google TTS API (Online fallback)
            const playGoogleTTSFallback = () => {
                const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=id&client=tw-ob`;
                const audioGoogle = new Audio(ttsUrl);
                audioGoogle.playbackRate = 1.1;
                audioGoogle.onended = finish;
                audioGoogle.onerror = (e) => {
                    console.warn("Google TTS Error, falling back to Web Speech:", e);
                    playWebSpeechFallback();
                };
                audioGoogle.play().catch(e => {
                    console.warn("Audio play error, falling back to Web Speech:", e);
                    playWebSpeechFallback();
                });
            };

            // Tier 1: Local MP3 File (Offline Database)
            const fileName = sanitizeFileName(`${item.className}_${item.studentName}`) + '.mp3';
            const audioPath = `audio/${fileName}`;
            const audioLocal = new Audio(audioPath);
            audioLocal.playbackRate = 1.1;
            
            audioLocal.onended = finish;
            audioLocal.onerror = (e) => {
                console.warn(`Local MP3 not found for ${fileName}, falling back to Google TTS:`, e);
                playGoogleTTSFallback();
            };
            audioLocal.play().catch(e => {
                console.warn(`Local MP3 play error for ${fileName}, falling back to Google TTS:`, e);
                playGoogleTTSFallback();
            });

        }, 600); // Wait 600ms for chime to finish before speaking
    }

    function speakSingleRepetition(item, repNumber, postDelayMs, onFinish) {
        if (!item || item.status !== 'calling' || isQueuePaused) return;

        item.currentRepetition = repNumber;
        updateQueueStatusInFirestore(item.queueId, 'calling', repNumber);
        
        announceRepeatBadge.textContent = `Panggilan ${repNumber}/2`;
        announceStatusTag.innerHTML = `<i class="fa-solid fa-bullhorn fa-beat"></i> MEMANGGIL SISWA`;
        delayCountdownBar.classList.add('hidden');
        renderQueueList();

        const formattedClass = formatClassNameForSpeech(item.className);
        const textToSpeak = `${item.studentName} ${formattedClass}`;

        speakGoogleTTS(textToSpeak, postDelayMs, item, repNumber, onFinish);
    }

    function startIntraCallDelay(item, repNumber, delayMs, onFinish) {
        announceStatusTag.innerHTML = `<i class="fa-solid fa-clock fa-spin"></i> JEDA SEMENTARA`;
        delayCountdownBar.classList.remove('hidden');

        let remainingMs = delayMs;
        const totalMs = delayMs;
        const updateInterval = 100;
        const nextRep = repNumber + 1;

        delayProgressFill.style.width = '100%';
        delayText.innerHTML = `<i class="fa-solid fa-hourglass-half fa-spin"></i> Jeda ${(delayMs / 1000).toFixed(1)} detik sebelum panggilan ke-${nextRep}...`;

        clearInterval(delayCountdownInterval);
        clearTimeout(delayTimeout);

        delayCountdownInterval = setInterval(() => {
            remainingMs -= updateInterval;
            if (remainingMs < 0) remainingMs = 0;

            const percent = (remainingMs / totalMs) * 100;
            delayProgressFill.style.width = `${percent}%`;
            delayText.innerHTML = `<i class="fa-solid fa-hourglass-half fa-spin"></i> Jeda ${(remainingMs / 1000).toFixed(1)} detik sebelum panggilan ke-${nextRep}...`;

            if (remainingMs <= 0) {
                clearInterval(delayCountdownInterval);
            }
        }, updateInterval);

        delayTimeout = setTimeout(() => {
            clearInterval(delayCountdownInterval);
            delayCountdownBar.classList.add('hidden');
            if (onFinish) onFinish();
        }, delayMs);
    }

    function start10SecondInterStudentDelay(item) {
        delayCountdownBar.classList.add('hidden');

        // Complete current item
        item.status = 'completed';

        // Delete completed item from Firestore (not just update status)
        if (isFirebaseOnline && db) {
            db.collection('callQueue').doc(item.queueId).delete()
                .catch(err => console.warn("Delete completed item error:", err));
        }

        // ALWAYS write to history — pass studentName directly from queue item
        markStudentAsCalledInDatabase(item.studentId, item.className, item.studentName);
        saveQueueData();
        sendQueueStatusToTelegram();

        isQueueProcessing = false;
        activeQueueItem = null;

        const hasMoreWaiting = callQueue.some(q => q.status === 'waiting');
        if (!hasMoreWaiting) {
            announcementBanner.classList.add('hidden');
        }

        renderQueueList();
        renderStudentTable();

        // Process next student in queue!
        if (isAudioModeActive) triggerQueueProcessing();
    }

    function cancelCurrentSpeechAndTimers() {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        clearInterval(delayCountdownInterval);
        clearTimeout(delayTimeout);
        delayCountdownBar.classList.add('hidden');
    }

    function skipCurrentActiveCall() {
        if (!activeQueueItem) return;

        cancelCurrentSpeechAndTimers();
        activeQueueItem.status = 'completed';

        // Delete completed item from Firestore (not just update status)
        if (isFirebaseOnline && db) {
            db.collection('callQueue').doc(activeQueueItem.queueId).delete()
                .catch(err => console.warn("Delete completed item error:", err));
        }

        // ALWAYS write to history — pass studentName directly from queue item
        markStudentAsCalledInDatabase(activeQueueItem.studentId, activeQueueItem.className, activeQueueItem.studentName);
        saveQueueData();
        sendQueueStatusToTelegram();

        isQueueProcessing = false;
        activeQueueItem = null;

        const hasMoreWaiting = callQueue.some(q => q.status === 'waiting');
        if (!hasMoreWaiting) {
            announcementBanner.classList.add('hidden');
        }

        renderQueueList();
        renderStudentTable();
        triggerQueueProcessing();
    }

    function togglePauseQueue() {
        isQueuePaused = !isQueuePaused;

        if (isQueuePaused) {
            cancelCurrentSpeechAndTimers();
            if (activeQueueItem) {
                activeQueueItem.status = 'waiting';
                activeQueueItem.currentRepetition = 0;
            }
            isQueueProcessing = false;

            iconPauseQueue.className = 'fa-solid fa-play';
            textPauseQueue.textContent = 'Lanjutkan';
            btnTogglePauseQueue.classList.add('is-paused');
            renderQueueList();
            sendQueueStatusToTelegram();
        } else {
            iconPauseQueue.className = 'fa-solid fa-pause';
            textPauseQueue.textContent = 'Jeda';
            btnTogglePauseQueue.classList.remove('is-paused');
            triggerQueueProcessing();
        }
    }

    function markStudentAsCalledInDatabase(studentId, className, studentName) {
        // Update studentsData if available (optional, for UI status badge)
        if (studentsData[className]) {
            const student = studentsData[className].find(s => s.id === studentId);
            if (student) {
                student.status = 'called';
                student.lastCalledAt = new Date().toISOString();
                saveDataLocal();

                if (isFirebaseOnline && db) {
                    db.collection('students').doc(studentId).update({
                        status: student.status,
                        lastCalledAt: student.lastCalledAt
                    }).catch(e => console.error(e));
                }
            }
        }

        // ========== HISTORY ALWAYS WRITTEN (no dependency on studentsData) ==========
        const todayStr = new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' });
        const timeStr = getJakartaTimeString(true) + ' WIB';

        const historyItem = {
            studentId: studentId,
            studentName: studentName,  // From queue item, NOT from studentsData
            className: className,
            dateString: todayStr,
            timeString: timeStr,
            timestamp: Date.now()
        };

        // Local history — ALWAYS
        localHistoryState.unshift(historyItem);
        renderMainHistoryUI();

        // Telegram — ALWAYS
        scheduleAutoSendToTelegram();

        // Firebase history — ALWAYS if online
        if (isFirebaseOnline && db) {
            db.collection('callHistory').add(historyItem).catch(e => console.error(e));
        }
    }

    // --- Render Student Table per Active Class ---
    function renderStudentTable() {
        if (!studentTableBody) return;

        const list = studentsData[currentSelectedClass] || [];
        const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
        
        if (activeClassTitle) activeClassTitle.textContent = `Kelas ${currentSelectedClass}`;
        
        const filtered = list.filter(item => item.name.toLowerCase().includes(query));
        if (totalStudentsCount) totalStudentsCount.textContent = `(${filtered.length} Siswa)`;

        studentTableBody.innerHTML = '';

        if (filtered.length === 0) {
            if (emptyState) emptyState.classList.remove('hidden');
            return;
        } else {
            if (emptyState) emptyState.classList.add('hidden');
        }

        filtered.forEach((student, index) => {
            const tr = document.createElement('tr');
            
            // Check queue status
            const queueItem = callQueue.find(q => q.studentId === student.id && q.status !== 'completed');

            let statusBadge = '';
            if (queueItem) {
                if (queueItem.status === 'calling') {
                    statusBadge = `<span class="badge-status status-calling"><i class="fa-solid fa-bullhorn fa-beat"></i> Dipanggil (${queueItem.currentRepetition}/3)</span>`;
                } else if (queueItem.status === 'delay') {
                    statusBadge = `<span class="badge-status status-delay"><i class="fa-solid fa-hourglass-half fa-spin"></i> Jeda Antrian</span>`;
                } else {
                    statusBadge = `<span class="badge-status status-queued"><i class="fa-solid fa-list-ol"></i> Dalam Antrian</span>`;
                }
            } else if (student.status === 'called') {
                statusBadge = `<span class="badge-status status-called"><i class="fa-solid fa-circle-check"></i> Selesai Dipanggil</span>`;
            } else {
                statusBadge = `<span class="badge-status status-waiting"><i class="fa-regular fa-clock"></i> Belum Masuk Antrian</span>`;
            }

            tr.innerHTML = `
                <td><strong>${index + 1}</strong></td>
                <td><strong style="font-size: 1rem; color: var(--text-primary);">${escapeHtml(student.name)}</strong></td>
                <td><span class="badge-class-announce" style="background: #e2e8f0; color: #334155;">Kelas ${currentSelectedClass}</span></td>
                <td>${statusBadge}</td>
                <td class="text-center">
                    <button class="btn-call" data-id="${student.id}" ${queueItem ? 'disabled style="opacity: 0.6; cursor: not-allowed;"' : ''}>
                        <i class="fa-solid fa-plus"></i> ${queueItem ? 'Di Antrian' : 'Panggil (Antrikan)'}
                    </button>
                </td>
            `;

            const btnCall = tr.querySelector('.btn-call');
            if (!queueItem) {
                btnCall.addEventListener('click', () => addToQueue(student, currentSelectedClass));
            }

            studentTableBody.appendChild(tr);
        });
    }

    // --- Render Admin Manage Table ---
    function renderAdminManageTable() {
        const cls = adminClassSelect.value;
        const list = studentsData[cls] || [];
        adminClassStudentCount.textContent = `Total: ${list.length} Siswa`;

        adminStudentTableBody.innerHTML = '';

        if (list.length === 0) {
            adminStudentTableBody.innerHTML = `
                <tr>
                    <td colspan="3" class="text-center" style="padding: 20px; color: var(--text-muted);">
                        Belum ada siswa di kelas ini.
                    </td>
                </tr>
            `;
            return;
        }

        list.forEach((student, idx) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${idx + 1}</td>
                <td>${escapeHtml(student.name)}</td>
                <td class="text-center">
                    <button class="btn-icon-edit" title="Edit Nama" data-id="${student.id}">
                        <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button class="btn-icon-delete" title="Hapus Siswa" data-id="${student.id}">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            `;

            tr.querySelector('.btn-icon-edit').addEventListener('click', () => openEditModal(student, cls));
            tr.querySelector('.btn-icon-delete').addEventListener('click', () => deleteStudent(student.id, cls));

            adminStudentTableBody.appendChild(tr);
        });
    }

    // --- Admin Authentication Helper for Sensitive Actions ---
    let pendingAdminAction = null;
    function dismissAudioOverlay() {
        const audioOverlay = document.getElementById('audioUnlockOverlay');
        if (audioOverlay && audioOverlay.style.display !== 'none') {
            audioOverlay.style.setProperty('display', 'none', 'important');
            audioOverlay.style.pointerEvents = 'none';
            audioOverlay.style.zIndex = '-999';
        }
    }

    function requireAdminAuth(actionCallback) {
        dismissAudioOverlay();
        if (isAdminLoggedIn) {
            actionCallback();
            return;
        }
        pendingAdminAction = actionCallback;
        loginModal.classList.remove('hidden');
        // Auto-focus password input
        setTimeout(() => {
            if (adminPasswordInput) adminPasswordInput.focus();
        }, 100);
    }

    // --- Admin Operations ---
    function handleLogin(e) {
        e.preventDefault();
        const pwd = adminPasswordInput.value.trim();
        if (ADMIN_PASSWORDS.includes(pwd)) {
            isAdminLoggedIn = true;
            loginError.classList.add('hidden');
            loginModal.classList.add('hidden');
            adminPasswordInput.value = '';
            
            if (pendingAdminAction) {
                pendingAdminAction();
                pendingAdminAction = null;
            } else {
                openAdminDashboard();
            }
        } else {
            loginError.classList.remove('hidden');
        }
    }

    function openAdminDashboard() {
        adminDashboardModal.classList.remove('hidden');
        adminClassSelect.value = currentSelectedClass;
        renderAdminManageTable();
    }

    function addSingleStudent(name, cls) {
        if (!studentsData[cls]) studentsData[cls] = [];
        const newStudent = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
            name: name,
            class: cls,
            status: 'waiting',
            lastCalledAt: null
        };
        studentsData[cls].push(newStudent);
        saveDataLocal();
        
        if (isFirebaseOnline && db) {
            db.collection('students').doc(newStudent.id).set(newStudent).catch(e => console.error(e));
        }

        renderClassGrid();
        renderAdminClassSelect();
        renderStudentTable();
        renderAdminManageTable();
    }

    function addBatchStudents(textNames, cls) {
        const names = textNames.split('\n').map(n => n.trim()).filter(n => n.length > 0);
        if (names.length === 0) return;
        if (!studentsData[cls]) studentsData[cls] = [];
        
        const batchArr = [];
        names.forEach(name => {
            const newStudent = {
                id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
                name: name,
                class: cls,
                status: 'waiting',
                lastCalledAt: null
            };
            studentsData[cls].push(newStudent);
            batchArr.push(newStudent);
        });
        saveDataLocal();
        
        if (isFirebaseOnline && db) {
            const batch = db.batch();
            batchArr.forEach(st => {
                const docRef = db.collection('students').doc(st.id);
                batch.set(docRef, st);
            });
            batch.commit().catch(e => console.error(e));
        }

        renderClassGrid();
        renderAdminClassSelect();
        renderStudentTable();
        renderAdminManageTable();
    }

    function customConfirm(message, callback) {
        const overlay = document.createElement('div');
        overlay.style.position = 'fixed';
        overlay.style.top = '0'; overlay.style.left = '0';
        overlay.style.width = '100vw'; overlay.style.height = '100vh';
        overlay.style.background = 'rgba(0,0,0,0.6)';
        overlay.style.display = 'flex';
        overlay.style.alignItems = 'center'; overlay.style.justifyContent = 'center';
        overlay.style.zIndex = '10000';
        
        const box = document.createElement('div');
        box.style.background = 'white';
        box.style.padding = '24px';
        box.style.borderRadius = '12px';
        box.style.textAlign = 'center';
        box.style.boxShadow = '0 10px 25px rgba(0,0,0,0.3)';
        box.style.maxWidth = '400px';
        
        const msg = document.createElement('p');
        msg.textContent = message;
        msg.style.marginBottom = '20px';
        msg.style.fontSize = '1.1rem';
        msg.style.color = '#1e293b';
        msg.style.fontWeight = '500';
        
        const btnYes = document.createElement('button');
        btnYes.textContent = 'Ya, Lanjutkan';
        btnYes.className = 'btn-danger';
        btnYes.style.marginRight = '12px';
        
        const btnNo = document.createElement('button');
        btnNo.textContent = 'Batal';
        btnNo.className = 'btn-secondary';
        
        btnYes.onclick = () => { document.body.removeChild(overlay); callback(true); };
        btnNo.onclick = () => { document.body.removeChild(overlay); callback(false); };
        
        box.appendChild(msg); box.appendChild(btnYes); box.appendChild(btnNo);
        overlay.appendChild(box);
        document.body.appendChild(overlay);
    }

    function deleteStudent(id, cls) {
        customConfirm("Apakah Anda yakin ingin menghapus nama siswa ini?", (isYes) => {
            if (isYes) {
                studentsData[cls] = studentsData[cls].filter(s => s.id !== id);
                saveDataLocal();
                
                if (isFirebaseOnline && db) {
                    db.collection('students').doc(id).delete().catch(e => console.error(e));
                }

                renderClassGrid();
                renderAdminClassSelect();
                renderStudentTable();
                renderAdminManageTable();
            }
        });
    }

    function openEditModal(student, cls) {
        editStudentId.value = student.id;
        editStudentClass.value = cls;
        editStudentName.value = student.name;
        editModal.classList.remove('hidden');
    }

    // --- Event Listeners Setup ---
    function setupEventListeners() {
        // Unlock Chrome Autoplay Audio silently on first click anywhere
        document.addEventListener('click', () => unlockChromeAudio(), { once: false });

        const audioUnlockOverlay = document.getElementById('audioUnlockOverlay');
        const btnUnlockAudio = document.getElementById('btnUnlockAudio');
        if (btnUnlockAudio && audioUnlockOverlay) {
            btnUnlockAudio.addEventListener('click', () => {
                try {
                    audioUnlockOverlay.style.setProperty('display', 'none', 'important');
                    audioUnlockOverlay.style.opacity = '0';
                    audioUnlockOverlay.style.pointerEvents = 'none';
                    audioUnlockOverlay.style.zIndex = '-999';
                    audioUnlockOverlay.innerHTML = '';
                    
                    unlockChromeAudio();
                    playChimeSound();
                    setTimeout(() => {
                        if (isAudioModeActive && callQueue.some(item => item.status === 'waiting' || item.status === 'calling')) {
                            triggerQueueProcessing();
                        }
                    }, 800);
                } catch(e) {
                    alert("Error on click: " + e.message);
                }
            });
        }

        // Toggle Audio Mode (Removed)

        // Search Input in main table (if present)
        if (searchInput) searchInput.addEventListener('input', () => renderStudentTable());

        // Class Modal Popup Search & Controls
        classModalSearchInput.addEventListener('input', () => renderClassModalGrid());
        btnCloseClassStudentsModal.addEventListener('click', () => classStudentsModal.classList.add('hidden'));
        if (btnOpenClassModal) btnOpenClassModal.addEventListener('click', () => openClassStudentsModal(currentSelectedClass));
        
        if (btnOpenHistory) {
            btnOpenHistory.addEventListener('click', () => {
                dismissAudioOverlay();
                historyModal.classList.remove('hidden');
                renderHistory();
            });
        }
        if (btnCloseHistoryModal) {
            btnCloseHistoryModal.addEventListener('click', () => {
                historyModal.classList.add('hidden');
            });
        }

        
        if (btnRefreshClass) {
            btnRefreshClass.addEventListener('click', () => {
                const icon = btnRefreshClass.querySelector('i');
                if (icon) icon.classList.add('fa-spin');
                fetchStudentsByClass(currentSelectedClass, true).finally(() => {
                    if (icon) icon.classList.remove('fa-spin');
                });
            });
        }
        
        // Protected Admin Actions:
        btnAddAllClassToQueue.addEventListener('click', () => {
            requireAdminAuth(() => {
                addAllClassToQueue(currentSelectedClass);
            });
        });

        // Queue Controls (Protected)
        btnTogglePauseQueue.addEventListener('click', () => {
            requireAdminAuth(() => {
                togglePauseQueue();
            });
        });

        btnClearQueue.addEventListener('click', () => {
            requireAdminAuth(() => {
                clearAllQueue();
            });
        });

        // Banner Actions (Protected)
        btnRepeatCall.addEventListener('click', () => {
            requireAdminAuth(() => {
                if (activeQueueItem) {
                    cancelCurrentSpeechAndTimers();
                    activeQueueItem.status = 'calling';
                    activeQueueItem.currentRepetition = 0;
                    start3xCallSequence(activeQueueItem);
                }
            });
        });

        btnSkipCurrentCall.addEventListener('click', () => {
            requireAdminAuth(() => {
                skipCurrentActiveCall();
            });
        });

        // Modals Toggle
        btnOpenAdminLogin.addEventListener('click', () => {
            dismissAudioOverlay();
            if (isAdminLoggedIn) {
                openAdminDashboard();
            } else {
                loginModal.classList.remove('hidden');
            }
        });

        btnCloseLoginModal.addEventListener('click', () => {
            loginModal.classList.add('hidden');
            pendingAdminAction = null;
        });
        loginForm.addEventListener('submit', handleLogin);

        btnCloseAdminModal.addEventListener('click', () => adminDashboardModal.classList.add('hidden'));
        btnLogoutAdmin.addEventListener('click', () => {
            isAdminLoggedIn = false;
            adminDashboardModal.classList.add('hidden');
        });

        // Admin Class Change Dropdown
        adminClassSelect.addEventListener('change', () => {
            renderAdminManageTable();
        });

        // Admin Tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                
                e.target.classList.add('active');
                const targetTab = e.target.dataset.tab;
                document.getElementById(targetTab).classList.add('active');
            });
        });

        // Admin Add Single Form
        addSingleForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = singleStudentName.value.trim();
            const cls = adminClassSelect.value;
            if (name) {
                addSingleStudent(name, cls);
                singleStudentName.value = '';
                alert(`Berhasil menambahkan ${name} ke Kelas ${cls}`);
            }
        });

        // Admin Add Batch Form
        addBatchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const rawText = batchStudentNames.value;
            const cls = adminClassSelect.value;
            addBatchStudents(rawText, cls);
            batchStudentNames.value = '';
            alert(`Berhasil menambahkan daftar siswa ke Kelas ${cls}`);
        });

        // Clear All Class Data
        btnClearClassData.addEventListener('click', () => {
            const cls = adminClassSelect.value;
            customConfirm(`HAPUS SEMUA DATA SISWA KELAS ${cls}? Tindakan ini tidak dapat dibatalkan.`, async (isYes) => {
                if (isYes) {
                    if (isFirebaseOnline && db && studentsData[cls] && studentsData[cls].length > 0) {
                        try {
                            const batch = db.batch();
                            // Note: Firestore batch has a limit of 500 ops. A class is < 500, so it's safe.
                            studentsData[cls].forEach(st => {
                                batch.delete(db.collection('students').doc(st.id));
                            });
                            await batch.commit();
                        } catch(e) {
                            console.error("Firestore batch delete error:", e);
                        }
                    }

                    studentsData[cls] = [];
                    saveDataLocal();
                    renderClassGrid();
                    renderAdminClassSelect();
                    renderStudentTable();
                    renderAdminManageTable();
                }
            });
        });

        // Edit Form
        btnCloseEditModal.addEventListener('click', () => editModal.classList.add('hidden'));
        editStudentForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = editStudentId.value;
            const cls = editStudentClass.value;
            const newName = editStudentName.value.trim();

            if (newName && studentsData[cls]) {
                const target = studentsData[cls].find(s => s.id === id);
                if (target) {
                    target.name = newName;
                    saveDataLocal();
                    
                    if (isFirebaseOnline && db) {
                        db.collection('students').doc(id).update({
                            name: newName
                        }).catch(e => console.error("Firestore edit error:", e));
                    }

                    renderStudentTable();
                    renderAdminManageTable();
                    editModal.classList.add('hidden');
                }
            }
        });
    }

    // Helper: Escapes HTML to prevent XSS
    function escapeHtml(str) {
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // Start App
    init();
});
