const fs = require('fs');

let appJs = fs.readFileSync('app.js', 'utf8');

const regex = /function start10SecondInterStudentDelay\(item\) \{[\s\S]*?\}, 10000\);\s*\}/;

const replacement = \`function start10SecondInterStudentDelay(item) {
        delayCountdownBar.classList.add('hidden');

        // Complete current item
        item.status = 'completed';
        updateQueueStatusInFirestore(item.queueId, 'completed', item.currentRepetition);
        markStudentAsCalledInDatabase(item.studentId, item.className);
        saveQueueData();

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
    }\`;

appJs = appJs.replace(regex, replacement);

fs.writeFileSync('app.js', appJs);
console.log("Successfully fixed start10SecondInterStudentDelay");
