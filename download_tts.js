const fs = require('fs');
const path = require('path');
const googleTTS = require('google-tts-api');

// The student data
const d = require('./data.json').fields.classes.mapValue.fields;
const SAMPLE_NAMES = {};
for (let c in d) {
    SAMPLE_NAMES[c] = (d[c].arrayValue.values || []).map(v => v.mapValue.fields.name.stringValue);
}

const audioDir = path.join(__dirname, 'audio');
if (!fs.existsSync(audioDir)) {
    fs.mkdirSync(audioDir);
}

// Ensure safe filenames
function sanitizeFileName(name) {
    return name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
}

async function downloadTTS() {
    console.log("Starting TTS download...");
    let total = 0;
    for (let className in SAMPLE_NAMES) {
        total += SAMPLE_NAMES[className].length;
    }
    let count = 0;

    for (let className in SAMPLE_NAMES) {
        const students = SAMPLE_NAMES[className];
        for (let studentName of students) {
            count++;
            const text = `${studentName} kelas ${className}`;
            const fileName = sanitizeFileName(`${className}_${studentName}`) + '.mp3';
            const filePath = path.join(audioDir, fileName);

            if (fs.existsSync(filePath)) {
                console.log(`[${count}/${total}] Already exists: ${fileName}`);
                continue;
            }

            try {
                // Get URL
                const url = googleTTS.getAudioUrl(text, {
                    lang: 'id',
                    slow: false,
                    host: 'https://translate.google.com',
                });

                // Download
                const res = await fetch(url);
                const buffer = await res.arrayBuffer();
                fs.writeFileSync(filePath, Buffer.from(buffer));
                
                console.log(`[${count}/${total}] Downloaded: ${fileName}`);
                // Small delay to prevent rate limit
                await new Promise(resolve => setTimeout(resolve, 500));
            } catch (err) {
                console.error(`Error downloading ${fileName}:`, err.message);
            }
        }
    }
    console.log("Finished downloading all audio!");
}

downloadTTS();
