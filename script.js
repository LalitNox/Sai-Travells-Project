// =====================================
// 0. LIVE THEME SWITCHER (5 Themes)
// =====================================

const themes = [
    {
        id: "midnight",
        name: "Royal Midnight & Gold",
        sub: "Luxury travel agency feel",
        colors: ["#0f1c36", "#f59e0b", "#0d9488"]
    },
    {
        id: "rajasthan",
        name: "Rajasthan Sunset & Maroon",
        sub: "Matches your logo & highway vibe",
        colors: ["#420d1f", "#f97316", "#0f766e"]
    },
    {
        id: "charcoal",
        name: "Neo-Charcoal & Lime",
        sub: "Bold Ola / Uber startup vibe",
        colors: ["#111827", "#a3e635", "#4f46e5"]
    },
    {
        id: "ocean",
        name: "Ocean Teal & Cyan",
        sub: "Fresh BlaBlaCar carpool style",
        colors: ["#0b4f6c", "#00aff5", "#0284c7"]
    },
    {
        id: "emerald",
        name: "Emerald Eco & Graphite",
        sub: "Calm modern green travel look",
        colors: ["#064e3b", "#10b981", "#0d9488"]
    }
];

function applyTheme(themeId) {
    const valid = themes.some(t => t.id === themeId) ? themeId : "midnight";
    document.documentElement.setAttribute("data-theme", valid);
    localStorage.setItem("saiTheme", valid);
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

// Apply saved theme (or default Royal Midnight & Gold) on page load
applyTheme(localStorage.getItem("saiTheme") || "midnight");


// =====================================
// 1. CONFIG & ROUTE DATA
// =====================================

const stops = [
    "Dholpur",
    "Mania",
    "Bharatpur",
    "Mahwa",
    "Sikandra",
    "Dausa",
    "Kanota",
    "Jaipur"
];

// Cumulative bus fares in rupees (demo values).
const busFarePosition = [
    0, 40, 150, 250, 300, 350, 400, 450
];

const TOTAL_BUS_SEATS = 40;

// Owner's WhatsApp number for Bus bookings (country code + 10 digits).
// Example: "919876543210". Leave empty to pick a contact manually.
const OWNER_WHATSAPP = "";

// Helper shortcut for getElementById
const $ = id => document.getElementById(id);

// App state variables
let activeMode = "all";       // Hero tab: "all" | "bus" | "car"
let activeFilter = "all";     // Results filter: "all" | "bus" | "car" | "price"
let currentSearch = null;     // { from, to, date, passengers, direction }
let selectedOption = null;    // Selected Bus or Car ride for booking
let selectedBusSeats = [];    // Seat numbers selected for Bus booking

// Load saved bookings from localStorage
let bookings = JSON.parse(
    localStorage.getItem("saiBookings") || "[]"
);


// =====================================
// 2. HELPER FUNCTIONS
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

function calculateBusFare(from, to) {
    const fromIndex = stops.indexOf(from);
    const toIndex = stops.indexOf(to);
    return Math.abs(busFarePosition[toIndex] - busFarePosition[fromIndex]);
}

function getInitials(name) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0]?.toUpperCase() || "")
        .join("") || "ST";
}

function formatTime12h(time24) {
    if (!time24 || !time24.includes(":")) return time24 || "";
    const [hStr, m] = time24.split(":");
    let h = Number(hStr);
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
}

function saveBookings() {
    localStorage.setItem("saiBookings", JSON.stringify(bookings));
}

function saveSharedRides() {
    localStorage.setItem("saiSharedRides", JSON.stringify(sharedRides));
}


// =====================================
// 3. DEMO SHARED CAR RIDES (BlaBlaCar)
// =====================================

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

let sharedRides = JSON.parse(
    localStorage.getItem("saiSharedRides") || "null"
);

if (!Array.isArray(sharedRides)) {
    sharedRides = buildDefaultRides();
    saveSharedRides();
}


// =====================================
// 4. VIEW SWITCHING & DROPDOWNS
// =====================================

function switchView(viewId) {
    document.querySelectorAll(".view").forEach(v => v.classList.add("hidden"));
    $(viewId).classList.remove("hidden");

    document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.view === viewId);
    });

    if (viewId === "dashboardView") {
        renderDashboard();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
});

$("quickPostBtn").addEventListener("click", () => switchView("postRideView"));

