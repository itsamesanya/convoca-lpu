function message(text) {
    alert(text);
}

// Show one main page section at a time
function openSection(id) {
    let sections = document.querySelectorAll('.portal-section');
    sections.forEach(function(section) {
        section.style.display = 'none';
    });
    document.getElementById(id).style.display = 'block';
    document.querySelectorAll('.nav-link').forEach(function(link) { link.classList.remove('active'); });
    let active = document.getElementById('nav-' + id);
    if (active) active.classList.add('active');
}

// Sidebar links
let sectionNames = ['dashboard', 'registration', 'robecollection', 'guestpasses', 'ceremonyguide', 'myapplication'];
sectionNames.forEach(function(name) {
    document.getElementById('nav-' + name).onclick = function() {
        openSection(name);
    };
});
openSection('dashboard');

// Mobile navigation and keyboard-shortcut help
document.getElementById('hamburger-btn').onclick = function() {
    document.getElementById('sidebar').classList.toggle('sidebar-open');
    document.getElementById('sidebar-overlay').classList.toggle('active');
};
document.getElementById('sidebar-overlay').onclick = function() {
    document.getElementById('sidebar').classList.remove('sidebar-open');
    this.classList.remove('active');
};
document.getElementById('shortcuts-btn').onclick = function() {
    document.getElementById('shortcuts-modal').hidden = false;
};
document.getElementById('close-shortcuts-btn').onclick = function() {
    document.getElementById('shortcuts-modal').hidden = true;
};

document.querySelectorAll('a[href^="#"]').forEach(function(link) {
    let target = link.getAttribute('href').substring(1);
    if (sectionNames.includes(target)) {
        link.onclick = function(event) {
            event.preventDefault();
            openSection(target);
        };
    }
});

// Registration
function beginRegistration() {
    let name = document.getElementById('studentname').value;
    let regno = document.getElementById('registrationnumber').value;
    let programme = document.getElementById('programme').value;
    let school = document.getElementById('Section').value;
    let year = document.getElementById('graduationyear').value;
    let email = document.getElementById('email').value;

    if (name === '' || regno === '' || programme === '' || school === '' || year === '' || email === '') {
        message('Please fill all required details.');
        return;
    }

    document.getElementById('registrationstatus').innerHTML = 'Completed';
    document.getElementById('card-status-reg').innerHTML = 'Completed';
    document.getElementById('profile-name').innerHTML = name;
    document.getElementById('profile-avatar').innerHTML = name.charAt(0).toUpperCase();
    document.getElementById('greeting-text').innerHTML = 'Welcome back, ' + name + '.';
    document.getElementById('pass-name').innerHTML = name;
    document.getElementById('pass-regno').innerHTML = regno;
    document.getElementById('pass-programme').innerHTML = programme;
    document.getElementById('registrationmessage').innerHTML = 'Registration saved successfully.';
    console.log(name, regno, programme, school, year, email);
    message('Registration completed!');
}

document.getElementById('registration-form').onsubmit = function(event) {
    event.preventDefault();
    beginRegistration();
};

document.getElementById('fill-sample-btn').onclick = function() {
    document.getElementById('studentname').value = 'Alex Johnson';
    document.getElementById('registrationnumber').value = '12345678';
    document.getElementById('programme').value = 'B.Tech Computer Science';
    document.getElementById('Section').value = 'School of Computer Science';
    document.getElementById('graduationyear').value = '2027';
    document.getElementById('email').value = 'alex@example.com';
    document.getElementById('phone').value = '9876543210';
    document.getElementById('degree').value = 'Bachelor of Technology';
    document.getElementById('cgpa').value = '8.5';
};

document.getElementById('clear-form-btn').onclick = function() {
    document.getElementById('registration-form').reset();
    document.getElementById('registrationmessage').innerHTML = '';
};

// Robe selection
function continueRobe() {
    let size = document.getElementById('robesize').value;
    if (size === '') {
        message('Please select a robe size.');
        return;
    }
    document.getElementById('robestatus').innerHTML = 'Completed';
    document.getElementById('card-status-robe').innerHTML = 'Completed';
    document.getElementById('pass-robe').innerHTML = size;
    document.getElementById('robe-preview-title').innerHTML = 'Size ' + size;
    message('Robe selection saved!');
}
document.getElementById('continuerobe').onclick = continueRobe;

