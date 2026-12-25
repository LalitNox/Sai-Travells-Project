// =====================================
// 0. APPEARANCE & THEME SWITCHER
// (Matches index.html via shared localStorage key)
// =====================================

const themes = [
    {
        id: "light",
        name: "Sai Mobility Light",
        sub: "Royal Cobalt & Highway Teal",
        colors: ["#00236F", "#006A63", "#EFF4FF"]
    },
    {
        id: "dark",
        name: "Sai Mobility Dark",
        sub: "Deep Midnight & Ice Cobalt",
        colors: ["#031427", "#B6C4FF", "#80D5CB"]
    },
    {
        id: "rajasthan",
        name: "Rajasthan Maroon",
        sub: "Heritage Crimson & Amber",
        colors: ["#7C1933", "#B45309", "#FDF2EC"]
    },
    {
        id: "emerald",
        name: "Emerald Eco",
        sub: "Forest Green & Highway Teal",
        colors: ["#065F46", "#0F766E", "#EAF6F1"]
    }
];

function applyTheme(themeId) {
    const valid = themes.some(t => t.id === themeId) ? themeId : "light";
    document.documentElement.setAttribute("data-theme", valid);
    localStorage.setItem("saiMobilityTheme", valid);
    renderThemeOptions(valid);
}

function renderThemeOptions(activeId) {
    const container = document.getElementById("themeOptionsList");
    if (!container) return;
    container.innerHTML = "";

    themes.forEach(t => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `theme-option ${t.id === activeId ? "active" : ""}`;

        const left = document.createElement("div");
        left.className = "theme-opt-left";

        const swatches = document.createElement("span");
        swatches.className = "swatches";
        t.colors.forEach(hex => {
            const dot = document.createElement("i");
            dot.style.background = hex;
            swatches.appendChild(dot);
        });

        const textWrap = document.createElement("div");
        const nameEl = document.createElement("div");
        nameEl.className = "theme-opt-name";
        nameEl.textContent = t.name;
        const subEl = document.createElement("div");
        subEl.className = "theme-opt-sub";
        subEl.textContent = t.sub;
        textWrap.appendChild(nameEl);
        textWrap.appendChild(subEl);

        left.appendChild(swatches);
        left.appendChild(textWrap);
        btn.appendChild(left);

        if (t.id === activeId) {
            const check = document.createElement("span");
            check.className = "theme-check";
            check.textContent = "✓";
            btn.appendChild(check);
        }

        btn.addEventListener("click", () => {
            applyTheme(t.id);
            document.getElementById("themeWrap").classList.remove("open");
            document.getElementById("themeToggleBtn").setAttribute("aria-expanded", "false");
        });

        container.appendChild(btn);
    });
}

const themeToggleBtn = document.getElementById("themeToggleBtn");
const themeWrap = document.getElementById("themeWrap");

if (themeToggleBtn && themeWrap) {
    themeToggleBtn.addEventListener("click", event => {
        event.stopPropagation();
        const isOpen = themeWrap.classList.toggle("open");
        themeToggleBtn.setAttribute("aria-expanded", String(isOpen));
    });

    document.addEventListener("click", event => {
        if (!themeWrap.contains(event.target)) {
            themeWrap.classList.remove("open");
            themeToggleBtn.setAttribute("aria-expanded", "false");
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            themeWrap.classList.remove("open");
            themeToggleBtn.setAttribute("aria-expanded", "false");
        }
    });
}

applyTheme(localStorage.getItem("saiMobilityTheme") || "light");


// =====================================
// 1. DEMO OWNER AUTH CONFIG
// Future upgrade: Replace verifyOwnerLogin()
// with supabase.auth.signInWithPassword({ email, password })
// =====================================

const DEMO_OWNER_EMAIL = "owner@saitravells.in";
const DEMO_OWNER_PASS = "sai1234";
const SESSION_KEY = "saiAdminSession";

const $ = id => document.getElementById(id);

function isOwnerLoggedIn() {
    return sessionStorage.getItem(SESSION_KEY) === "unlocked";
}

