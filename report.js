/**
 * Gaming Buddy AI - Match Report Renderer
 * Loads report.json and populates the HTML template with 4 tabs
 */

// Helper: Convert screenshot path to API URL (if serving via API)
function getScreenshotUrl(path) {
    if (!path) return '';
    if (window.REPORT_SESSION_ID) {
        // Extract the relative path after "screenshots/"
        const match = path.match(/screenshots\/(.+)/);
        if (match) {
            return `/api/coach/screenshot/${window.REPORT_SESSION_ID}/${match[1]}`;
        }
    }
    return path; // Local file - use as-is
}

// Helper: Convert clip video path to API URL (if serving via API)
function getClipUrl(clipNum) {
    if (window.REPORT_SESSION_ID) {
        return `/api/coach/clip/${window.REPORT_SESSION_ID}/${clipNum}`;
    }
    return `clips/original/clip_${String(clipNum).padStart(3, '0')}.mp4`;
}

// Tab switching function (global for onclick)
function showTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    // Deactivate all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    // Show selected tab
    document.getElementById(tabName + '-tab').classList.add('active');
    // Activate clicked button
    event.target.classList.add('active');
}

// Load and render the report
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Use injected URL if available (API serving), else local file
        const jsonUrl = window.REPORT_JSON_URL || 'report.json';
        const response = await fetch(jsonUrl);
        if (!response.ok) throw new Error('Failed to load report data');
        let data = await response.json();
        // API returns {session_id, report}, local file returns report directly
        if (data.report) data = data.report;
        renderReport(data);
    } catch (error) {
        showError(error.message);
    }
});

/**
 * Main render function
 */
function renderReport(data) {
    // Game name
    const gameNameEl = document.getElementById('game-name');
    if (gameNameEl && data.game_name) {
        gameNameEl.textContent = data.game_name;
    }

    // Grade
    renderGrade(data.final_analysis);

    // Quick stats (4 stats: duration, frames, live tips, deep clips)
    renderQuickStats(data);

    // Update tab button counts
    updateTabCounts(data);

    // === TAB 1: Summary ===
    renderFocusCard(data.final_analysis);
    renderTimeline(data.final_analysis);
    renderPlays(data.final_analysis);
    renderMissedOpportunities(data.final_analysis);
    renderTips(data.final_analysis);

    // === TAB 2: Live Tips ===
    renderLiveConfig(data.config);
    renderLiveTips(data.live_tips || []);

    // === TAB 3: Deep Analysis ===
    renderDeepConfig(data.config);
    renderDeepClips(data.clips || []);

    // === TAB 4: Video - already has static HTML ===

    // Footer
    renderFooter(data);
}

/**
 * Render the grade hero section
 */
function renderGrade(analysis) {
    const gradeEl = document.getElementById('grade-letter');
    const gradeReasonEl = document.getElementById('grade-reason');
    const resultLineEl = document.getElementById('result-line');

    if (gradeEl && analysis?.grade) {
        const grade = analysis.grade.toUpperCase();
        gradeEl.textContent = grade;
        gradeEl.className = 'grade-letter grade-' + grade.toLowerCase().charAt(0);
    }

    if (gradeReasonEl && analysis?.grade_reason) {
        gradeReasonEl.textContent = analysis.grade_reason;
    }

    if (resultLineEl && analysis?.match_result) {
        resultLineEl.textContent = analysis.match_result;
    }
}

/**
 * Render quick stats row (4 stats)
 */
function renderQuickStats(data) {
    // Duration
    const durationEl = document.getElementById('duration');
    if (durationEl && data.duration_seconds) {
        durationEl.textContent = data.duration_seconds + 's';
    }

    // Frames
    const framesEl = document.getElementById('frames-count');
    if (framesEl && data.total_frames) {
        framesEl.textContent = data.total_frames;
    }

    // Live tips count
    const liveEl = document.getElementById('live-tips-count');
    if (liveEl && data.live_tips) {
        liveEl.textContent = data.live_tips.length;
    }

    // Deep clips count
    const deepEl = document.getElementById('deep-clips-count');
    if (deepEl && data.clips) {
        deepEl.textContent = data.clips.length;
    }
}

/**
 * Update tab button text with counts
 */
function updateTabCounts(data) {
    const liveBtn = document.getElementById('live-tab-btn');
    if (liveBtn && data.live_tips) {
        liveBtn.textContent = `Live Tips (${data.live_tips.length})`;
    }

    const deepBtn = document.getElementById('deep-tab-btn');
    if (deepBtn && data.clips) {
        deepBtn.textContent = `Deep Analysis (${data.clips.length})`;
    }
}

/**
 * Render the focus card (primary improvement area)
 */
function renderFocusCard(analysis) {
    const focusEl = document.getElementById('focus-text');
    if (focusEl && analysis?.primary_focus) {
        focusEl.textContent = analysis.primary_focus;
    }
}

/**
 * Render timeline phases
 */
function renderTimeline(analysis) {
    if (!analysis?.timeline) return;

    const earlyEl = document.getElementById('timeline-early');
    const midEl = document.getElementById('timeline-mid');
    const lateEl = document.getElementById('timeline-late');

    if (earlyEl && analysis.timeline.early) {
        earlyEl.textContent = analysis.timeline.early;
    }
    if (midEl && analysis.timeline.mid) {
        midEl.textContent = analysis.timeline.mid;
    }
    if (lateEl && analysis.timeline.late) {
        lateEl.textContent = analysis.timeline.late;
    }
}

/**
 * Render good plays and mistakes
 */
