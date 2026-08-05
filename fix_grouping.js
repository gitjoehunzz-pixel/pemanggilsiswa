const fs = require('fs');

let appJs = fs.readFileSync('app.js', 'utf8');

const regex = /function renderMainHistoryUI\(\) \{[\s\S]*?    \}/;

const replacement = \`function renderMainHistoryUI() {
        const mainList = document.getElementById('mainHistoryList');
        const emptyState = document.getElementById('emptyHistoryState');
        if (!mainList || !emptyState) return;

        if (localHistoryState.length === 0) {
            mainList.innerHTML = '';
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            
            // Group by class
            const grouped = {};
            localHistoryState.forEach(h => {
                const cName = h.className || 'Tanpa Kelas';
                if (!grouped[cName]) grouped[cName] = [];
                grouped[cName].push(h);
            });

            const sortedClasses = Object.keys(grouped).sort();

            let htmlStr = '';
            sortedClasses.forEach(cName => {
                htmlStr += \`<div style="margin-top: 15px; margin-bottom: 10px;">
                    <div style="font-weight: bold; color: #334155; padding-bottom: 5px; border-bottom: 2px solid #e2e8f0; margin-bottom: 10px; font-size: 1.1rem;">
                        <i class="fa-solid fa-users" style="color: #64748b; margin-right: 5px;"></i> Kelas \${cName}
                    </div>\`;
                
                htmlStr += grouped[cName].map(h => {
                    return \`<div class="history-item" style="display: flex; justify-content: space-between; padding: 10px 12px; border: 1px solid #e2e8f0; align-items: center; background: white; border-radius: 6px; margin-bottom: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">
                        <div>
                            <div style="font-weight: 600; color: #1e293b;">\${h.studentName}</div>
                            <div style="font-size: 0.8rem; color: #64748b;">\${h.timeString}</div>
                        </div>
                        <div style="font-size: 0.75rem; background: #e0f2fe; color: #0284c7; padding: 3px 6px; border-radius: 4px; font-weight: 600;">
                            <i class="fa-solid fa-check"></i>
                        </div>
                    </div>\`;
                }).join('');
                
                htmlStr += \`</div>\`;
            });

            mainList.innerHTML = htmlStr;
        }
    }\`;

appJs = appJs.replace(regex, replacement);

fs.writeFileSync('app.js', appJs);
console.log("Successfully added grouping to renderMainHistoryUI");