// Hero dual mode tabs (Option 1)
document.querySelectorAll(".mode-tab").forEach(tab => {
    tab.addEventListener("click", () => {
        activeMode = tab.dataset.mode;

        document.querySelectorAll(".mode-tab").forEach(t => {
            t.classList.toggle("active", t === tab);
        });

        // Update search button text for clarity
        const btnText =
            activeMode === "bus" ? "Search Buses"
            : activeMode === "car" ? "Search Shared Cars"
            : "Search Buses & Cars";
        $("searchBtn").textContent = btnText;

        // Sync results filter chip when results are already visible
        if (currentSearch) {
            setFilter(activeMode === "all" ? "all" : activeMode);
            switchView("searchView");
        }
    });
});

// Fill stop dropdowns for Search AND Post Ride forms
function fillStopSelect(selectId, defaultValue) {
    const sel = $(selectId);
    sel.innerHTML = "";
    stops.forEach(stop => sel.add(new Option(stop, stop)));
    sel.value = defaultValue;
}

function initForms() {
    fillStopSelect("from", "Dholpur");
    fillStopSelect("to", "Jaipur");
    fillStopSelect("rideFrom", "Dholpur");
    fillStopSelect("rideTo", "Jaipur");

    const today = localDate();
    $("date").min = today;
    $("date").value = today;
    $("rideDate").min = today;
    $("rideDate").value = today;
}

initForms();

function resetBookingFlow() {
    selectedOption = null;
    selectedBusSeats = [];
    ["seats", "details", "ticket"].forEach(id => $(id).classList.add("hidden"));
    $("seatError").textContent = "";
    $("bookingError").textContent = "";
}

function resetSearch() {
    currentSearch = null;
    resetBookingFlow();
    $("results").classList.add("hidden");
    $("searchError").textContent = "";
}

// =====================================
// 4B. MODERN CITY PICKER, PAX & PAYMENT
// =====================================

const majorHubs = new Set(["Dholpur", "Bharatpur", "Dausa", "Jaipur"]);
const cityPickerSyncMap = {};

function closeAllCityPickers(exceptWrap = null) {
    document.querySelectorAll(".combo-wrap.open").forEach(wrap => {
        if (wrap !== exceptWrap) wrap.classList.remove("open");
    });
}

function initCityPicker(wrap) {
    const selectId = wrap.dataset.select;
    const role = wrap.dataset.role || "from";
    const selectEl = $(selectId);
    if (!selectEl) return;

    // Trigger button showing selected stop cleanly
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "combo-trigger";

    const left = document.createElement("div");
    left.className = "combo-trigger-left";

    const dot = document.createElement("span");
    dot.className = `combo-dot ${role === "to" ? "to" : ""}`;

    const textBox = document.createElement("div");
    textBox.className = "combo-text";

    const valSpan = document.createElement("span");
    valSpan.className = "combo-value";

    const hintSpan = document.createElement("span");
    hintSpan.className = "combo-hint";

    textBox.appendChild(valSpan);
    textBox.appendChild(hintSpan);
    left.appendChild(dot);
    left.appendChild(textBox);

    const chevron = document.createElement("span");
    chevron.className = "combo-chevron";
    chevron.textContent = "▼";

    trigger.appendChild(left);
    trigger.appendChild(chevron);

    // Floating dropdown menu with live search
    const menu = document.createElement("div");
    menu.className = "combo-menu";

    const searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.className = "combo-search";
    searchInput.placeholder = "Search stop (e.g. Jaipur, Dausa)...";

    const optionsList = document.createElement("div");
    optionsList.className = "combo-options";

    menu.appendChild(searchInput);
    menu.appendChild(optionsList);

    wrap.appendChild(trigger);
    wrap.appendChild(menu);

    function renderOptions(query = "") {
        optionsList.innerHTML = "";
        const q = query.trim().toLowerCase();

        const filtered = stops
            .map((stop, idx) => ({ stop, idx }))
            .filter(item => item.stop.toLowerCase().includes(q));

        if (filtered.length === 0) {
            addText(optionsList, "No matching stop found", "p", "combo-empty");
            return;
        }

        filtered.forEach(({ stop, idx }) => {
            const isSelected = selectEl.value === stop;
            const optBtn = document.createElement("button");
            optBtn.type = "button";
            optBtn.className = `combo-option ${isSelected ? "selected" : ""}`;

            const optLeft = document.createElement("div");
            optLeft.className = "combo-opt-left";

            const pin = document.createElement("span");
            pin.className = "combo-pin";
            pin.textContent = String(idx + 1);

            const nameBox = document.createElement("div");
            addText(nameBox, stop, "div", "combo-opt-name");
            addText(
                nameBox,
                majorHubs.has(stop) ? "Major City Hub · NH Route" : "Highway Stop · Dholpur–Jaipur",
                "div",
                "combo-opt-sub"
            );

            optLeft.appendChild(pin);
            optLeft.appendChild(nameBox);
            optBtn.appendChild(optLeft);

            if (isSelected) {
                addText(optBtn, "Selected", "span", "combo-check");
            }

            optBtn.addEventListener("click", () => {
                selectEl.value = stop;
                selectEl.dispatchEvent(new Event("change"));
                syncTrigger();
                wrap.classList.remove("open");
                searchInput.value = "";
            });

            optionsList.appendChild(optBtn);
        });
    }

    function syncTrigger() {
        const current = selectEl.value || stops[0];
        const idx = stops.indexOf(current);
        valSpan.textContent = current;
        hintSpan.textContent = majorHubs.has(current)
            ? `Major Hub · Stop ${idx + 1}`
            : `Highway Stop · Stop ${idx + 1}`;
    }

    trigger.addEventListener("click", event => {
        event.stopPropagation();
        const isOpen = wrap.classList.contains("open");
        closeAllCityPickers(wrap);
        wrap.classList.toggle("open", !isOpen);
        if (!isOpen) {
            searchInput.value = "";
            renderOptions("");
            setTimeout(() => searchInput.focus(), 40);
        }
    });

    searchInput.addEventListener("input", () => {
        renderOptions(searchInput.value);
    });

    searchInput.addEventListener("click", event => event.stopPropagation());

    cityPickerSyncMap[selectId] = syncTrigger;
    syncTrigger();
}

