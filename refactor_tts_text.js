const fs = require('fs');

let content = fs.readFileSync('app.js', 'utf8');

// Change TTS text format from "${item.studentName} kelas ${formattedClass}" to "${item.studentName} ${formattedClass}"
content = content.replace(
    /const textToSpeak = `\$\{item\.studentName\} kelas \$\{formattedClass\}`;/g,
    `const textToSpeak = \`\$\{item.studentName\} \$\{formattedClass\}\`;`
);

fs.writeFileSync('app.js', content);
console.log('Successfully updated TTS text format to remove the word "kelas".');