function renderPlays(analysis) {
    // Good plays
    const goodContainer = document.getElementById('best-plays');
    if (goodContainer) {
        if (analysis?.good_plays?.length > 0) {
            goodContainer.innerHTML = analysis.good_plays.map(play =>
                `<div class="list-item good">${play}</div>`
            ).join('');
        } else {
            goodContainer.innerHTML = '<div class="list-item">No notable plays recorded</div>';
        }
    }

    // Mistakes
    const badContainer = document.getElementById('mistakes');
    if (badContainer) {
        if (analysis?.mistakes?.length > 0) {
            badContainer.innerHTML = analysis.mistakes.map(mistake =>
                `<div class="list-item bad">${mistake}</div>`
            ).join('');
        } else {
            badContainer.innerHTML = '<div class="list-item">No mistakes recorded</div>';
        }
    }
}

/**
 * Render missed opportunities section
 */
function renderMissedOpportunities(analysis) {
    const container = document.getElementById('missed-opportunities');
    if (!container) return;

    if (analysis?.missed_opportunities?.length > 0) {
        container.innerHTML = analysis.missed_opportunities.map(opp =>
            `<div class="list-item warning">${opp}</div>`
        ).join('');
    } else {
        container.innerHTML = '<div class="list-item">None identified</div>';
    }
}

/**
 * Render next match tips
 */
function renderTips(analysis) {
    const container = document.getElementById('next-tips');
    if (!container) return;

    if (analysis?.next_match_tips?.length > 0) {
        container.innerHTML = analysis.next_match_tips.map(tip =>
            `<div class="list-item info">${tip}</div>`
        ).join('');
    } else {
        container.innerHTML = '<div class="list-item">Keep practicing!</div>';
    }
}

/**
 * Render live analysis config info
 */
function renderLiveConfig(config) {
    if (!config) return;

    const modelEl = document.getElementById('live-model');
    if (modelEl && config.live_model) {
        modelEl.textContent = config.live_model;
    }

    const intervalEl = document.getElementById('live-interval');
    if (intervalEl && config.live_interval) {
        intervalEl.textContent = config.live_interval + 's';
    }
}

/**
 * Render live tips in the Live Tips tab
 */
function renderLiveTips(tips) {
    const container = document.getElementById('live-timeline');
    if (!container) return;

    if (tips.length === 0) {
        container.innerHTML = '<div class="live-empty" style="text-align:center;padding:40px;color:#666;">No live tips recorded</div>';
        return;
    }

    container.innerHTML = tips.map((tip, index) => `
        <div class="live-item">
            <div class="live-header">
                <span class="live-time">#${index + 1}</span>
                <span class="live-range">${tip.range || formatTime(tip.timestamp)}</span>
            </div>
            ${tip.screenshots?.length ? `
                <div class="live-screenshots">
                    ${tip.screenshots.slice(0, 3).map(src =>
                        `<img src="${getScreenshotUrl(src)}" alt="Screenshot" onerror="this.style.display='none'">`
                    ).join('')}
                </div>
            ` : ''}
            <div class="live-tip">${tip.tip}</div>
        </div>
    `).join('');
}

/**
 * Render deep analysis config info
 */
function renderDeepConfig(config) {
    if (!config) return;

    const modelEl = document.getElementById('deep-model');
    if (modelEl && config.deep_model) {
        modelEl.textContent = config.deep_model;
    }

    const modeEl = document.getElementById('deep-mode');
    if (modeEl && config.deep_mode) {
        modeEl.textContent = config.deep_mode;
    }

    const intervalEl = document.getElementById('deep-interval');
    if (intervalEl && config.deep_interval) {
        intervalEl.textContent = config.deep_interval + 's';
    }
}

/**
 * Render deep analysis clips in the Deep Analysis tab
 */
function renderDeepClips(clips) {
    const container = document.getElementById('deep-grid');
    if (!container) return;

    if (clips.length === 0) {
        container.innerHTML = '<div class="live-empty" style="text-align:center;padding:40px;color:#666;">No deep analysis clips</div>';
        return;
    }

    container.innerHTML = clips.map((clip, index) => `
        <div class="clip-card">
            <div class="clip-header">
                <span class="clip-num">#${index + 1}</span>
                <span class="clip-time">${clip.start_time}s - ${clip.end_time}s</span>
                ${clip.type ? `<span class="clip-type">${clip.type}</span>` : ''}
            </div>
            ${clip.video_path ? `
                <div class="clip-video">
                    <video controls poster="${getScreenshotUrl(`screenshots/original/clip_${String(index + 1).padStart(2, '0')}/frame_05.png`)}">
                        <source src="${getClipUrl(index + 1)}" type="video/mp4">
                    </video>
                </div>
            ` : ''}
            ${clip.situation ? `<div class="clip-situation">${clip.situation}</div>` : ''}
            ${clip.good_play ? `<div class="clip-good">Good: ${clip.good_play}</div>` : ''}
            ${clip.mistake ? `<div class="clip-mistake">Mistake: ${clip.mistake}</div>` : ''}
            ${clip.threat ? `<div class="clip-threat">Warning: ${clip.threat}</div>` : ''}
            ${clip.tip ? `<div class="clip-tip">Tip: ${clip.tip}</div>` : ''}
        </div>
    `).join('');
}

/**
 * Render footer with session info
 */
function renderFooter(data) {
    const footer = document.getElementById('footer');
    if (footer && data.session_id) {
        footer.textContent = `Match Coach Report | Session ${data.session_id}`;
    }
}

/**
 * Format seconds to mm:ss
 */
function formatTime(seconds) {
    if (typeof seconds !== 'number') return seconds || '--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Show error state
 */
function showError(message) {
    const container = document.querySelector('.container');
    if (container) {
        container.innerHTML = `
            <div class="error">
                <h3>Failed to Load Report</h3>
                <p>${message}</p>
                <p>Make sure report.json exists in the same directory.</p>
            </div>
        `;
    }
}