function syncAllCityPickers() {
    Object.values(cityPickerSyncMap).forEach(fn => fn());
}

document.querySelectorAll(".combo-wrap").forEach(initCityPicker);

document.addEventListener("click", () => closeAllCityPickers());
document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeAllCityPickers();
});

// Modern Passenger Stepper & Quick Chips
function setPassengers(count) {
    const clamped = Math.max(1, Math.min(6, Number(count) || 1));
    $("passengers").value = String(clamped);
    $("paxDisplay").textContent = `${clamped} Passenger${clamped > 1 ? "s" : ""}`;
    $("paxMinus").disabled = clamped <= 1;
    $("paxPlus").disabled = clamped >= 6;

    document.querySelectorAll(".pax-chip").forEach(chip => {
        chip.classList.toggle("active", Number(chip.dataset.pax) === clamped);
    });

    $("passengers").dispatchEvent(new Event("change"));
}

$("paxMinus").addEventListener("click", () => {
    setPassengers(Number($("passengers").value) - 1);
});

$("paxPlus").addEventListener("click", () => {
    setPassengers(Number($("passengers").value) + 1);
});

document.querySelectorAll(".pax-chip").forEach(chip => {
    chip.addEventListener("click", () => setPassengers(chip.dataset.pax));
});

// Initialize passenger display without triggering extra reset
$("paxMinus").disabled = true;

// Modern Payment Method Cards
document.querySelectorAll(".pay-card").forEach(card => {
    card.addEventListener("click", () => {
        const method = card.dataset.pay;
        $("payment").value = method;
        document.querySelectorAll(".pay-card").forEach(c => {
            c.classList.toggle("active", c === card);
        });
        updatePaymentInfo();
    });
});

$("swap").addEventListener("click", () => {
    const temp = $("from").value;
    $("from").value = $("to").value;
    $("to").value = temp;
    syncAllCityPickers();
    resetSearch();
});

$("rideSwap").addEventListener("click", () => {
    const temp = $("rideFrom").value;
    $("rideFrom").value = $("rideTo").value;
    $("rideTo").value = temp;
    syncAllCityPickers();
});

["from", "to", "date", "passengers"].forEach(id => {
    $(id).addEventListener("change", resetSearch);
});


// =====================================
// 5. CURRENT LOCATION
// =====================================

$("locationBtn").addEventListener("click", () => {
    if (!navigator.geolocation) {
        $("locationStatus").textContent =
            "Location is not supported. Select a stop manually.";
        return;
    }

    $("locationStatus").textContent = "Requesting location permission...";

    navigator.geolocation.getCurrentPosition(
        position => {
            const lat = position.coords.latitude.toFixed(4);
            const lon = position.coords.longitude.toFixed(4);
            $("locationStatus").textContent =
                `Location detected: ${lat}, ${lon}. Please confirm your boarding stop.`;
        },
        () => {
            $("locationStatus").textContent =
                "Location unavailable. Select your stop manually.";
        },
        { enableHighAccuracy: true, timeout: 10000 }
    );
});


