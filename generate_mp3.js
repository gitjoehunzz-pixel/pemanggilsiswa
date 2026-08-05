/**
 * Generate all MP3 TTS files for OFFLINE version
 * Format: {studentName} {formattedClassName}.mp3
 * Example: "Affandi Atharrizqi Ephifanio Satu A.mp3"
 */
const fs = require('fs');
const path = require('path');
const googleTTS = require('google-tts-api');

const data = require('./data.json');

// Parse data.json structure
const classFields = data.fields.classes.mapValue.fields;

const CLASS_MAP = {
    '1': 'Satu', '2': 'Dua', '3': 'Tiga',
    '4': 'Empat', '5': 'Lima', '6': 'Enam'
};

function formatClassName(cls) {
    const match = cls.trim().match(/^([1-6])([A-Za-z]+)$/i);
    if (match) {
        return `${CLASS_MAP[match[1]]} ${match[2].toUpperCase()}`;
    }
    return cls;
}

function sanitizeFileName(name) {
    return name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
}

const audioDir = path.join(__dirname, 'audio');
if (!fs.existsSync(audioDir)) {
    fs.mkdirSync(audioDir);
}

// Build list of all texts to generate
const tasks = [];
for (const className in classFields) {
    const students = (classFields[className].arrayValue.values || [])
        .map(v => v.mapValue.fields.name.stringValue);
    
    const formattedClass = formatClassName(className);
    
    for (const name of students) {
        const text = `${name} ${formattedClass}`;
        const fileName = sanitizeFileName(`${className}_${name}`) + '.mp3';
        tasks.push({ text, fileName, className, name });
    }
}

async function downloadAll() {
    console.log(`Total MP3 to generate: ${tasks.length}`);
    let count = 0;
    let skipped = 0;

    for (const task of tasks) {
        count++;
        const filePath = path.join(audioDir, task.fileName);

        // Force overwrite to fix the audio files
        // if (fs.existsSync(filePath)) {
        //     skipped++;
        //     console.log(`[${count}/${tasks.length}] SKIP (exists): ${task.fileName}`);
        //     continue;
        // }

        try {
            const url = googleTTS.getAudioUrl(task.text, {
                lang: 'id',
                slow: false,
                host: 'https://translate.google.com',
            });

            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const buffer = Buffer.from(await res.arrayBuffer());
            fs.writeFileSync(filePath, buffer);
            
            console.log(`[${count}/${tasks.length}] OK: ${task.fileName}`);
            await new Promise(r => setTimeout(r, 400)); // anti rate-limit
        } catch (err) {
            console.error(`[${count}/${tasks.length}] FAIL: ${task.fileName} - ${err.message}`);
        }
    }

    console.log(`\nDone! Generated: ${count - skipped}, Skipped: ${skipped}, Total: ${tasks.length}`);
}

downloadAll();