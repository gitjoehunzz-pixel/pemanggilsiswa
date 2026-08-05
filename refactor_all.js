const fs = require('fs');

// --- 1. Modify index.html ---
let html = fs.readFileSync('index.html', 'utf8');

const historyHtml = \`
                <div class="queue-card history-card-inline" style="margin-top: 20px; background: #f8fafc; border: 1px solid #e2e8f0;">
                    <div class="queue-header">
                        <div class="queue-title-group">
                            <div class="queue-title-icon" style="background: #fbbf24;">
                                <i class="fa-solid fa-clock-rotate-left"></i>
                            </div>
                            <div>
                                <h2>Riwayat Pemanggilan Harian</h2>
                                <p>Akan otomatis terhapus setelah 2 jam</p>
                            </div>
                        </div>
                        <div class="queue-actions">
                            <button class="btn-queue-control btn-clear" id="btnManualClearHistory" title="Hapus Riwayat Sekarang">
                                <i class="fa-solid fa-trash-can"></i> Bersihkan Manual
                            </button>
                        </div>
                    </div>
                    <div class="queue-list-wrapper">
                        <div class="queue-list" id="mainHistoryList">
                            <!-- Populated by JS -->
                        </div>
                        <div class="empty-queue-state" id="emptyHistoryState">
                            <i class="fa-solid fa-clock" style="color: #cbd5e1;"></i>
                            <p>Belum ada riwayat pemanggilan.</p>
                        </div>
                    </div>
                </div>
\`;

if (!html.includes('mainHistoryList')) {
    html = html.replace(
        /<\/div>\s*<\/section>\s*<\/main>/,
        \`        </div>
\${historyHtml}
            </section>
        </main>\`
    );
    fs.writeFileSync('index.html', html);
    console.log("Added History UI to index.html");
}

// --- 2. Modify app.js ---
let appJs = fs.readFileSync('app.js', 'utf8');

// 2a. Remove 3rd repetition
appJs = appJs.replace(
    /speakSingleRepetition\(item, 2, 0, \(\) => \{\s*if \(item\.status !== 'calling' \|\| isQueuePaused\) return;\s*\/\/ Panggilan 3[\s\S]*?speakSingleRepetition\(item, 3, 0, \(\) => \{[\s\S]*?start10SecondInterStudentDelay\(item\);\s*\}\);\s*\}\);/,
    \`speakSingleRepetition(item, 2, 0, () => {
                if (item.status !== 'calling' || isQueuePaused) return;
                start10SecondInterStudentDelay(item);
            });\`
);
console.log("Removed 3rd repetition.");

// 2b. Speed up voice
appJs = appJs.replace(/audio\.playbackRate = 1\.05;/, 'audio.playbackRate = 1.1;');
console.log("Sped up voice to 1.1x.");

// 2c. Add global history state and logic
if (!appJs.includes('let localHistoryState = []')) {
    appJs = appJs.replace(
        /let isFirebaseOnline = false;/,
        \`let isFirebaseOnline = false;
    let localHistoryState = [];\`
    );

    // Initial load of history on firebase init
    appJs = appJs.replace(
        /fetchFirebaseQueue\(\);/,
        \`fetchFirebaseQueue();
                fetchHistoryOnLoad();\`
    );

    // Implementation of fetchHistoryOnLoad and history UI logic
    const historyLogic = \`
    async function fetchHistoryOnLoad() {
        if (!db) return;
        try {
            const snapshot = await db.collection('callHistory').orderBy('timestamp', 'desc').limit(50).get();
            localHistoryState = [];
            snapshot.forEach(doc => localHistoryState.push({ id: doc.id, ...doc.data() }));
            renderMainHistoryUI();
        } catch(e) { console.error(e); }
    }

    function renderMainHistoryUI() {
        const mainList = document.getElementById('mainHistoryList');
        const emptyState = document.getElementById('emptyHistoryState');
        if (!mainList || !emptyState) return;

        if (localHistoryState.length === 0) {
            mainList.innerHTML = '';
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            mainList.innerHTML = localHistoryState.map(h => \`
                <div class="history-item" style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0; align-items: center; background: white; border-radius: 8px; margin-bottom: 8px; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
                    <div>
                        <div style="font-weight: 600; color: #1e293b;">\${h.studentName}</div>
                        <div style="font-size: 0.8rem; color: #64748b;">Kelas \${h.className} &bull; \${h.timeString}</div>
                    </div>
                    <div style="font-size: 0.8rem; background: #e0f2fe; color: #0284c7; padding: 4px 8px; border-radius: 4px; font-weight: 600;">
                        Selesai
                    </div>
                </div>
            \`).join('');
        }
    }

    const btnManualClearHistory = document.getElementById('btnManualClearHistory');
    if (btnManualClearHistory) {
        btnManualClearHistory.addEventListener('click', async () => {
            if (!confirm('Hapus semua riwayat pemanggilan?')) return;
            if (!db) return;
            try {
                const snapshot = await db.collection('callHistory').get();
                const batch = db.batch();
                snapshot.forEach(doc => batch.delete(doc.ref));
                await batch.commit();
                localHistoryState = [];
                renderMainHistoryUI();
                alert('Riwayat berhasil dibersihkan.');
            } catch(e) {
                console.error(e);
                alert('Gagal menghapus riwayat');
            }
        });
    }
    \`;
    
    appJs = appJs.replace(
        /async function renderHistory/,
        historyLogic + '\\n\\n    async function renderHistory'
    );

    // Push to localHistoryState when a student is called
    appJs = appJs.replace(
        /db\.collection\('callHistory'\)\.add\(\{[\s\S]*?timeString: timeStr\s*\}\);/,
        \`const newHist = {
                        studentId: student.id,
                        studentName: student.name,
                        className: student.class,
                        timestamp: now,
                        dateString: todayStr,
                        timeString: timeStr
                    };
                    db.collection('callHistory').add(newHist).then(docRef => {
                        localHistoryState.unshift({ id: docRef.id, ...newHist });
                        renderMainHistoryUI();
                    });\`
    );
    console.log("Added live history UI logic.");
}

fs.writeFileSync('app.js', appJs);
console.log('Successfully completed all refactors for history, 2x call, and 1.1x speed.');