// =====================================
// 6. AVAILABILITY CALCULATIONS
// =====================================

// Note: Old bookings created before this update don't have a `type` field,
// so we treat `!b.type || b.type === "bus"` as bus bookings.
function getBookedBusSeats(date, direction) {
    return bookings
        .filter(b =>
            (!b.type || b.type === "bus") &&
            b.date === date &&
            b.direction === direction
        )
        .flatMap(b => b.seats || []);
}

function getCarSeatsBooked(rideId) {
    return bookings
        .filter(b => b.type === "car" && b.rideId === rideId)
        .reduce((sum, b) => sum + Number(b.seatCount || 0), 0);
}

// Check if a shared car ride passes through the searched From -> To stops
function doesRideMatchRoute(ride, searchFrom, searchTo) {
    const rFrom = stops.indexOf(ride.from);
    const rTo = stops.indexOf(ride.to);
    const sFrom = stops.indexOf(searchFrom);
    const sTo = stops.indexOf(searchTo);

    if (rFrom === -1 || rTo === -1 || sFrom === -1 || sTo === -1) return false;

    // Forward direction (e.g., Dholpur -> Jaipur)
    if (rFrom < rTo && sFrom < sTo) {
        return sFrom >= rFrom && sTo <= rTo;
    }
    // Reverse direction (e.g., Jaipur -> Dholpur)
    if (rFrom > rTo && sFrom > sTo) {
        return sFrom <= rFrom && sTo >= rTo;
    }
    return false;
}


// =====================================
// 7. UNIFIED SEARCH & FILTER (Option 2)
// =====================================

function setFilter(filter) {
    activeFilter = filter;
    document.querySelectorAll(".filter-bar .filter-chip").forEach(chip => {
        chip.classList.toggle("active", chip.dataset.filter === filter);
    });
    if (currentSearch) renderResults();
}

document.querySelectorAll(".filter-bar .filter-chip").forEach(chip => {
    chip.addEventListener("click", () => setFilter(chip.dataset.filter));
});

$("searchBtn").addEventListener("click", () => {
    resetBookingFlow();
    $("searchError").textContent = "";

    const from = $("from").value;
    const to = $("to").value;
    const date = $("date").value;
    const passengers = Number($("passengers").value);

    if (from === to) {
        $("searchError").textContent = "From and To cannot be the same.";
        return;
    }

    if (!date || date < localDate()) {
        $("searchError").textContent = "Please select a valid journey date.";
        return;
    }

    const direction = stops.indexOf(from) < stops.indexOf(to) ? "JAIPUR" : "DHOLPUR";

    currentSearch = { from, to, date, passengers, direction };

    // Apply hero tab preference as initial filter
    setFilter(activeMode === "all" ? "all" : activeMode);

    $("results").classList.remove("hidden");
    $("results").scrollIntoView({ behavior: "smooth" });
});

