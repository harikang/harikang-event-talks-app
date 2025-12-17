const fs = require('fs').promises;
const path = require('path');

async function build() {
    try {
        console.log('Starting build...');

        // 1. Read all necessary files
        const htmlTemplate = await fs.readFile(path.join(__dirname, 'public', 'index.html'), 'utf-8');
        const cssContent = await fs.readFile(path.join(__dirname, 'public', 'style.css'), 'utf-8');
        let jsContent = await fs.readFile(path.join(__dirname, 'public', 'script.js'), 'utf-8');
        const talksData = await fs.readFile(path.join(__dirname, 'talks.json'), 'utf-8');

        // 2. Modify the JavaScript to embed the talk data directly
        // This replaces the entire init() function with one that uses a local variable.
        const talksJsonString = JSON.stringify(JSON.parse(talksData), null, 4);
        const replacementInitFunction = `
    // --- Initialization ---
    async function init() {
        try {
            allTalks = ${talksJsonString};
            const fullSchedule = generateSchedule(allTalks);
            renderSchedule(fullSchedule);
        } catch (error) {
scheduleContainer.innerHTML = '<div class="loading">Error: Could not load schedule data. ' + error.message + '</div>';
            console.error("Failed to process talks:", error);
        }
    }
        `;
        
        jsContent = jsContent.replace(/\/\/ --- Initialization ---(.|\n)*init\(\);/m, replacementInitFunction + '\n    init();');


        // 3. Replace links and scripts in the HTML template
        let finalHtml = htmlTemplate.replace(
            '<link rel="stylesheet" href="style.css">',
            `<style>\n${cssContent}\n</style>`
        );

        finalHtml = finalHtml.replace(
            '<script src="script.js"></script>',
            `<script>\n${jsContent}\n</script>`
        );

        // 4. Create a dist directory if it doesn't exist and write the final file
        const distDir = path.join(__dirname, 'dist');
        try {
            await fs.mkdir(distDir);
            console.log('Created dist directory.');
        } catch (e) {
            if (e.code !== 'EEXIST') throw e;
        }

        await fs.writeFile(path.join(distDir, 'index.html'), finalHtml);
        
        console.log('Build successful! The serverless file is available at event-website/dist/index.html');

    } catch (error) {
        console.error('An error occurred during the build process:', error);
    }
}

build();
