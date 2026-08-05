const fs = require('fs');

let content = fs.readFileSync('app.js', 'utf8');

// 1. Remove listenToRealtimeStudentsMaster
content = content.replace(/function listenToRealtimeStudentsMaster\(\) \{[\s\S]*?console\.warn\("Realtime master data listener error:", err\);\n\s*\}\);\n\s*\}/, 
`async function fetchStudentsByClass(cls, forceRefresh = false) {
        if (!isFirebaseOnline || !db) return;
        // Pagination / Caching: If we already have data and not forcing, skip.
        if (!forceRefresh && studentsData[cls] && studentsData[cls].length > 0) return;

        try {
            const snapshot = await db.collection('students')
                .where('class', '==', cls)
                .limit(30)
                .get();
            
            const students = [];
            snapshot.forEach(doc => students.push(doc.data()));
            
            studentsData[cls] = students;
            saveDataLocal();
            
            renderClassGrid();
            renderClassModalGrid();
            renderStudentTable();
            if (typeof adminStudentTableBody !== 'undefined' && typeof adminDashboardModal !== 'undefined' && adminDashboardModal && !adminDashboardModal.classList.contains('hidden')) {
                renderAdminManageTable();
            }
        } catch (err) {
            console.error("Firestore fetch class error:", err);
        }
    }`);

// 2. Remove listenToRealtimeQueue and replace with fetchQueue
content = content.replace(/function listenToRealtimeQueue\(\) \{[\s\S]*?console\.warn\("Realtime listener error:", err\);\n\s*\}\);\n\s*\}/,
`async function fetchFirebaseQueue() {
        if (!isFirebaseOnline || !db) return;
        try {
            const snapshot = await db.collection('callQueue').get();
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
        } catch (err) {
            console.error("Firestore queue fetch error:", err);
        }
    }`);

// 3. Update initFirebase to NOT use realtime listeners for fetch
content = content.replace(/listenToRealtimeQueue\(\);/g, 'fetchFirebaseQueue();');
content = content.replace(/listenToRealtimeStudentsMaster\(\);/g, ''); // we fetch per class now

// 4. Update saveData to only do local, we'll do individual saves where needed
content = content.replace(/function saveData\(\) \{[\s\S]*?catch\(err => console\.error\("Firestore master data save error:", err\)\);\n\s*\}\n\s*\}/,
`function saveData() {
        saveDataLocal();
    }`);

// 5. Update markStudentAsCalledInDatabase to save individually to Firebase
content = content.replace(/function markStudentAsCalledInDatabase\(studentId, className\) \{[\s\S]*?saveData\(\);\n\s*\}\n\s*\}\n\s*\}/,
`function markStudentAsCalledInDatabase(studentId, className) {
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
    }`);

// 6. Update openClassStudentsModal to trigger fetch
content = content.replace(/function openClassStudentsModal\(cls\) \{([\s\S]*?)renderClassModalGrid\(\);\n\s*\}/,
`function openClassStudentsModal(cls) {
        currentSelectedClass = cls;
        classModalTitle.textContent = \`Pilih Siswa Kelas \${cls}\`;
        classModalSearchInput.value = '';
        classStudentsModal.classList.remove('hidden');
        renderClassModalGrid();
        
        fetchStudentsByClass(cls);
    }`);

// 7. Update addSingleStudent
content = content.replace(/function addSingleStudent\(name, cls\) \{([\s\S]*?)saveData\(\);/,
`function addSingleStudent(name, cls) {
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
`);

// 8. Update addBatchStudents
content = content.replace(/function addBatchStudents\(textNames, cls\) \{([\s\S]*?)saveData\(\);/,
`function addBatchStudents(textNames, cls) {
        const names = textNames.split('\\n').map(n => n.trim()).filter(n => n.length > 0);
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
`);

// 9. Update deleteStudent
content = content.replace(/function deleteStudent\(id, cls\) \{([\s\S]*?)studentsData\[cls\] = studentsData\[cls\]\.filter\(s => s\.id !== id\);\n\s*saveData\(\);/,
`function deleteStudent(id, cls) {
        customConfirm("Apakah Anda yakin ingin menghapus nama siswa ini?", (isYes) => {
            if (isYes) {
                studentsData[cls] = studentsData[cls].filter(s => s.id !== id);
                saveDataLocal();
                
                if (isFirebaseOnline && db) {
                    db.collection('students').doc(id).delete().catch(e => console.error(e));
                }
`);

// 10. Update edit form submit
content = content.replace(/studentsData\[cls\]\[studentIndex\]\.name = newName;\n\s*saveData\(\);/,
`studentsData[cls][studentIndex].name = newName;
                saveDataLocal();
                if (isFirebaseOnline && db) {
                    db.collection('students').doc(id).update({ name: newName }).catch(e => console.error(e));
                }`);
                
// 11. Update btnClearClassData
content = content.replace(/studentsData\[currentSelectedClass\] = \[\];\n\s*saveData\(\);/,
`const classToClear = currentSelectedClass;
                const studentsToClear = studentsData[classToClear] || [];
                studentsData[classToClear] = [];
                saveDataLocal();
                
                if (isFirebaseOnline && db) {
                    // Note: Firestore batch limit is 500
                    const batch = db.batch();
                    studentsToClear.forEach(st => {
                        batch.delete(db.collection('students').doc(st.id));
                    });
                    batch.commit().catch(e => console.error(e));
                }`);

fs.writeFileSync('app.js', content);
console.log('Successfully refactored app.js');