function renderResults() {
    if (!currentSearch) return;

    const { from, to, date, passengers, direction } = currentSearch;
    $("resultsSubtitle").textContent =
        `${from} → ${to}  |  ${date}  |  ${passengers} seat${passengers > 1 ? "s" : ""}`;

    // 1. Build Sai Travells Bus option
    const bookedBusSeats = new Set(getBookedBusSeats(date, direction));
    const busSeatsLeft = TOTAL_BUS_SEATS - bookedBusSeats.size;
    const busOption = {
        type: "bus",
        title: "Sai Travells Express",
        routeText: `${from} → ${to}`,
        subText: "Standard Seater Bus · Daily Service",
        timeText: "07:00 AM / 04:00 PM",
        seatsLeft: busSeatsLeft,
        price: calculateBusFare(from, to),
        note: "Choose your exact seat on the bus layout."
    };

    // 2. Find matching Shared Car Rides
    const matchingCars = sharedRides
        .filter(ride => ride.date === date && doesRideMatchRoute(ride, from, to))
        .map(ride => {
            const seatsLeft = Math.max(0, ride.totalSeats - getCarSeatsBooked(ride.id));
            return {
                type: "car",
                ride,
                title: ride.driverName,
                routeText: `${ride.from} → ${ride.to}` +
                    (ride.from !== from || ride.to !== to ? ` (Boarding: ${from} → ${to})` : ""),
                subText: `${ride.carModel} · ${ride.ac}`,
                timeText: formatTime12h(ride.time),
                seatsLeft,
                price: Number(ride.price),
                note: ride.note || ""
            };
        });

    // 3. Combine & apply filter chips
    let items = [busOption, ...matchingCars];

    if (activeFilter === "bus") {
        items = items.filter(item => item.type === "bus");
    } else if (activeFilter === "car") {
        items = items.filter(item => item.type === "car");
    } else if (activeFilter === "price") {
        items.sort((a, b) => a.price - b.price);
    }

    const list = $("resultsList");
    list.innerHTML = "";

    if (items.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        addText(empty, "No shared car rides found for this route & date.");
        addText(empty, "Tip: Switch to 'All' to book the Bus, or click '+ Post Your Car Ride'!", "p", "small");
        list.appendChild(empty);
        return;
    }

    items.forEach(item => {
        const card = document.createElement("div");
        card.className = `ride-card ${item.type}`;

        // Left side: avatar + details
        const left = document.createElement("div");
        left.className = "ride-left";

        const avatar = document.createElement("div");
        avatar.className = "avatar";
        avatar.textContent = item.type === "bus" ? "🚌" : getInitials(item.title);
        left.appendChild(avatar);

        const info = document.createElement("div");

        const badgeRow = document.createElement("div");
        badgeRow.className = "badge-row";
        addText(badgeRow, item.type === "bus" ? "Bus" : "Car Pool", "span", `type-badge ${item.type}`);
        addText(badgeRow, item.timeText, "span", "small");
        info.appendChild(badgeRow);

        addText(info, item.title, "h3");
        addText(info, item.routeText, "p", "ride-meta");
        addText(info, item.subText, "p", "ride-meta");

        const enoughSeats = item.seatsLeft >= passengers;
        const seatText = item.seatsLeft === 0
            ? "Sold Out"
            : enoughSeats
                ? `${item.seatsLeft} seat${item.seatsLeft > 1 ? "s" : ""} available`
                : `Only ${item.seatsLeft} seat${item.seatsLeft > 1 ? "s" : ""} left`;
        addText(info, seatText, "p", `ride-seats ${enoughSeats ? "" : "full"}`);

        if (item.note) {
            addText(info, item.note, "p", "ride-note");
        }

        left.appendChild(info);

        // Right side: price + action button
        const right = document.createElement("div");
        right.className = "ride-right";

        const priceBox = document.createElement("div");
        priceBox.className = "price";
        addText(priceBox, `₹${item.price}`, "strong");
        addText(priceBox, "per seat", "span");
        right.appendChild(priceBox);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `book-btn ${item.type === "car" ? "car-btn" : ""}`;
        btn.textContent = item.type === "bus" ? "Select Seats" : "Book Car Seat";
        btn.disabled = !enoughSeats;

        btn.addEventListener("click", () => {
            if (item.type === "bus") {
                startBusSeatSelection(item);
            } else {
                startCarBooking(item);
            }
        });

        right.appendChild(btn);

        card.appendChild(left);
        card.appendChild(right);
        list.appendChild(card);
    });
}


// =====================================
// 8. BUS SEAT SELECTION FLOW
// =====================================

function startBusSeatSelection(busOption) {
    resetBookingFlow();
    selectedOption = busOption;
    $("seatSubtext").textContent =
        `${currentSearch.from} → ${currentSearch.to} | Select exactly ${currentSearch.passengers} seat(s).`;

    $("seats").classList.remove("hidden");
    renderBusSeats();
    $("seats").scrollIntoView({ behavior: "smooth" });
}

function renderBusSeats() {
    const grid = $("seatGrid");
    grid.innerHTML = "";

    const booked = new Set(getBookedBusSeats(currentSearch.date, currentSearch.direction));

    for (let i = 1; i <= TOTAL_BUS_SEATS; i++) {
        // Middle aisle after every 2 seats
        if ((i - 1) % 4 === 2) {
            const aisle = document.createElement("div");
            aisle.className = "aisle";
            grid.appendChild(aisle);
        }

        const seatBtn = document.createElement("button");
        seatBtn.type = "button";
        seatBtn.className = "seat";
        seatBtn.textContent = String(i).padStart(2, "0");
        seatBtn.disabled = booked.has(i);

        if (selectedBusSeats.includes(i)) {
            seatBtn.classList.add("selected");
        }

        seatBtn.addEventListener("click", () => toggleBusSeat(i));
        grid.appendChild(seatBtn);
    }

    updateBusSeatSummary();
}

function toggleBusSeat(seatNumber) {
    if (selectedBusSeats.includes(seatNumber)) {
        selectedBusSeats = selectedBusSeats.filter(n => n !== seatNumber);
    } else {
        if (selectedBusSeats.length >= currentSearch.passengers) {
            $("seatError").textContent =
                `You can only select ${currentSearch.passengers} seat(s). Deselect one first.`;
            return;
        }
        selectedBusSeats.push(seatNumber);
    }

    $("seatError").textContent = "";
    $("details").classList.add("hidden");
    renderBusSeats();
}

