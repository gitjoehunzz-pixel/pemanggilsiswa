const fs = require('fs');

let content = fs.readFileSync('app.js', 'utf8');

// Fix addToQueue
content = content.replace(
/if \(isFirebaseOnline && db\) \{\s*db\.collection\('callQueue'\)\.doc\(queueId\)\.set\(queueItem\)\s*\.catch\(err => console\.error\("Firestore add error:", err\)\);\s*\} else \{\s*callQueue\.push\(queueItem\);\s*saveQueueData\(\);\s*renderQueueList\(\);\s*renderStudentTable\(\);\s*if \(isAudioModeActive\) triggerQueueProcessing\(\);\s*\}/,
`callQueue.push(queueItem);
        saveQueueData();
        renderQueueList();
        renderStudentTable();
        if (isAudioModeActive) triggerQueueProcessing();
        
        if (isFirebaseOnline && db) {
            db.collection('callQueue').doc(queueId).set(queueItem)
                .catch(err => console.error("Firestore add error:", err));
        }`
);

// Fix removeFromQueue
content = content.replace(
/if \(isFirebaseOnline && db\) \{\s*db\.collection\('callQueue'\)\.doc\(queueId\)\.delete\(\)\s*\.catch\(err => console\.error\("Firestore delete error:", err\)\);\s*\} else \{([\s\S]*?)renderStudentTable\(\);\s*\}\s*\}/,
`$1renderStudentTable();
        
        if (isFirebaseOnline && db) {
            db.collection('callQueue').doc(queueId).delete()
                .catch(err => console.error("Firestore delete error:", err));
        }
    }`
);

// Fix btnClearQueue click listener
// Let's check how btnClearQueue clears the queue
content = content.replace(
/btnClearQueue\.addEventListener\('click', \(\) => \{([\s\S]*?)if \(isFirebaseOnline && db\) \{[\s\S]*?db\.collection\('callQueue'\)[\s\S]*?\} else \{\s*callQueue = \[\];\s*saveQueueData\(\);\s*renderQueueList\(\);\s*renderStudentTable\(\);\s*\}\s*\}\);\s*\}\);/,
`btnClearQueue.addEventListener('click', () => {
        requireAdminAuth(() => {
            customConfirm("Yakin ingin menghapus SEMUA antrian?", (isYes) => {
                if (isYes) {
                    cancelCurrentSpeechAndTimers();
                    isQueueProcessing = false;
                    activeQueueItem = null;
                    announcementBanner.classList.add('hidden');
                    
                    const oldQueue = [...callQueue];
                    callQueue = [];
                    saveQueueData();
                    renderQueueList();
                    renderStudentTable();

                    if (isFirebaseOnline && db) {
                        const batch = db.batch();
                        oldQueue.forEach(q => {
                            batch.delete(db.collection('callQueue').doc(q.queueId));
                        });
                        batch.commit().catch(e => console.error(e));
                    }
                }
            });
        });
    });`
);

fs.writeFileSync('app.js', content);
console.log('Successfully applied queue refactor fixes.');
