const fs = require('fs');

let content = fs.readFileSync('app.js', 'utf8');

// Replace speakFallbackAudioTTS URL logic
content = content.replace(
    /\/\/ OFFLINE MODE: Use pre-downloaded local MP3 files\s*const fileName = sanitizeFileName\([^)]+\) \+ '\.mp3';\s*const ttsUrl = `audio\/\$\{fileName\}`;/,
    `// ONLINE MODE: Generate voice dynamically using Google Translate TTS API
            // It matches the exact voice of the old MP3s but works for ANY student name dynamically!
            const ttsUrl = \`https://translate.google.com/translate_tts?ie=UTF-8&q=\${encodeURIComponent(text)}&tl=id&client=tw-ob\`;`
);

// We should also remove the previous audio.onerror handler which assumed local files missing
content = content.replace(
    /audio\.onerror = \(e\) => \{\s*console\.warn\("Offline Audio TTS not found, finishing step:", e\);\s*finish\(\);\s*\};/,
    `audio.onerror = (e) => {
                console.warn("Google TTS Error, finishing step:", e);
                finish();
            };`
);

// Let's also verify that we actually replaced it.
if (content.includes('translate.google.com/translate_tts')) {
    fs.writeFileSync('app.js', content);
    console.log('Successfully updated TTS engine to use Dynamic Google TTS API!');
} else {
    console.log('Failed to match the regex.');
}