function updateBusSeatSummary() {
    const formatted = selectedBusSeats
        .slice()
        .sort((a, b) => a - b)
        .map(n => String(n).padStart(2, "0"));

    $("selectedSeats").textContent = formatted.join(", ") || "None";
    $("total").textContent = `₹${selectedBusSeats.length * selectedOption.price}`;
}

$("continueBtn").addEventListener("click", () => {
    if (!selectedOption || selectedOption.type !== "bus") return;

    if (selectedBusSeats.length !== currentSearch.passengers) {
        $("seatError").textContent =
            `Please select ${currentSearch.passengers} seat(s) to continue.`;
        return;
    }

    openDetailsForm();
});


// =====================================
// 9. CAR POOL BOOKING FLOW
// =====================================

function startCarBooking(carOption) {
    resetBookingFlow();
    selectedOption = carOption;
    openDetailsForm();
}

function openDetailsForm() {
    const isBus = selectedOption.type === "bus";
    const total = currentSearch.passengers * selectedOption.price;

    $("detailsTitle").textContent = isBus
        ? "Passenger Details (Bus Booking)"
        : `Book Seat with ${selectedOption.ride.driverName}`;

    $("finalType").textContent = isBus
        ? "Sai Travells Express Bus"
        : `Shared Car (${selectedOption.ride.carModel})`;

    $("finalRoute").textContent = `${currentSearch.from} → ${currentSearch.to}`;
    $("finalDateTime").textContent = `${currentSearch.date} | ${selectedOption.timeText}`;

    if (isBus) {
        $("finalSeatRow").classList.remove("hidden");
        $("finalSeats").textContent = selectedBusSeats
            .slice()
            .sort((a, b) => a - b)
            .map(n => String(n).padStart(2, "0"))
            .join(", ");
    } else {
        $("finalSeatRow").classList.remove("hidden");
        $("finalSeats").textContent = `${currentSearch.passengers} seat(s)`;
    }

    $("finalTotal").textContent = `₹${total}`;
    $("bookingError").textContent = "";

    $("details").classList.remove("hidden");
    $("details").scrollIntoView({ behavior: "smooth" });
}

function updatePaymentInfo() {
    $("paymentInfo").textContent = $("payment").value === "Cash"
        ? "Pay the amount in cash directly during your journey."
        : "Pay via UPI directly to the driver/owner (no online gateway fee).";
}

$("payment").addEventListener("change", updatePaymentInfo);
updatePaymentInfo();


// =====================================
// 10. CONFIRM BOOKING & TICKET
// =====================================

$("bookingForm").addEventListener("submit", event => {
    event.preventDefault();
    $("bookingError").textContent = "";

    if (!currentSearch || !selectedOption) return;

    const name = $("name").value.trim();
    const mobile = $("mobile").value.trim();
    const payment = $("payment").value;

    if (!name) {
        $("bookingError").textContent = "Please enter passenger name.";
        return;
    }

    if (!/^[0-9]{10}$/.test(mobile)) {
        $("bookingError").textContent = "Enter a valid 10-digit mobile number.";
        return;
    }

    const isBus = selectedOption.type === "bus";
    const total = currentSearch.passengers * selectedOption.price;
    let booking;

    if (isBus) {
        const booked = new Set(getBookedBusSeats(currentSearch.date, currentSearch.direction));
        if (selectedBusSeats.some(s => booked.has(s))) {
            $("bookingError").textContent = "One of your selected seats was just booked. Please re-select.";
            selectedBusSeats = [];
            renderBusSeats();
            $("details").classList.add("hidden");
            return;
        }

        booking = {
            id: "ST-BUS-" + Date.now().toString().slice(-6),
            type: "bus",
            name,
            mobile,
            from: currentSearch.from,
            to: currentSearch.to,
            date: currentSearch.date,
            direction: currentSearch.direction,
            seats: [...selectedBusSeats].sort((a, b) => a - b),
            seatCount: selectedBusSeats.length,
            fare: selectedOption.price,
            total,
            payment,
            paymentStatus: payment === "Cash" ? "Cash on Journey" : "UPI Pending"
        };
    } else {
        const ride = selectedOption.ride;
        const seatsLeft = ride.totalSeats - getCarSeatsBooked(ride.id);

        if (currentSearch.passengers > seatsLeft) {
            $("bookingError").textContent = `Sorry, only ${seatsLeft} seat(s) left in this car.`;
            renderResults();
            $("details").classList.add("hidden");
            return;
        }

        booking = {
            id: "ST-CAR-" + Date.now().toString().slice(-6),
            type: "car",
            rideId: ride.id,
            driverName: ride.driverName,
            driverMobile: ride.driverMobile,
            carModel: ride.carModel,
            time: ride.time,
            name,
            mobile,
            from: currentSearch.from,
            to: currentSearch.to,
            date: currentSearch.date,
            seatCount: currentSearch.passengers,
            fare: Number(ride.price),
            total,
            payment,
            paymentStatus: payment === "Cash" ? "Cash on Journey" : "UPI Pending"
        };
    }

    bookings.push(booking);
    saveBookings();

    showTicket(booking);
    renderResults();

    $("details").classList.add("hidden");
    $("seats").classList.add("hidden");
});