async function verifyOwnerLogin(email, password) {
    // Demo check only (frontend-only auth is NOT production security).
    // When Supabase Auth is added, replace this body with the SDK call.
    return (
        email.trim().toLowerCase() === DEMO_OWNER_EMAIL &&
        password === DEMO_OWNER_PASS
    );
}


// =====================================
// 2. HELPERS & SHARED DATA
// =====================================

function localDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function addText(parent, text, tag = "p", className = "") {
    const el = document.createElement(tag);
    el.textContent = text;
    if (className) el.className = className;
    parent.appendChild(el);
    return el;
}

function makeIcon(name, className = "") {
    const span = document.createElement("span");
    span.className = `material-symbols-outlined${className ? " " + className : ""}`;
    span.setAttribute("aria-hidden", "true");
    span.textContent = name;
    return span;
}

function setMessage(el, msg = "") {
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("hidden", !msg);
}

function formatTime12h(time24) {
    if (!time24 || !time24.includes(":")) return time24 || "";
    const [hStr, m] = time24.split(":");
    let h = Number(hStr);
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${String(h).padStart(2, "0")}:${m} ${ampm}`;
}

function maskMobile(num) {
    const digits = String(num || "").replace(/\D/g, "");
    if (digits.length < 4) return "••••";
    return `${digits.slice(0, 2)}••••••${digits.slice(-2)}`;
}

function createMaskedPhoneRow(labelText, rawNumber) {
    const row = document.createElement("div");
    row.className = "masked-phone-row";

    const text = document.createElement("span");
    text.appendChild(document.createTextNode(`${labelText}: `));

    const numSpan = document.createElement("strong");
    numSpan.className = "mono-sm";
    const masked = maskMobile(rawNumber);
    numSpan.textContent = masked;
    text.appendChild(numSpan);

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "reveal-btn";
    toggleBtn.textContent = "Show";

    let isVisible = false;
    toggleBtn.addEventListener("click", () => {
        isVisible = !isVisible;
        numSpan.textContent = isVisible ? String(rawNumber || "N/A") : masked;
        toggleBtn.textContent = isVisible ? "Hide" : "Show";
    });

    row.appendChild(text);
    if (rawNumber) row.appendChild(toggleBtn);
    return row;
}

function buildDefaultRides() {
    const today = localDate();
    return [
        {
            id: "RIDE-101",
            driverName: "Rahul Sharma",
            driverMobile: "9876543210",
            from: "Dholpur",
            to: "Jaipur",
            date: today,
            time: "07:30",
            carModel: "Swift Dzire",
            ac: "AC",
            totalSeats: 3,
            price: 320,
            note: "Pickup near Dholpur Bus Stand. Small bags only."
        },
        {
            id: "RIDE-102",
            driverName: "Vikram Singh",
            driverMobile: "9812345678",
            from: "Dholpur",
            to: "Jaipur",
            date: today,
            time: "10:00",
            carModel: "Maruti Ertiga",
            ac: "AC",
            totalSeats: 4,
            price: 280,
            note: "Comfortable family car, stops at Bharatpur & Dausa."
        },
        {
            id: "RIDE-103",
            driverName: "Ankit Verma",
            driverMobile: "9765432109",
            from: "Jaipur",
            to: "Dholpur",
            date: today,
            time: "16:30",
            carModel: "Hyundai Aura",
            ac: "AC",
            totalSeats: 3,
            price: 300,
            note: "Return trip from Sindhi Camp area."
        },
        {
            id: "RIDE-104",
            driverName: "Deepak Kumar",
            driverMobile: "9988776655",
            from: "Bharatpur",
            to: "Jaipur",
            date: today,
            time: "09:15",
            carModel: "Honda Amaze",
            ac: "AC",
            totalSeats: 3,
            price: 220,
            note: "Direct highway ride."
        }
    ];
}

let bookings = [];
let sharedRides = [];

function loadData() {
    bookings = JSON.parse(localStorage.getItem("saiBookings") || "[]");
    const rawRides = JSON.parse(localStorage.getItem("saiSharedRides") || "null");
    if (Array.isArray(rawRides)) {
        sharedRides = rawRides;
    } else {
        sharedRides = buildDefaultRides();
        localStorage.setItem("saiSharedRides", JSON.stringify(sharedRides));
    }
}

function saveBookings() {
    localStorage.setItem("saiBookings", JSON.stringify(bookings));
}

function saveSharedRides() {
    localStorage.setItem("saiSharedRides", JSON.stringify(sharedRides));
}

function getCarSeatsBooked(rideId) {
    return bookings
        .filter(b => b.type === "car" && b.rideId === rideId)
        .reduce((sum, b) => sum + Number(b.seatCount || 0), 0);
}


// =====================================
// 3. LOGIN / LOGOUT UI
// =====================================

function updateAuthUI() {
    const loggedIn = isOwnerLoggedIn();
    $("adminLoginSection").classList.toggle("hidden", loggedIn);
    $("adminDashboardSection").classList.toggle("hidden", !loggedIn);
    $("adminLogoutBtn").classList.toggle("hidden", !loggedIn);

    if (loggedIn) {
        loadData();
        renderDashboard();
    }
}

$("togglePassBtn").addEventListener("click", () => {
    const passInput = $("ownerPassword");
    const showing = passInput.type === "text";
    passInput.type = showing ? "password" : "text";
    $("togglePassIcon").textContent = showing ? "visibility" : "visibility_off";
});

$("adminLoginForm").addEventListener("submit", async event => {
    event.preventDefault();
    setMessage($("loginError"), "");

    const email = $("ownerEmail").value;
    const password = $("ownerPassword").value;

    const ok = await verifyOwnerLogin(email, password);
    if (!ok) {
        setMessage($("loginError"), "Invalid email or password. (Demo: owner@saitravells.in / sai1234)");
        return;
    }

    sessionStorage.setItem(SESSION_KEY, "unlocked");
    $("adminLoginForm").reset();
    $("ownerPassword").type = "password";
    $("togglePassIcon").textContent = "visibility";
    updateAuthUI();
});

$("adminLogoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);
    updateAuthUI();
});


// =====================================
// 4. DASHBOARD RENDERING
// =====================================

document.querySelectorAll(".dash-tabs .filter-chip").forEach(tab => {
    tab.addEventListener("click", () => {
        const target = tab.dataset.dash;
        document.querySelectorAll(".dash-tabs .filter-chip").forEach(t => {
            t.classList.toggle("active", t === tab);
        });
        $("dashBookingsPane").classList.toggle("hidden", target !== "bookings");
        $("dashRidesPane").classList.toggle("hidden", target !== "rides");
    });
});

$("resetDemoBtn").addEventListener("click", () => {
    sharedRides = buildDefaultRides();
    saveSharedRides();
    renderDashboard();
});

function renderDashboard() {
    $("bookingCount").textContent = bookings.length;

    const totalSeats = bookings.reduce(
        (sum, b) => sum + (b.seatCount || (b.seats ? b.seats.length : 0)),
        0
    );
    const totalValue = bookings.reduce((sum, b) => sum + Number(b.total || 0), 0);

    $("bookedCount").textContent = totalSeats;
    $("bookingValue").textContent = `₹${totalValue}`;
    $("rideCount").textContent = sharedRides.length;

    // Bookings list
    const bookingList = $("bookingList");
    bookingList.innerHTML = "";

    if (bookings.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        addText(empty, "No bookings recorded yet.", "h3");
        addText(empty, "Bookings made on the public site appear here automatically.", "p", "body-md muted");
        bookingList.appendChild(empty);
    } else {
        [...bookings].reverse().forEach(b => {
            const isBus = !b.type || b.type === "bus";
            const item = document.createElement("div");
            item.className = `booking-item ${isBus ? "bus" : "car"}`;

            const left = document.createElement("div");
            left.className = "booking-item-left";

            const iconBox = document.createElement("div");
            iconBox.className = `ride-icon-box ${isBus ? "bus" : "car"}`;
            iconBox.appendChild(makeIcon(isBus ? "directions_bus" : "directions_car"));
            left.appendChild(iconBox);

            const info = document.createElement("div");
            info.className = "booking-item-info";

            const row = document.createElement("div");
            row.className = "ride-title-row";
            addText(row, b.name, "h3");
            addText(row, isBus ? "Express Bus" : "Car Pool", "span", `type-badge ${isBus ? "bus" : "car"}`);
            addText(row, b.id, "span", "mono-sm muted");
            info.appendChild(row);

            addText(info, `${b.from} → ${b.to} · ${b.date}`, "p");
            addText(info, `Amount: ₹${b.total} (${b.paymentStatus})`, "p");
            if (isBus && b.seats) {
                addText(info, `Seats: ${b.seats.map(n => String(n).padStart(2, "0")).join(", ")}`, "p", "mono-sm");
            } else {
                addText(info, `Driver: ${b.driverName || "N/A"} · ${b.seatCount} seat(s)`, "p");
            }

            info.appendChild(createMaskedPhoneRow("Passenger Mobile", b.mobile));
            left.appendChild(info);

            const actions = document.createElement("div");
            actions.className = "admin-item-actions";

            if (/^[0-9]{10}$/.test(String(b.mobile || ""))) {
                const wa = document.createElement("a");
                wa.className = "outline-pill small-action-pill";
                wa.href = `https://wa.me/91${b.mobile}?text=${encodeURIComponent(
                    `Hello ${b.name}, regarding your Sai Travells booking (${b.id}) from ${b.from} to ${b.to} on ${b.date}.`
                )}`;
                wa.target = "_blank";
                wa.rel = "noopener noreferrer";
                wa.appendChild(makeIcon("chat"));
                addText(wa, "WhatsApp", "span");
                actions.appendChild(wa);
            }

            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "danger-pill";
            cancelBtn.textContent = "Cancel";
            cancelBtn.addEventListener("click", () => {
                bookings = bookings.filter(entry => entry.id !== b.id);
                saveBookings();
                renderDashboard();
            });
            actions.appendChild(cancelBtn);

            item.appendChild(left);
            item.appendChild(actions);
            bookingList.appendChild(item);
        });
    }

    // Posted rides list
    const ridesList = $("postedRidesList");
    ridesList.innerHTML = "";

    if (sharedRides.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        addText(empty, "No shared car rides posted.", "h3");
        addText(empty, "Click Reset Demo Rides above to restore sample rides.", "p", "body-md muted");
        ridesList.appendChild(empty);
    } else {
        sharedRides.forEach(ride => {
            const booked = getCarSeatsBooked(ride.id);
            const leftSeats = Math.max(0, ride.totalSeats - booked);

            const item = document.createElement("div");
            item.className = "booking-item car";

            const left = document.createElement("div");
            left.className = "booking-item-left";

            const iconBox = document.createElement("div");
            iconBox.className = "ride-icon-box car";
            iconBox.appendChild(makeIcon("directions_car"));
            left.appendChild(iconBox);

            const info = document.createElement("div");
            info.className = "booking-item-info";
            addText(info, `${ride.driverName} · ${ride.carModel} (${ride.ac})`, "h3");
            addText(info, `${ride.from} → ${ride.to} · ${ride.date} at ${formatTime12h(ride.time)}`, "p");
            addText(info, `₹${ride.price}/seat · ${leftSeats}/${ride.totalSeats} seats left`, "p");
            info.appendChild(createMaskedPhoneRow("Driver Mobile", ride.driverMobile));

            left.appendChild(info);

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "danger-pill";
            delBtn.textContent = "Delete";
            delBtn.addEventListener("click", () => {
                sharedRides = sharedRides.filter(r => r.id !== ride.id);
                saveSharedRides();
                renderDashboard();
            });

            item.appendChild(left);
            item.appendChild(delBtn);
            ridesList.appendChild(item);
        });
    }
}

// Keep dashboard synced if a booking is made in another tab
window.addEventListener("storage", event => {
    if ((event.key === "saiBookings" || event.key === "saiSharedRides") && isOwnerLoggedIn()) {
        loadData();
        renderDashboard();
    }
});

// Boot
updateAuthUI();
