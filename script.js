// =====================================
// 0. APPEARANCE & THEME SWITCHER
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

// Cumulative bus fares in rupees
const busFarePosition = [0, 40, 150, 250, 300, 350, 400, 450];
const majorHubs = new Set(["Dholpur", "Bharatpur", "Dausa", "Jaipur"]);
const TOTAL_BUS_SEATS = 40;

// Owner's WhatsApp number for Bus bookings (country code + 10 digits).
// Example: "919876543210". Leave empty to pick a contact manually.
const OWNER_WHATSAPP = "";

const $ = id => document.getElementById(id);

// App state
let activeMode = "all";       // Hero tab: "all" | "bus" | "car"
let activeFilter = "all";     // Results filter: "all" | "bus" | "car" | "price"
let currentSearch = null;     // { from, to, date, passengers, direction }
let selectedRideId = "BUS-EXPRESS";
let selectedOption = null;
let selectedBusSeats = [];

let bookings = JSON.parse(localStorage.getItem("saiBookings") || "[]");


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

function calculateBusFare(from, to) {
    const fromIndex = stops.indexOf(from);
    const toIndex = stops.indexOf(to);
    return Math.abs(busFarePosition[toIndex] - busFarePosition[fromIndex]);
}

function formatTime12h(time24) {
    if (!time24 || !time24.includes(":")) return time24 || "";
    const [hStr, m] = time24.split(":");
    let h = Number(hStr);
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${String(h).padStart(2, "0")}:${m} ${ampm}`;
}

function saveBookings() {
    localStorage.setItem("saiBookings", JSON.stringify(bookings));
}

function saveSharedRides() {
    localStorage.setItem("saiSharedRides", JSON.stringify(sharedRides));
}


// =====================================
// 3. DEMO SHARED CAR RIDES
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

let sharedRides = JSON.parse(localStorage.getItem("saiSharedRides") || "null");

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

    const hero = $("heroSection");
    if (hero) {
        hero.classList.toggle("hidden", viewId !== "searchView");
    }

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

// Hero mode tabs
document.querySelectorAll(".mode-tab").forEach(tab => {
    tab.addEventListener("click", () => {
        activeMode = tab.dataset.mode;

        document.querySelectorAll(".mode-tab").forEach(t => {
            const isActive = t === tab;
            t.classList.toggle("active", isActive);
            t.setAttribute("aria-selected", String(isActive));
        });

        const btnText =
            activeMode === "bus" ? "Search Buses"
            : activeMode === "car" ? "Search Cars"
            : "Search Rides";
        $("searchBtnLabel").textContent = btnText;

        setFilter(activeMode === "all" ? "all" : activeMode);
    });
});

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
    $("passengers").value = "1";
}

initForms();

function showRailPanel(panelId) {
    ["carPrompt", "seats", "details", "ticket"].forEach(id => {
        $(id).classList.toggle("hidden", id !== panelId);
    });
}

function resetSearch() {
    currentSearch = null;
    selectedRideId = "BUS-EXPRESS";
    selectedOption = null;
    selectedBusSeats = [];

    const grid = $("workspaceGrid");
    if (grid) grid.classList.add("hidden");

    showRailPanel("seats");
    setMessage($("searchError"), "");
    setMessage($("seatError"), "");
    setMessage($("bookingError"), "");
}


// =====================================
// 4B. CUSTOM CITY PICKERS, PAX & PAYMENT
// =====================================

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

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "combo-trigger";

    const left = document.createElement("div");
    left.className = "combo-trigger-left";

    const leadIcon = makeIcon(
        role === "to" ? "location_on" : "trip_origin",
        `combo-lead-icon${role === "to" ? " to" : ""}`
    );

    const valSpan = document.createElement("span");
    valSpan.className = "combo-value";

    left.appendChild(leadIcon);
    left.appendChild(valSpan);

    const chevron = makeIcon("expand_more", "combo-chevron");

    trigger.appendChild(left);
    trigger.appendChild(chevron);

    const menu = document.createElement("div");
    menu.className = "combo-menu";

    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "combo-search";
    searchInput.placeholder = "Search stop...";

    const optionsList = document.createElement("div");
    optionsList.className = "combo-options";

    menu.appendChild(searchInput);
    menu.appendChild(optionsList);

    wrap.appendChild(trigger);
    wrap.appendChild(menu);

    function renderOptions(query = "") {
        optionsList.innerHTML = "";
        const q = query.trim().toLowerCase();

        const filtered = stops.filter(stop => stop.toLowerCase().includes(q));

        if (filtered.length === 0) {
            addText(optionsList, "No matching stop found", "p", "combo-empty");
            return;
        }

        filtered.forEach(stop => {
            const isSelected = selectEl.value === stop;
            const optBtn = document.createElement("button");
            optBtn.type = "button";
            optBtn.className = `combo-option ${isSelected ? "selected" : ""}`;

            addText(optBtn, stop, "span", "combo-opt-name");
            addText(
                optBtn,
                majorHubs.has(stop) ? "Major Hub" : "Highway Stop",
                "span",
                "combo-opt-sub"
            );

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
        valSpan.textContent = selectEl.value || stops[0];
    }

    trigger.addEventListener("click", event => {
        event.stopPropagation();
        const isOpen = wrap.classList.contains("open");
        closeAllCityPickers(wrap);
        wrap.classList.toggle("open", !isOpen);
        if (!isOpen) {
            searchInput.value = "";
            renderOptions("");
            setTimeout(() => searchInput.focus(), 30);
        }
    });

    searchInput.addEventListener("input", () => renderOptions(searchInput.value));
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

// Compact Passenger Stepper (1-6)
function setPassengers(count) {
    const clamped = Math.max(1, Math.min(6, Number(count) || 1));
    $("passengers").value = String(clamped);
    $("paxDisplay").textContent = String(clamped);
    $("paxMinus").disabled = clamped <= 1;
    $("paxPlus").disabled = clamped >= 6;

    if (selectedBusSeats.length > clamped) {
        selectedBusSeats = selectedBusSeats.slice(0, clamped);
    }

    $("passengers").dispatchEvent(new Event("change"));
}

$("paxMinus").addEventListener("click", () => {
    setPassengers(Number($("passengers").value) - 1);
});

$("paxPlus").addEventListener("click", () => {
    setPassengers(Number($("passengers").value) + 1);
});

$("paxMinus").disabled = true;

// Payment Method Cards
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

// Stop Swaps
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

// Popular Routes Chips
document.querySelectorAll(".quick-route").forEach(btn => {
    btn.addEventListener("click", () => {
        const [f, t] = btn.dataset.route.split(",");
        $("from").value = f;
        $("to").value = t;
        syncAllCityPickers();
        resetSearch();
        $("searchBtn").focus();
    });
});

["from", "to", "date", "passengers"].forEach(id => {
    $(id).addEventListener("change", resetSearch);
});


// =====================================
// 5. CURRENT LOCATION
// =====================================

$("locationBtn").addEventListener("click", () => {
    if (!navigator.geolocation) {
        $("locationStatus").textContent = "Location unsupported · Pick manually";
        return;
    }

    $("locationStatus").textContent = "Detecting location...";

    navigator.geolocation.getCurrentPosition(
        position => {
            const lat = position.coords.latitude.toFixed(3);
            const lon = position.coords.longitude.toFixed(3);
            $("locationStatus").textContent = `Detected (${lat}, ${lon}) · Confirm stop`;
        },
        () => {
            $("locationStatus").textContent = "Location unavailable · Confirm stop";
        },
        { enableHighAccuracy: true, timeout: 10000 }
    );
});


// =====================================
// 6. AVAILABILITY CALCULATIONS
// =====================================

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

function doesRideMatchRoute(ride, searchFrom, searchTo) {
    const rFrom = stops.indexOf(ride.from);
    const rTo = stops.indexOf(ride.to);
    const sFrom = stops.indexOf(searchFrom);
    const sTo = stops.indexOf(searchTo);

    if (rFrom === -1 || rTo === -1 || sFrom === -1 || sTo === -1) return false;

    if (rFrom < rTo && sFrom < sTo) {
        return sFrom >= rFrom && sTo <= rTo;
    }
    if (rFrom > rTo && sFrom > sTo) {
        return sFrom <= rFrom && sTo >= rTo;
    }
    return false;
}


// =====================================
// 7. UNIFIED SEARCH & FILTER
// =====================================

function setFilter(filter) {
    activeFilter = filter;
    document.querySelectorAll(".filter-bar .filter-chip").forEach(chip => {
        const isActive = chip.dataset.filter === filter;
        chip.classList.toggle("active", isActive);
        chip.setAttribute("aria-pressed", String(isActive));
    });
    if (currentSearch) {
        const inBookingOrTicket = !$("details").classList.contains("hidden") || !$("ticket").classList.contains("hidden");
        if (!inBookingOrTicket) {
            if (filter === "car") {
                showRailPanel("carPrompt");
            } else {
                showRailPanel("seats");
                renderBusSeats();
            }
        }
        renderResults();
    }
}

document.querySelectorAll(".filter-bar .filter-chip").forEach(chip => {
    chip.addEventListener("click", () => setFilter(chip.dataset.filter));
});

function buildBusOption(from, to, date, direction) {
    const bookedBusSeats = new Set(getBookedBusSeats(date, direction));
    const busSeatsLeft = TOTAL_BUS_SEATS - bookedBusSeats.size;
    return {
        id: "BUS-EXPRESS",
        type: "bus",
        title: "Sai Travells Express",
        routeText: `${from} → ${to}`,
        subText: "40-Seater AC Coach · Daily Service",
        timeText: "07:00 AM / 04:00 PM",
        seatsLeft: busSeatsLeft,
        price: calculateBusFare(from, to),
        note: ""
    };
}

function confirmRouteSearch(scrollToResults = true) {
    setMessage($("searchError"), "");

    const from = $("from").value;
    const to = $("to").value;
    const date = $("date").value;
    const passengers = Number($("passengers").value);

    if (from === to) {
        setMessage($("searchError"), "From and To stops cannot be the same.");
        return;
    }

    if (!date || date < localDate()) {
        setMessage($("searchError"), "Please select today or a valid future journey date.");
        return;
    }

    const direction = stops.indexOf(from) < stops.indexOf(to) ? "JAIPUR" : "DHOLPUR";
    currentSearch = { from, to, date, passengers, direction };

    const busOpt = buildBusOption(from, to, date, direction);
    selectedRideId = "BUS-EXPRESS";
    selectedOption = busOpt;
    selectedBusSeats = [];
    setMessage($("seatError"), "");
    setMessage($("bookingError"), "");

    $("workspaceGrid").classList.remove("hidden");
    setFilter(activeMode === "all" ? "all" : activeMode);

    if (scrollToResults) {
        $("workspaceGrid").scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

$("searchBtn").addEventListener("click", () => confirmRouteSearch(true));

function renderResults() {
    if (!currentSearch) return;

    const { from, to, date, passengers, direction } = currentSearch;
    $("resultsSubtitle").textContent =
        `${from} → ${to} · ${date} · ${passengers} Seat${passengers > 1 ? "s" : ""}`;

    const busOption = buildBusOption(from, to, date, direction);

    const matchingCars = sharedRides
        .filter(ride => ride.date === date && doesRideMatchRoute(ride, from, to))
        .map(ride => {
            const seatsLeft = Math.max(0, ride.totalSeats - getCarSeatsBooked(ride.id));
            return {
                id: ride.id,
                type: "car",
                ride,
                title: `${ride.driverName} · ${ride.carModel}`,
                routeText: `${ride.from} → ${ride.to}` +
                    (ride.from !== from || ride.to !== to ? ` (Boarding: ${from} → ${to})` : ""),
                subText: `${ride.ac} Car Pool · ${ride.from} → ${ride.to}` +
                    (ride.from !== from || ride.to !== to ? ` · Boarding ${from} → ${to}` : ""),
                timeText: formatTime12h(ride.time),
                seatsLeft,
                price: Number(ride.price),
                note: ride.note || ""
            };
        });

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
        addText(empty, "No shared car rides match this route & date.", "h3");
        addText(empty, "Switch to Express Bus or post your own ride to fill empty seats.", "p", "body-md muted");

        const postBtn = document.createElement("button");
        postBtn.type = "button";
        postBtn.className = "outline-pill";
        postBtn.appendChild(makeIcon("add_circle"));
        addText(postBtn, "Post Your Car Ride", "span");
        postBtn.addEventListener("click", () => switchView("postRideView"));
        empty.appendChild(postBtn);

        list.appendChild(empty);
        return;
    }

    items.forEach(item => {
        const isSelected = selectedRideId === item.id;
        const card = document.createElement("article");
        card.className = `ride-card ${item.type}${isSelected ? " selected" : ""}`;

        // Top row
        const top = document.createElement("div");
        top.className = "ride-card-top";

        const left = document.createElement("div");
        left.className = "ride-card-left";

        const iconBox = document.createElement("div");
        iconBox.className = `ride-icon-box ${item.type}`;
        iconBox.appendChild(makeIcon(item.type === "bus" ? "directions_bus" : "directions_car"));
        left.appendChild(iconBox);

        const info = document.createElement("div");
        const titleRow = document.createElement("div");
        titleRow.className = "ride-title-row";
        addText(titleRow, item.title, "h3");
        addText(titleRow, item.type === "bus" ? "Express Bus" : "Car Pool", "span", `type-badge ${item.type}`);
        info.appendChild(titleRow);

        addText(info, item.subText, "p", "body-md muted");
        if (item.note) {
            addText(info, item.note, "p", "ride-note");
        }

        left.appendChild(info);
        top.appendChild(left);

        const priceBox = document.createElement("div");
        priceBox.className = "ride-price-box";
        addText(priceBox, `₹${item.price}`, "strong", "mono-lg");
        addText(priceBox, "per seat", "span");
        top.appendChild(priceBox);

        // Bottom row
        const bottom = document.createElement("div");
        bottom.className = "ride-card-bottom";

        const metaRow = document.createElement("div");
        metaRow.className = "ride-meta-row";

        const timeItem = document.createElement("span");
        timeItem.className = "ride-meta-item mono-sm";
        timeItem.appendChild(makeIcon("schedule", "muted"));
        addText(timeItem, item.timeText, "span");
        metaRow.appendChild(timeItem);

        const enoughSeats = item.seatsLeft >= passengers;
        const seatText = item.seatsLeft === 0
            ? "Sold Out"
            : enoughSeats
                ? `${item.seatsLeft} seat${item.seatsLeft > 1 ? "s" : ""} left`
                : `Only ${item.seatsLeft} left`;

        const seatItem = document.createElement("span");
        seatItem.className = `ride-meta-item ride-seats ${enoughSeats ? "" : "full"}`;
        seatItem.appendChild(makeIcon("event_seat"));
        addText(seatItem, seatText, "span");
        metaRow.appendChild(seatItem);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `book-btn ${item.type === "car" ? "car-btn" : ""}`;
        btn.textContent = item.type === "bus" ? "Select Seats" : "Book Car Seat";
        btn.disabled = !enoughSeats;

        btn.addEventListener("click", () => {
            selectedRideId = item.id;
            renderResults();
            if (item.type === "bus") {
                startBusSeatSelection(item);
            } else {
                startCarBooking(item);
            }
        });

        bottom.appendChild(metaRow);
        bottom.appendChild(btn);

        card.appendChild(top);
        card.appendChild(bottom);
        list.appendChild(card);
    });
}


// =====================================
// 8. BUS SEAT SELECTION FLOW
// =====================================

function startBusSeatSelection(busOption) {
    selectedOption = busOption;
    setMessage($("seatError"), "");
    showRailPanel("seats");
    renderBusSeats();

    if (window.innerWidth < 1080) {
        $("seats").scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

function renderBusSeats() {
    if (!currentSearch || !selectedOption) return;

    const busOption = selectedOption.type === "bus"
        ? selectedOption
        : buildBusOption(currentSearch.from, currentSearch.to, currentSearch.date, currentSearch.direction);

    $("seatSubtext").textContent =
        `Sai Travells Express · ${currentSearch.from} → ${currentSearch.to}`;
    $("seatUnitFare").textContent = `₹${busOption.price}`;

    const grid = $("seatGrid");
    grid.innerHTML = "";

    const booked = new Set(getBookedBusSeats(currentSearch.date, currentSearch.direction));

    for (let row = 0; row < 10; row++) {
        const rowEl = document.createElement("div");
        rowEl.className = "seat-row";

        for (let col = 0; col < 5; col++) {
            if (col === 2) {
                const aisle = document.createElement("div");
                aisle.className = "aisle-num";
                aisle.textContent = String(row + 1);
                rowEl.appendChild(aisle);
                continue;
            }

            const seatOffset = col < 2 ? col : col - 1;
            const seatNumber = row * 4 + seatOffset + 1;
            const isBooked = booked.has(seatNumber);
            const isSelected = selectedBusSeats.includes(seatNumber);

            const seatBtn = document.createElement("button");
            seatBtn.type = "button";
            seatBtn.className = `seat${isSelected ? " selected" : ""}`;
            seatBtn.textContent = String(seatNumber);
            seatBtn.disabled = isBooked;
            seatBtn.setAttribute(
                "aria-label",
                `Seat ${seatNumber} ${isBooked ? "booked" : isSelected ? "selected" : "available"}`
            );

            seatBtn.addEventListener("click", () => toggleBusSeat(seatNumber));
            rowEl.appendChild(seatBtn);
        }

        grid.appendChild(rowEl);
    }

    updateBusSeatSummary(busOption.price);
}

function toggleBusSeat(seatNumber) {
    if (selectedOption?.type !== "bus") {
        selectedOption = buildBusOption(
            currentSearch.from,
            currentSearch.to,
            currentSearch.date,
            currentSearch.direction
        );
        selectedRideId = "BUS-EXPRESS";
        renderResults();
    }

    if (selectedBusSeats.includes(seatNumber)) {
        selectedBusSeats = selectedBusSeats.filter(n => n !== seatNumber);
    } else if (currentSearch.passengers === 1) {
        // Single-seat selection swaps smoothly without requiring deselection
        selectedBusSeats = [seatNumber];
    } else {
        if (selectedBusSeats.length >= currentSearch.passengers) {
            setMessage(
                $("seatError"),
                `You can only select ${currentSearch.passengers} seats. Deselect one first.`
            );
            return;
        }
        selectedBusSeats.push(seatNumber);
    }

    setMessage($("seatError"), "");
    renderBusSeats();
}

function updateBusSeatSummary(unitPrice = 0) {
    const formatted = selectedBusSeats
        .slice()
        .sort((a, b) => a - b)
        .map(n => String(n).padStart(2, "0"));

    $("selectedSeats").textContent = formatted.join(", ") || "None";
    $("total").textContent = `₹${selectedBusSeats.length * unitPrice}`;
}

$("continueBtn").addEventListener("click", () => {
    if (!currentSearch) return;
    if (!selectedOption || selectedOption.type !== "bus") {
        selectedOption = buildBusOption(
            currentSearch.from,
            currentSearch.to,
            currentSearch.date,
            currentSearch.direction
        );
    }

    if (selectedBusSeats.length !== currentSearch.passengers) {
        setMessage(
            $("seatError"),
            `Please select ${currentSearch.passengers} seat${currentSearch.passengers > 1 ? "s" : ""} to continue.`
        );
        return;
    }

    setMessage($("seatError"), "");
    openDetailsForm();
});


// =====================================
// 9. CAR POOL & DETAILS FLOW
// =====================================

function startCarBooking(carOption) {
    selectedOption = carOption;
    openDetailsForm();
}

function openDetailsForm() {
    const isBus = selectedOption.type === "bus";
    const total = currentSearch.passengers * selectedOption.price;

    $("detailsTitle").textContent = isBus
        ? "Complete Your Booking"
        : `Book with ${selectedOption.ride.driverName}`;

    $("finalType").textContent = isBus
        ? "Sai Travells Express"
        : `Car Pool · ${selectedOption.ride.carModel}`;

    $("finalRoute").textContent = `${currentSearch.from} → ${currentSearch.to}`;
    $("finalDateTime").textContent = `${currentSearch.date} · ${selectedOption.timeText}`;

    if (isBus) {
        const seatStr = selectedBusSeats
            .slice()
            .sort((a, b) => a - b)
            .map(n => String(n).padStart(2, "0"))
            .join(", ");
        $("finalSeatRow").textContent = `Bus Seats: ${seatStr}`;
    } else {
        $("finalSeatRow").textContent = `Car Pool: ${currentSearch.passengers} seat${currentSearch.passengers > 1 ? "s" : ""}`;
    }

    $("finalTotal").textContent = `₹${total}`;
    setMessage($("bookingError"), "");

    showRailPanel("details");
    if (window.innerWidth < 1080) {
        $("details").scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

$("backToSeatsBtn").addEventListener("click", () => {
    if (selectedOption && selectedOption.type === "car") {
        if (activeFilter === "car") {
            showRailPanel("carPrompt");
            return;
        }
        selectedRideId = "BUS-EXPRESS";
        selectedOption = buildBusOption(
            currentSearch.from,
            currentSearch.to,
            currentSearch.date,
            currentSearch.direction
        );
        renderResults();
    }
    showRailPanel("seats");
    renderBusSeats();
});

function updatePaymentInfo() {
    $("paymentInfo").textContent = $("payment").value === "Cash"
        ? "Pay the amount in cash directly during your journey."
        : "Pay via UPI directly to the driver or owner with zero gateway fee.";
}

$("payment").addEventListener("change", updatePaymentInfo);
updatePaymentInfo();


// =====================================
// 10. CONFIRM BOOKING & BOARDING PASS
// =====================================

$("bookingForm").addEventListener("submit", event => {
    event.preventDefault();
    setMessage($("bookingError"), "");

    if (!currentSearch || !selectedOption) return;

    const name = $("name").value.trim();
    const mobile = $("mobile").value.trim();
    const payment = $("payment").value;

    if (!name) {
        setMessage($("bookingError"), "Please enter passenger name.");
        return;
    }

    if (!/^[0-9]{10}$/.test(mobile)) {
        setMessage($("bookingError"), "Enter a valid 10-digit WhatsApp number.");
        return;
    }

    const isBus = selectedOption.type === "bus";
    const total = currentSearch.passengers * selectedOption.price;
    let booking;

    if (isBus) {
        const booked = new Set(getBookedBusSeats(currentSearch.date, currentSearch.direction));
        if (selectedBusSeats.some(s => booked.has(s))) {
            setMessage($("bookingError"), "One of your selected seats was just booked. Please re-select.");
            selectedBusSeats = [];
            renderBusSeats();
            showRailPanel("seats");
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
            setMessage($("bookingError"), `Sorry, only ${seatsLeft} seat(s) left in this car.`);
            renderResults();
            showRailPanel("seats");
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
});

function addTicketRow(container, label, value, valueClass = "", isTotal = false) {
    const row = document.createElement("div");
    row.className = `ticket-row${isTotal ? " total-row" : ""}`;
    addText(row, label, "span");
    addText(row, value, "strong", valueClass);
    container.appendChild(row);
}

function showTicket(b) {
    const box = $("ticketDetails");
    box.innerHTML = "";

    const isBus = !b.type || b.type === "bus";
    $("ticketPnr").textContent = `PNR: ${b.id}`;

    addTicketRow(box, "Service", isBus ? "Sai Travells Express Bus" : "Car Pool Ride");
    if (!isBus) {
        addTicketRow(box, "Driver", `${b.driverName} (${b.carModel})`);
        addTicketRow(box, "Driver Phone", b.driverMobile, "mono-sm");
    }
    addTicketRow(box, "Passenger", `${b.name} (${b.mobile})`);
    addTicketRow(box, "Route", `${b.from} → ${b.to}`);
    addTicketRow(box, "Date", `${b.date}${b.time ? " · " + formatTime12h(b.time) : ""}`, "mono-sm");
    addTicketRow(
        box,
        "Seats",
        isBus ? b.seats.map(n => String(n).padStart(2, "0")).join(", ") : `${b.seatCount} seat(s)`,
        "mono-sm"
    );
    addTicketRow(box, `Total (${b.paymentStatus})`, `₹${b.total}`, "mono-lg primary-text", true);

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

    $("whatsappBtn").href = `https://wa.me/${targetNumber}?text=${encodeURIComponent(msg)}`;
    $("whatsappBtnText").textContent = isBus
        ? "Send Ticket to Owner (WhatsApp)"
        : `WhatsApp Driver (${b.driverName})`;

    $("whatsappNote").textContent =
        "Confirmation opens directly in WhatsApp (free — no SMS charges).";

    showRailPanel("ticket");
    if (window.innerWidth < 1080) {
        $("ticket").scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

$("printTicketBtn").addEventListener("click", () => window.print());

$("newBooking").addEventListener("click", () => {
    $("bookingForm").reset();
    $("payment").value = "Cash";
    document.querySelectorAll(".pay-card").forEach(c => {
        c.classList.toggle("active", c.dataset.pay === "Cash");
    });
    updatePaymentInfo();
    resetSearch();
    window.scrollTo({ top: 0, behavior: "smooth" });
});


// =====================================
// 11. POST A RIDE (Driver Mode)
// =====================================

$("postRideForm").addEventListener("submit", event => {
    event.preventDefault();
    setMessage($("postRideError"), "");
    setMessage($("postRideSuccess"), "");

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
        setMessage($("postRideError"), "Please enter driver name and car model.");
        return;
    }

    if (!/^[0-9]{10}$/.test(driverMobile)) {
        setMessage($("postRideError"), "Enter a valid 10-digit WhatsApp number.");
        return;
    }

    if (from === to) {
        setMessage($("postRideError"), "From and To stops cannot be the same.");
        return;
    }

    if (!date || date < localDate()) {
        setMessage($("postRideError"), "Please select today or a future date.");
        return;
    }

    if (!price || price < 50) {
        setMessage($("postRideError"), "Price per seat must be at least ₹50.");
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

    setMessage(
        $("postRideSuccess"),
        `✓ Ride published! Passengers searching ${from} → ${to} on ${date} can now book your car.`
    );

    if (currentSearch) renderResults();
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

    const bookingList = $("bookingList");
    bookingList.innerHTML = "";

    if (bookings.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        addText(empty, "No bookings recorded yet.", "h3");
        addText(empty, "Book a bus seat or shared car ride from Find Ride to see it here.", "p", "body-md muted");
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
            addText(info, `Mobile: ${b.mobile} · ₹${b.total} (${b.paymentStatus})`, "p");
            if (isBus && b.seats) {
                addText(info, `Seats: ${b.seats.map(n => String(n).padStart(2, "0")).join(", ")}`, "p", "mono-sm");
            } else {
                addText(info, `Driver: ${b.driverName || "N/A"} · ${b.seatCount} seat(s)`, "p");
            }

            left.appendChild(info);

            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "danger-pill";
            cancelBtn.textContent = "Cancel";
            cancelBtn.addEventListener("click", () => {
                bookings = bookings.filter(entry => entry.id !== b.id);
                saveBookings();
                renderDashboard();
                if (currentSearch) {
                    renderResults();
                    renderBusSeats();
                }
            });

            item.appendChild(left);
            item.appendChild(cancelBtn);
            bookingList.appendChild(item);
        });
    }

    const ridesList = $("postedRidesList");
    ridesList.innerHTML = "";

    if (sharedRides.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        addText(empty, "No shared car rides posted.", "h3");
        addText(empty, "Post a ride or click Reset Demo Rides above.", "p", "body-md muted");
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
            addText(info, `₹${ride.price}/seat · ${leftSeats}/${ride.totalSeats} seats left · Phone: ${ride.driverMobile}`, "p");

            left.appendChild(info);

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "danger-pill";
            delBtn.textContent = "Delete";
            delBtn.addEventListener("click", () => {
                sharedRides = sharedRides.filter(r => r.id !== ride.id);
                saveSharedRides();
                renderDashboard();
                if (currentSearch) renderResults();
            });

            item.appendChild(left);
            item.appendChild(delBtn);
            ridesList.appendChild(item);
        });
    }
}


// =====================================
// 13. INITIAL BOOTSTRAP
// =====================================

(function bootstrapWorkspace() {
    resetSearch();
    renderDashboard();
})();
