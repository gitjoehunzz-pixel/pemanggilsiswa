const fs = require('fs');

let content = fs.readFileSync('app.js', 'utf8');

// 1. Fix TTS: Use native SpeechSynthesis instead of Google Translate API which blocks cross-origin requests.
content = content.replace(
    /function speakFallbackAudioTTS\([\s\S]*?\}, 600\);\s*\}/,
    `function speakNativeTTS(text, postDelayMs, item, repNumber, onFinish) {
        playChimeSound();
        
        setTimeout(() => {
            if (item.status !== 'calling' || isQueuePaused) {
                if (onFinish) onFinish();
                return;
            }

            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'id-ID';
            utterance.rate = 0.9;
            
            const bestVoice = getBestIndonesianVoice();
            if (bestVoice) {
                utterance.voice = bestVoice;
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

            utterance.onend = finish;
            utterance.onerror = (e) => {
                console.warn("Native TTS Error:", e);
                finish();
            };

            window.speechSynthesis.speak(utterance);
        }, 600);
    }`
);

// Update calls to speakFallbackAudioTTS to speakNativeTTS
content = content.replace(/speakFallbackAudioTTS/g, 'speakNativeTTS');

// Remove the condition that tries to call fallback instead of native
content = content.replace(
    /const bestVoice = getBestIndonesianVoice\(\);\s*\/\/ If native Indonesian voice exists[\s\S]*?speakNativeTTS\(textToSpeak, postDelayMs, item, repNumber, onFinish\);\s*\}/,
    `speakNativeTTS(textToSpeak, postDelayMs, item, repNumber, onFinish);
    }`
);

// 2. Fix History: Change checkAndClearOldHistory to clear if older than 2 hours
content = content.replace(
    /async function checkAndClearOldHistory\(\) \{[\s\S]*?catch \(err\)/,
    `async function checkAndClearOldHistory() {
        if (!isFirebaseOnline || !db) return;
        try {
            const snapshot = await db.collection('callHistory').get();
            if (snapshot.empty) return;
            
            const batch = db.batch();
            let hasOld = false;
            const now = Date.now();
            const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
            
            snapshot.forEach(doc => {
                const data = doc.data();
                // Check if older than 2 hours
                if (now - data.timestamp > TWO_HOURS_MS) {
                    batch.delete(doc.ref);
                    hasOld = true;
                }
            });
            
            if (hasOld) {
                await batch.commit();
                console.log("Old history (older than 2 hours) cleared.");
            }
        } catch (err)`
);

// Update renderHistory to not restrict to today only, because we delete older than 2 hours anyway
content = content.replace(
    /const todayStr = new Date\(\)\.toLocaleDateString\('id-ID', \{ timeZone: 'Asia\/Jakarta' \}\);\s*const snapshot = await db\.collection\('callHistory'\)\s*\.where\('dateString', '==', todayStr\)\s*\.orderBy\('timestamp', 'desc'\)\s*\.get\(\);/,
    `const snapshot = await db.collection('callHistory')
                .orderBy('timestamp', 'desc')
                .get();`
);

fs.writeFileSync('app.js', content);
console.log("Successfully fixed TTS and History 2-hours logic");
