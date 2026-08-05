const fs = require('fs');

// 1. Add meta referrer no-referrer to index.html to allow Google TTS Audio Fetching
let html = fs.readFileSync('index.html', 'utf8');
if (!html.includes('meta name="referrer"')) {
    html = html.replace(
        /<meta name="viewport" content="width=device-width, initial-scale=1\.0">/,
        `<meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <meta name="referrer" content="no-referrer">`
    );
    fs.writeFileSync('index.html', html);
    console.log("Added no-referrer meta tag to index.html");
}

// 2. Modify app.js to use Google TTS via Audio instead of Native SpeechSynthesis
let appJs = fs.readFileSync('app.js', 'utf8');

// Replace speakNativeTTS back to speakGoogleTTS using Audio element
appJs = appJs.replace(
    /function speakNativeTTS\([\s\S]*?window\.speechSynthesis\.speak\(utterance\);\s*\}, 600\);\s*\}/,
    `function speakGoogleTTS(text, postDelayMs, item, repNumber, onFinish) {
        playChimeSound();
        
        setTimeout(() => {
            if (item.status !== 'calling' || isQueuePaused) {
                if (onFinish) onFinish();
                return;
            }

            // Fallback back to Google TTS with no-referrer
            const ttsUrl = \`https://translate.google.com/translate_tts?ie=UTF-8&q=\${encodeURIComponent(text)}&tl=id&client=tw-ob\`;
            const audio = new Audio(ttsUrl);
            audio.playbackRate = 0.9;
            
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

            audio.onended = finish;
            audio.onerror = (e) => {
                console.warn("Google TTS Error:", e);
                // Try native synthesis as absolute fallback
                try {
                    const utterance = new SpeechSynthesisUtterance(text);
                    utterance.lang = 'id-ID';
                    utterance.onend = finish;
                    utterance.onerror = finish;
                    window.speechSynthesis.speak(utterance);
                } catch(err) {
                    finish();
                }
            };

            audio.play().catch(e => {
                console.warn("Audio play error:", e);
                audio.onerror(e);
            });
        }, 600);
    }`
);

// Update calls to speakNativeTTS to speakGoogleTTS
appJs = appJs.replace(/speakNativeTTS/g, 'speakGoogleTTS');

fs.writeFileSync('app.js', appJs);
console.log("Successfully reverted to Google TTS Audio engine with cross-origin fix");
