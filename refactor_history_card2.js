const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf8');

const historyHtml = "\n" +
"                <div class=\"queue-card history-card-inline\" style=\"margin-top: 20px; background: #f8fafc; border: 1px solid #e2e8f0;\">\n" +
"                    <div class=\"queue-header\">\n" +
"                        <div class=\"queue-title-group\">\n" +
"                            <div class=\"queue-title-icon\" style=\"background: #fbbf24;\">\n" +
"                                <i class=\"fa-solid fa-clock-rotate-left\"></i>\n" +
"                            </div>\n" +
"                            <div>\n" +
"                                <h2>Riwayat Pemanggilan Harian</h2>\n" +
"                                <p>Akan otomatis terhapus setelah 2 jam</p>\n" +
"                            </div>\n" +
"                        </div>\n" +
"                        <div class=\"queue-actions\">\n" +
"                            <button class=\"btn-queue-control btn-clear\" id=\"btnManualClearHistory\" title=\"Hapus Riwayat Sekarang\">\n" +
"                                <i class=\"fa-solid fa-trash-can\"></i> Bersihkan Manual\n" +
"                            </button>\n" +
"                        </div>\n" +
"                    </div>\n" +
"                    <div class=\"queue-list-wrapper\">\n" +
"                        <div class=\"queue-list\" id=\"mainHistoryList\">\n" +
"                            <!-- Populated by JS -->\n" +
"                        </div>\n" +
"                        <div class=\"empty-queue-state\" id=\"emptyHistoryState\">\n" +
"                            <i class=\"fa-solid fa-clock\" style=\"color: #cbd5e1;\"></i>\n" +
"                            <p>Belum ada riwayat pemanggilan.</p>\n" +
"                        </div>\n" +
"                    </div>\n" +
"                </div>\n";

if (!html.includes('mainHistoryList')) {
    html = html.replace(
        "                    </div>\n                </div>\n            </section>\n        </main>",
        "                    </div>\n                </div>\n" + historyHtml + "            </section>\n        </main>"
    );
    fs.writeFileSync('index.html', html);
    console.log("Added History UI to index.html");
}

let appJs = fs.readFileSync('app.js', 'utf8');

if (!appJs.includes('let localHistoryState = []')) {
    appJs = appJs.replace(
        "let isFirebaseOnline = false;",
        "let isFirebaseOnline = false;\n    let localHistoryState = [];"
    );

    appJs = appJs.replace(
        "fetchFirebaseQueue();",
        "fetchFirebaseQueue();\n                fetchHistoryOnLoad();"
    );

    const historyLogic = "    async function fetchHistoryOnLoad() {\n" +
    "        if (!db) return;\n" +
    "        try {\n" +
    "            const snapshot = await db.collection('callHistory').orderBy('timestamp', 'desc').limit(50).get();\n" +
    "            localHistoryState = [];\n" +
    "            snapshot.forEach(doc => localHistoryState.push({ id: doc.id, ...doc.data() }));\n" +
    "            renderMainHistoryUI();\n" +
    "        } catch(e) { console.error(e); }\n" +
    "    }\n\n" +
    "    function renderMainHistoryUI() {\n" +
    "        const mainList = document.getElementById('mainHistoryList');\n" +
    "        const emptyState = document.getElementById('emptyHistoryState');\n" +
    "        if (!mainList || !emptyState) return;\n\n" +
    "        if (localHistoryState.length === 0) {\n" +
    "            mainList.innerHTML = '';\n" +
    "            emptyState.classList.remove('hidden');\n" +
    "        } else {\n" +
    "            emptyState.classList.add('hidden');\n" +
    "            mainList.innerHTML = localHistoryState.map(h => {\n" +
    "                return `<div class=\"history-item\" style=\"display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0; align-items: center; background: white; border-radius: 8px; margin-bottom: 8px; box-shadow: 0 1px 2px rgba(0,0,0,0.05);\">\n" +
    "                    <div>\n" +
    "                        <div style=\"font-weight: 600; color: #1e293b;\">${h.studentName}</div>\n" +
    "                        <div style=\"font-size: 0.8rem; color: #64748b;\">Kelas ${h.className} &bull; ${h.timeString}</div>\n" +
    "                    </div>\n" +
    "                    <div style=\"font-size: 0.8rem; background: #e0f2fe; color: #0284c7; padding: 4px 8px; border-radius: 4px; font-weight: 600;\">\n" +
    "                        Selesai\n" +
    "                    </div>\n" +
    "                </div>`;\n" +
    "            }).join('');\n" +
    "        }\n" +
    "    }\n\n" +
    "    const btnManualClearHistory = document.getElementById('btnManualClearHistory');\n" +
    "    if (btnManualClearHistory) {\n" +
    "        btnManualClearHistory.addEventListener('click', async () => {\n" +
    "            if (!confirm('Hapus semua riwayat pemanggilan?')) return;\n" +
    "            if (!db) return;\n" +
    "            try {\n" +
    "                const snapshot = await db.collection('callHistory').get();\n" +
    "                const batch = db.batch();\n" +
    "                snapshot.forEach(doc => batch.delete(doc.ref));\n" +
    "                await batch.commit();\n" +
    "                localHistoryState = [];\n" +
    "                renderMainHistoryUI();\n" +
    "                alert('Riwayat berhasil dibersihkan.');\n" +
    "            } catch(e) {\n" +
    "                console.error(e);\n" +
    "                alert('Gagal menghapus riwayat');\n" +
    "            }\n" +
    "        });\n" +
    "    }\n\n";
    
    appJs = appJs.replace(
        "async function renderHistory() {",
        historyLogic + "    async function renderHistory() {"
    );

    appJs = appJs.replace(
        /db\.collection\('callHistory'\)\.add\(\{[\s\S]*?timeString: timeStr\s*\}\);/,
        "const newHist = {\n" +
        "                        studentId: student.id,\n" +
        "                        studentName: student.name,\n" +
        "                        className: student.class,\n" +
        "                        timestamp: now,\n" +
        "                        dateString: todayStr,\n" +
        "                        timeString: timeStr\n" +
        "                    };\n" +
        "                    db.collection('callHistory').add(newHist).then(docRef => {\n" +
        "                        localHistoryState.unshift({ id: docRef.id, ...newHist });\n" +
        "                        renderMainHistoryUI();\n" +
        "                    });"
    );
    console.log("Added live history UI logic.");
}

fs.writeFileSync('app.js', appJs);
console.log('Successfully added history UI logic.');