// Guest passes
function showGuestFields() {
    let count = Number(document.getElementById('guestcount').value);
    let box = document.getElementById('guest-names-container');
    box.innerHTML = '';
    for (let i = 1; i <= count; i++) {
        box.innerHTML += '<label>Guest ' + i + ' Name</label><input type="text" id="guestname' + i + '" placeholder="Enter guest name">';
    }
    document.getElementById('drag-guest1').style.display = count > 0 ? 'flex' : 'none';
    document.getElementById('drag-guest2').style.display = count > 1 ? 'flex' : 'none';
}
document.getElementById('guestcount').onchange = showGuestFields;

function continueGuests() {
    let count = Number(document.getElementById('guestcount').value);
    document.getElementById('gueststatus').innerHTML = 'Completed';
    document.getElementById('card-status-guests').innerHTML = count + ' / 2 Requested';
    document.getElementById('pass-guests').innerHTML = count + ' Issued';
    message('Guest pass selection saved!');
}
document.getElementById('continueguests').onclick = continueGuests;

// Seating preference buttons
 document.querySelectorAll('.zone-move-btn').forEach(function(button) {
    button.onclick = function() {
        let person = button.closest('.drag-item');
        let zone = button.getAttribute('data-move-to');
        document.getElementById('zone-' + zone).appendChild(person);
        document.getElementById('pass-seating').innerHTML = zone;
    };
});

document.getElementById('reset-seating-btn').onclick = function() {
    let pool = document.getElementById('drag-items');
    pool.appendChild(document.getElementById('drag-self'));
    pool.appendChild(document.getElementById('drag-guest1'));
    pool.appendChild(document.getElementById('drag-guest2'));
    document.getElementById('pass-seating').innerHTML = 'Unassigned';
};

// Ceremony guide
 document.getElementById('btn-acknowledge-guide').onclick = function() {
    if (document.getElementById('protocol-read-check').checked) {
        document.getElementById('ceremonystatus').innerHTML = 'Completed';
        message('Ceremony guidelines acknowledged.');
    } else {
        message('Please tick the checkbox first.');
    }
};

// FAQ open and close
for (let i = 1; i <= 5; i++) {
    document.getElementById('faq-q' + i).onclick = function() {
        document.getElementById('faq-q' + i).parentElement.classList.toggle('active');
    };
}

document.getElementById('faq-search').oninput = function() {
    let word = this.value.toLowerCase();
    document.querySelectorAll('.faq-item').forEach(function(item) {
        item.style.display = item.innerText.toLowerCase().includes(word) ? 'block' : 'none';
    });
};

// Dark and light mode
document.getElementById('theme-toggle').onclick = function() {
    let page = document.documentElement;
    let mode = page.getAttribute('data-theme');
    page.setAttribute('data-theme', mode === 'dark' ? 'light' : 'dark');
};

// Announcement cards, category buttons and search
let notices = [
    ['important', 'Registration Reminder', 'Complete your student registration details before submitting your application.'],
    ['warning', 'Robe Collection Notice', 'Check your robe size and collection instructions before the ceremony.'],
    ['info', 'Ceremony Information', 'Please review the ceremony guide and reporting time before attending.']
];
let selectedNotice = 'all';
function showNotices() {
    let word = document.getElementById('announcement-search').value.toLowerCase();
    let list = document.getElementById('announcement-list');
    list.innerHTML = '';
    let total = 0;
    notices.forEach(function(notice) {
        if ((selectedNotice === 'all' || selectedNotice === notice[0]) && (notice[1] + notice[2]).toLowerCase().includes(word)) {
            list.innerHTML += '<article class="announcement-item visible"><span class="announcement-badge">' + notice[0] + '</span><h3 class="announcement-title">' + notice[1] + '</h3><p class="announcement-text">' + notice[2] + '</p></article>';
            total++;
        }
    });
    document.getElementById('announcement-count').innerHTML = total + ' notices';
}
document.querySelectorAll('[data-filter]').forEach(function(button) {
    button.onclick = function() {
        document.querySelectorAll('[data-filter]').forEach(function(item) { item.classList.remove('active'); });
        button.classList.add('active');
        selectedNotice = button.getAttribute('data-filter');
        showNotices();
    };
});
document.getElementById('announcement-search').oninput = showNotices;
showNotices();