function showTicket(b) {
    const box = $("ticketDetails");
    box.innerHTML = "";

    const isBus = !b.type || b.type === "bus";

    addText(box, `Booking ID: ${b.id}`, "p");
    addText(box, `Service: ${isBus ? "Sai Travells Express Bus" : "Shared Car Ride (Car Pool)"}`, "p");
    if (!isBus) {
        addText(box, `Driver: ${b.driverName} (${b.carModel})`, "p");
        addText(box, `Driver Contact: ${b.driverMobile}`, "p");
    }
    addText(box, `Passenger: ${b.name} (${b.mobile})`, "p");
    addText(box, `Route: ${b.from} → ${b.to}`, "p");
    addText(box, `Date: ${b.date}${b.time ? " | " + formatTime12h(b.time) : ""}`, "p");
    addText(
        box,
        isBus ? `Seats: ${b.seats.map(n => String(n).padStart(2, "0")).join(", ")}` : `Seats Booked: ${b.seatCount}`,
        "p"
    );
    addText(box, `Total Amount: ₹${b.total} (${b.paymentStatus})`, "p");

    // WhatsApp message (₹0 click-to-chat link!)
    const msg = isBus
        ?
`Sai Travells - Bus Ticket Confirmation

Booking ID: ${b.id}
Passenger: ${b.name}
Mobile: ${b.mobile}
Route: ${b.from} to ${b.to}
Date: ${b.date}
Seats: ${b.seats.map(n => String(n).padStart(2, "0")).join(", ")}
Total: ₹${b.total}
Payment: ${b.paymentStatus}`
        :
`Sai Travells - Car Pool Seat Booking

Booking ID: ${b.id}
Driver: ${b.driverName} (${b.carModel})
Passenger: ${b.name}
Mobile: ${b.mobile}
Route: ${b.from} to ${b.to}
Date & Time: ${b.date} | ${formatTime12h(b.time)}
Seats Booked: ${b.seatCount}
Total: ₹${b.total}
Payment: ${b.paymentStatus}`;

    const targetNumber = isBus
        ? OWNER_WHATSAPP
        : (b.driverMobile ? `91${b.driverMobile}` : "");

    $("whatsappBtn").href =
        `https://wa.me/${targetNumber}?text=${encodeURIComponent(msg)}`;
    $("whatsappBtn").textContent = isBus
        ? "Send Ticket to Owner (WhatsApp)"
        : `WhatsApp Driver (${b.driverName})`;

    $("whatsappNote").textContent =
        "Confirmation opens directly in WhatsApp (₹0 free — no SMS charges).";

    $("ticket").classList.remove("hidden");
    $("ticket").scrollIntoView({ behavior: "smooth" });
}

$("printTicketBtn").addEventListener("click", () => window.print());

$("newBooking").addEventListener("click", () => {
    $("bookingForm").reset();
    document.querySelectorAll(".pay-card").forEach(c => {
        c.classList.toggle("active", c.dataset.pay === "Cash");
    });
    updatePaymentInfo();
    resetSearch();
    window.scrollTo({ top: 0, behavior: "smooth" });
});


// =====================================
// 11. POST A RIDE (BlaBlaCar Driver Mode)
// =====================================

