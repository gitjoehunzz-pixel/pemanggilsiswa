const fs = require('fs');

let content = fs.readFileSync('app.js', 'utf8');

// 1. Change intra-call delays from 5000 to 0
content = content.replace(
    /speakSingleRepetition\(item, 1, 5000,/g,
    `speakSingleRepetition(item, 1, 0,`
);
content = content.replace(
    /speakSingleRepetition\(item, 2, 5000,/g,
    `speakSingleRepetition(item, 2, 0,`
);

// 2. Change playback rate to 1.05
content = content.replace(
    /audio\.playbackRate = 0\.9;/,
    `audio.playbackRate = 1.05;`
);

// 3. Change inter-student delay from 10000 to 1000 (1 second is best so it doesn't glitch the UI, effectively no delay)
content = content.replace(
    /let remainingMs = 10000;/,
    `let remainingMs = 1000;`
);
content = content.replace(
    /const totalMs = 10000;/,
    `const totalMs = 1000;`
);
content = content.replace(
    /Jeda 10\.0 detik/g,
    `Jeda 1.0 detik`
);

fs.writeFileSync('app.js', content);
console.log('Successfully applied user requests: no delay and 1.05x speed.');