// Schedule filter
 document.querySelectorAll('[data-venue-filter]').forEach(function(button) {
    button.onclick = function() {
        let filter = button.getAttribute('data-venue-filter');
        document.querySelectorAll('#schedule-table tbody tr').forEach(function(row) {
            row.style.display = filter === 'all' || row.getAttribute('data-venue-cat') === filter ? '' : 'none';
        });
    };
});

// Save or remove an event from the itinerary
let savedCount = 0;
document.querySelectorAll('#schedule-table tbody tr').forEach(function(row) {
    row.onclick = function() {
        let tag = row.querySelector('.itinerary-tag');
        if (tag.innerHTML === '+ Save') {
            tag.innerHTML = 'Saved';
            savedCount++;
        } else {
            tag.innerHTML = '+ Save';
            savedCount--;
        }
        document.getElementById('saved-itinerary-count').innerHTML = savedCount;
    };
});

// Audio controls
let audio = document.getElementById('audio-element');
document.getElementById('audio-play-btn').onclick = function() {
    if (audio.paused) {
        audio.play();
        document.getElementById('audio-status-badge').innerHTML = 'Playing';
    } else {
        audio.pause();
        document.getElementById('audio-status-badge').innerHTML = 'Paused';
    }
};
document.getElementById('audio-mute-btn').onclick = function() {
    audio.muted = !audio.muted;
    this.innerHTML = audio.muted ? '🔇' : '🔊';
};
document.getElementById('audio-volume').oninput = function() {
    audio.volume = this.value;
};
document.getElementById('audio-speed').onchange = function() {
    audio.playbackRate = this.value;
};

// Location demo buttons
document.getElementById('geo-sample-btn').onclick = function() {
    document.getElementById('geo-result').innerHTML = 'Sample location: University Main Gate.';
};
document.getElementById('geolocation-btn').onclick = function() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function(position) {
            document.getElementById('geo-result').innerHTML = 'Location received: ' + position.coords.latitude.toFixed(2) + ', ' + position.coords.longitude.toFixed(2);
        }, function() {
            message('Location permission was not given.');
        });
    } else {
        message('Location is not supported by this browser.');
    }
};

// Submit application
function submitApplication() {
    let a = document.getElementById('registrationstatus').innerHTML;
    let b = document.getElementById('robestatus').innerHTML;
    let c = document.getElementById('gueststatus').innerHTML;
    let d = document.getElementById('ceremonystatus').innerHTML;
    if (a === 'Completed' && b === 'Completed' && c === 'Completed' && d === 'Completed') {
        document.getElementById('pass-status').innerHTML = 'Submitted';
        document.getElementById('pass-id-code').innerHTML = 'ID: CONVOCA-2027-001';
        message('Application submitted successfully!');
    } else {
        message('Please complete all four steps first.');
    }
}
document.getElementById('submitapplication').onclick = submitApplication;

document.getElementById('print-pass-btn').onclick = function() {
    window.print();
};
document.getElementById('reset-portal-btn').onclick = function() {
    if (confirm('Reset all application details?')) {
        location.reload();
    }
};

// Countdown for the date displayed in the HTML
function updateCountdown() {
    let eventDate = new Date('March 15, 2027 10:00:00').getTime();
    let now = new Date().getTime();
    let left = eventDate - now;
    if (left < 0) left = 0;
    document.getElementById('countdown-days').innerHTML = Math.floor(left / 86400000);
    document.getElementById('countdown-hours').innerHTML = Math.floor(left / 3600000) % 24;
    document.getElementById('countdown-minutes').innerHTML = Math.floor(left / 60000) % 60;
    document.getElementById('countdown-seconds').innerHTML = Math.floor(left / 1000) % 60;
}
updateCountdown();
setInterval(updateCountdown, 1000);