$("postRideForm").addEventListener("submit", event => {
    event.preventDefault();
    $("postRideError").textContent = "";
    $("postRideSuccess").textContent = "";

    const driverName = $("driverName").value.trim();
    const driverMobile = $("driverMobile").value.trim();
    const from = $("rideFrom").value;
    const to = $("rideTo").value;
    const date = $("rideDate").value;
    const time = $("rideTime").value;
    const carModel = $("carModel").value.trim();
    const price = Number($("ridePrice").value);
    const totalSeats = Number($("rideSeats").value);
    const ac = $("rideAc").value;
    const note = $("rideNote").value.trim();

    if (!driverName || !carModel) {
        $("postRideError").textContent = "Please enter driver name and car model.";
        return;
    }

    if (!/^[0-9]{10}$/.test(driverMobile)) {
        $("postRideError").textContent = "Enter a valid 10-digit WhatsApp number.";
        return;
    }

    if (from === to) {
        $("postRideError").textContent = "From and To stops cannot be the same.";
        return;
    }

    if (!date || date < localDate()) {
        $("postRideError").textContent = "Please select today or a future date.";
        return;
    }

    if (!price || price < 50) {
        $("postRideError").textContent = "Price per seat must be at least ₹50.";
        return;
    }

    const newRide = {
        id: "RIDE-" + Date.now().toString().slice(-6),
        driverName,
        driverMobile,
        from,
        to,
        date,
        time,
        carModel,
        ac,
        totalSeats,
        price,
        note
    };

    sharedRides.unshift(newRide);
    saveSharedRides();

    $("postRideForm").reset();
    fillStopSelect("rideFrom", "Dholpur");
    fillStopSelect("rideTo", "Jaipur");
    syncAllCityPickers();
    $("rideDate").value = localDate();
    $("rideTime").value = "08:00";

    $("postRideSuccess").textContent =
        `✓ Ride published! Passengers searching ${from} → ${to} on ${date} can now see your car.`;
});


// =====================================
// 12. OWNER DASHBOARD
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
    if (currentSearch) renderResults();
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

    // Render Bookings list
    const bookingList = $("bookingList");
    bookingList.innerHTML = "";

    if (bookings.length === 0) {
        addText(bookingList, "No bookings yet. Book a bus or car seat to see it here!", "p", "small");
    } else {
        [...bookings].reverse().forEach(b => {
            const isBus = !b.type || b.type === "bus";
            const item = document.createElement("div");
            item.className = `booking-item ${isBus ? "bus" : "car"}`;

            const info = document.createElement("div");
            const row = document.createElement("div");
            row.className = "badge-row";
            addText(row, isBus ? "Bus" : "Car Pool", "span", `type-badge ${isBus ? "bus" : "car"}`);
            addText(row, b.id, "span", "small");
            info.appendChild(row);

            addText(info, b.name, "h3");
            addText(info, `${b.from} → ${b.to} | ${b.date}`, "p");
            addText(info, `Mobile: ${b.mobile} | Amount: ₹${b.total} (${b.paymentStatus})`, "p");
            if (isBus && b.seats) {
                addText(info, `Seats: ${b.seats.map(n => String(n).padStart(2, "0")).join(", ")}`, "p");
            } else {
                addText(info, `Driver: ${b.driverName || "N/A"} | Seats: ${b.seatCount}`, "p");
            }

            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "danger-btn";
            cancelBtn.textContent = "Cancel";
            cancelBtn.addEventListener("click", () => {
                bookings = bookings.filter(entry => entry.id !== b.id);
                saveBookings();
                renderDashboard();
                if (currentSearch) renderResults();
            });

            item.appendChild(info);
            item.appendChild(cancelBtn);
            bookingList.appendChild(item);
        });
    }

    // Render Posted Rides list
    const ridesList = $("postedRidesList");
    ridesList.innerHTML = "";

    if (sharedRides.length === 0) {
        addText(ridesList, "No shared rides posted yet.", "p", "small");
    } else {
        sharedRides.forEach(ride => {
            const booked = getCarSeatsBooked(ride.id);
            const left = Math.max(0, ride.totalSeats - booked);

            const item = document.createElement("div");
            item.className = "booking-item car";

            const info = document.createElement("div");
            addText(info, `${ride.driverName} — ${ride.carModel} (${ride.ac})`, "h3");
            addText(info, `${ride.from} → ${ride.to} | ${ride.date} at ${formatTime12h(ride.time)}`, "p");
            addText(info, `₹${ride.price}/seat | ${left}/${ride.totalSeats} seats left | Phone: ${ride.driverMobile}`, "p");

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "danger-btn";
            delBtn.textContent = "Delete";
            delBtn.addEventListener("click", () => {
                sharedRides = sharedRides.filter(r => r.id !== ride.id);
                saveSharedRides();
                renderDashboard();
                if (currentSearch) renderResults();
            });

            item.appendChild(info);
            item.appendChild(delBtn);
            ridesList.appendChild(item);
        });
    }
}

renderDashboard();
