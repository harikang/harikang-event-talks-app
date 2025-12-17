document.addEventListener('DOMContentLoaded', () => {
    const scheduleContainer = document.getElementById('schedule-container');
    const searchInput = document.getElementById('searchInput');
    let allTalks = [];

    // --- Time and Schedule Logic ---
    function formatTime(date) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    function generateSchedule(talks) {
        const schedule = [];
        const startTime = new Date();
        startTime.setHours(10, 0, 0, 0); // Event starts at 10:00 AM

        let currentTime = new Date(startTime);

        talks.forEach((talk, index) => {
            // Add the talk slot
            const talkStartTime = new Date(currentTime);
            const talkEndTime = new Date(talkStartTime.getTime() + talk.duration * 60000);
            schedule.push({
                type: 'talk',
                startTime: formatTime(talkStartTime),
                endTime: formatTime(talkEndTime),
                data: talk
            });

            // Move current time to the end of the talk
            currentTime = talkEndTime;

            // Add lunch break after the 3rd talk
            if (index === 2) {
                const lunchStartTime = new Date(currentTime);
                const lunchEndTime = new Date(lunchStartTime.getTime() + 60 * 60000); // 1-hour lunch
                schedule.push({
                    type: 'break',
                    name: 'Lunch Break',
                    startTime: formatTime(lunchStartTime),
                    endTime: formatTime(lunchEndTime)
                });
                currentTime = lunchEndTime;
            }
            
            // Add a 10-minute transition break after each talk (except the last one)
            if (index < talks.length - 1) {
                const breakStartTime = new Date(currentTime);
                const breakEndTime = new Date(breakStartTime.getTime() + 10 * 60000);
                schedule.push({
                    type: 'break',
                    name: 'Transition',
                    startTime: formatTime(breakStartTime),
                    endTime: formatTime(breakEndTime)
                });
                currentTime = breakEndTime;
            }
        });
        return schedule;
    }

    // --- Rendering Logic ---
    function renderSchedule(schedule) {
        scheduleContainer.innerHTML = ''; // Clear existing content
        if (schedule.length === 0) {
            scheduleContainer.innerHTML = '<div class="loading">No talks match your search.</div>';
            return;
        }

        schedule.forEach(item => {
            let scheduleItemHtml;
            if (item.type === 'talk') {
                scheduleItemHtml = `
                    <div class="schedule-item" data-categories="${item.data.category.join(',').toLowerCase()}">
                        <div class="time-panel">
                            <span>${item.startTime}</span>
                            <span>-</span>
                            <span>${item.endTime}</span>
                        </div>
                        <div class="details-panel">
                            <h3>${item.data.title}</h3>
                            <div class="speakers">${item.data.speakers.join(', ')}</div>
                            <p>${item.data.description}</p>
                            <div class="category-tags">
                                ${item.data.category.map(cat => `<span class="tag">${cat}</span>`).join('')}
                            </div>
                        </div>
                    </div>
                `;
            } else { // 'break'
                scheduleItemHtml = `
                    <div class="break-item">
                        ${item.name} (${item.startTime} - ${item.endTime})
                    </div>
                `;
            }
            scheduleContainer.insertAdjacentHTML('beforeend', scheduleItemHtml);
        });
    }

    // --- Search Logic ---
    function filterTalks() {
        const query = searchInput.value.toLowerCase().trim();
        const scheduleItems = scheduleContainer.querySelectorAll('.schedule-item');

        scheduleItems.forEach(item => {
            const categories = item.dataset.categories;
            if (categories.includes(query)) {
                item.style.display = 'flex';
            } else {
                item.style.display = 'none';
            }
        });
    }

    // --- Initialization ---
    async function init() {
        try {
            const response = await fetch('/api/talks');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            allTalks = await response.json();
            const fullSchedule = generateSchedule(allTalks);
            renderSchedule(fullSchedule);
        } catch (error) {
            scheduleContainer.innerHTML = `<div class="loading">Error: Could not load schedule data. ${error.message}</div>`;
            console.error("Failed to fetch talks:", error);
        }
    }

    searchInput.addEventListener('input', filterTalks);
    init();
});