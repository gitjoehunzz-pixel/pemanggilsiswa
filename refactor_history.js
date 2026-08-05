const fs = require('fs');

let content = fs.readFileSync('app.js', 'utf8');

// 1. Add History UI elements near top
content = content.replace(
    /const classModalEmptyState = document\.getElementById\('classModalEmptyState'\);/,
    `const classModalEmptyState = document.getElementById('classModalEmptyState');
    
    // History Elements
    const historyModal = document.getElementById('historyModal');
    const btnOpenHistory = document.getElementById('btnOpenHistory');
    const btnCloseHistoryModal = document.getElementById('btnCloseHistoryModal');
    const historyTableBody = document.getElementById('historyTableBody');
    const historyEmptyState = document.getElementById('historyEmptyState');`
);

// 2. Add event listeners
content = content.replace(
    /if \(btnOpenClassModal\) btnOpenClassModal\.addEventListener\('click', \(\) => openClassStudentsModal\(currentSelectedClass\)\);/,
    `if (btnOpenClassModal) btnOpenClassModal.addEventListener('click', () => openClassStudentsModal(currentSelectedClass));
        
        if (btnOpenHistory) {
            btnOpenHistory.addEventListener('click', () => {
                historyModal.classList.remove('hidden');
                renderHistory();
            });
        }
        if (btnCloseHistoryModal) {
            btnCloseHistoryModal.addEventListener('click', () => {
                historyModal.classList.add('hidden');
            });
        }`
);

// 3. Update init() to include checkAndClearOldHistory
content = content.replace(
    /initSpeechVoices\(\);/,
    `initSpeechVoices();
        checkAndClearOldHistory();`
);

// 4. Implement checkAndClearOldHistory and renderHistory
content = content.replace(
    /function getJakartaTimeString\(includeSeconds = false\) \{/,
    `async function checkAndClearOldHistory() {
        if (!isFirebaseOnline || !db) return;
        try {
            const todayStr = new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' });
            
            // Check last cleared date in localStorage
            const lastCleared = localStorage.getItem('history_last_cleared_date');
            if (lastCleared === todayStr) return; // Already cleared today
            
            // Fetch all history to check if there are old ones
            const snapshot = await db.collection('callHistory').get();
            if (snapshot.empty) {
                localStorage.setItem('history_last_cleared_date', todayStr);
                return;
            }
            
            const batch = db.batch();
            let hasOld = false;
            
            snapshot.forEach(doc => {
                const data = doc.data();
                if (data.dateString !== todayStr) {
                    batch.delete(doc.ref);
                    hasOld = true;
                }
            });
            
            if (hasOld) {
                await batch.commit();
                console.log("Old history cleared for a new day.");
            }
            localStorage.setItem('history_last_cleared_date', todayStr);
        } catch (err) {
            console.error("Error clearing old history:", err);
        }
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
            const todayStr = new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' });
            const snapshot = await db.collection('callHistory')
                .where('dateString', '==', todayStr)
                .orderBy('timestamp', 'desc')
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
                tr.innerHTML = \`
                    <td>\${no++}</td>
                    <td>\${data.timeString}</td>
                    <td>\${escapeHtml(data.studentName)}</td>
                    <td>Kelas \${data.className}</td>
                \`;
                historyTableBody.appendChild(tr);
            });
        } catch (err) {
            console.error("Error fetching history:", err);
            historyTableBody.innerHTML = '<tr><td colspan="4" class="text-center text-danger">Gagal memuat riwayat.</td></tr>';
        }
    }

    function getJakartaTimeString(includeSeconds = false) {`
);

// 5. Update markStudentAsCalledInDatabase to save to callHistory
content = content.replace(
    /lastCalledAt: student\.lastCalledAt\n\s*\}\)\.catch\(e => console\.error\(e\)\);\n\s*\}/,
    `lastCalledAt: student.lastCalledAt
                    }).catch(e => console.error(e));
                    
                    // Add to Daily Call History
                    const todayStr = new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' });
                    const timeStr = getJakartaTimeString(true) + ' WIB';
                    db.collection('callHistory').add({
                        studentId: student.id,
                        studentName: student.name,
                        className: className,
                        dateString: todayStr,
                        timeString: timeStr,
                        timestamp: Date.now()
                    }).catch(e => console.error(e));
                }`
);

fs.writeFileSync('app.js', content);
console.log('Successfully refactored history features in app.js');
