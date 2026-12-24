// =====================================
// 1. ROUTE AND FARE DATA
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

// Sample cumulative fares in rupees.
// These are demo values, not official rates.

const farePosition = [
    0, 40, 150, 250, 300, 350, 400, 450
];

const TOTAL_SEATS = 40;

// Add owner's WhatsApp number with country code.
// Example format: 91 followed by 10 digits.
// Leave empty to share with a contact manually.

const OWNER_WHATSAPP = "";

const $ = id => document.getElementById(id);

let selectedSeats = [];
let currentJourney = null;
let demoOtp = "";
let otpExpiry = 0;
let otpMobile = "";

let bookings = JSON.parse(
    localStorage.getItem("saiBookings") || "[]"
);


// =====================================
// 2. DATE SETUP
// =====================================

function localDate() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

$("date").min = localDate();
$("date").value = localDate();


// =====================================
// 3. ROUTE DROPDOWNS
// =====================================

function loadStops() {
    $("from").innerHTML = "";
    $("to").innerHTML = "";

    stops.forEach(stop => {
        $("from").add(new Option(stop, stop));
        $("to").add(new Option(stop, stop));
    });

    $("from").value = "Dholpur";
    $("to").value = "Jaipur";
}

loadStops();

function resetJourney() {
    currentJourney = null;
    selectedSeats = [];
    demoOtp = "";
    otpMobile = "";

    ["results", "seats", "details", "ticket"].forEach(id => {
        $(id).classList.add("hidden");
    });

    $("searchError").textContent = "";
}

$("swap").addEventListener("click", () => {
    const temp = $("from").value;

    $("from").value = $("to").value;
    $("to").value = temp;

    resetJourney();
});

["from", "to", "date", "passengers"].forEach(id => {
    $(id).addEventListener("change", resetJourney);
});


// =====================================
// 4. CURRENT LOCATION
// =====================================

$("locationBtn").addEventListener("click", () => {

    if (!navigator.geolocation) {
        $("locationStatus").textContent =
            "Location is not supported. Select a stop manually.";
        return;
    }

    $("locationStatus").textContent =
        "Requesting location permission...";

    navigator.geolocation.getCurrentPosition(

        position => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            $("locationStatus").textContent =
                `Location detected: ${lat.toFixed(4)}, ` +
                `${lon.toFixed(4)}. Select your boarding stop.`;
        },

        error => {
            $("locationStatus").textContent =
                "Location unavailable. Select your stop manually.";
        },

        {
            enableHighAccuracy: true,
            timeout: 10000
        }

    );
});


// =====================================
// 5. FARE CALCULATION
// =====================================

function calculateFare(from, to) {
    const fromIndex = stops.indexOf(from);
    const toIndex = stops.indexOf(to);

    return Math.abs(
        farePosition[toIndex] - farePosition[fromIndex]
    );
}


// =====================================
// 6. SEAT AVAILABILITY
// =====================================

function getBookedSeats() {

    if (!currentJourney) return [];

    return bookings
        .filter(b =>
            b.date === currentJourney.date &&
            b.direction === currentJourney.direction
        )
        .flatMap(b => b.seats);
}

function updateAvailability() {
    const booked = new Set(getBookedSeats());

    const available = TOTAL_SEATS - booked.size;

    $("available").textContent =
        `${available} seats available`;
}


// =====================================
// 7. SEARCH BUS
// =====================================

$("searchBtn").addEventListener("click", () => {

    resetJourney();

    const from = $("from").value;
    const to = $("to").value;
    const date = $("date").value;
    const passengers = Number($("passengers").value);

    if (from === to) {
        $("searchError").textContent =
            "From and To cannot be the same.";
        return;
    }

    if (!date || date < localDate()) {
        $("searchError").textContent =
            "Please select a valid journey date.";
        return;
    }

    const direction =
        stops.indexOf(from) < stops.indexOf(to)
        ? "JAIPUR"
        : "DHOLPUR";

    currentJourney = {
        from,
        to,
        date,
        passengers,
        direction,
        fare: calculateFare(from, to)
    };

    $("routeText").textContent =
        `${from} → ${to} | ${date}`;

    $("fare").textContent =
        `₹${currentJourney.fare}`;

    updateAvailability();

    $("results").classList.remove("hidden");

    $("results").scrollIntoView({
        behavior: "smooth"
    });
});


// =====================================
// 8. GENERATE SEAT LAYOUT
// =====================================

function renderSeats() {

    const grid = $("seatGrid");
    grid.innerHTML = "";

    const booked = new Set(getBookedSeats());

    for (let i = 1; i <= TOTAL_SEATS; i++) {

        if ((i - 1) % 4 === 2) {
            const aisle = document.createElement("div");
            aisle.className = "aisle";
            grid.appendChild(aisle);
        }

        const seat = document.createElement("button");

        seat.type = "button";
        seat.className = "seat";
        seat.textContent = String(i).padStart(2, "0");

        seat.disabled = booked.has(i);

        if (selectedSeats.includes(i)) {
            seat.classList.add("selected");
        }

        seat.addEventListener("click", () => {
            selectSeat(i);
        });

        grid.appendChild(seat);
    }

    updateSeatSummary();
}

function selectSeat(number) {

    if (selectedSeats.includes(number)) {

        selectedSeats = selectedSeats.filter(
            seat => seat !== number
        );

    } else {

        if (selectedSeats.length >= currentJourney.passengers) {
            $("seatError").textContent =
                "Deselect a seat before choosing another.";
            return;
        }

        selectedSeats.push(number);
    }

    $("seatError").textContent = "";

    $("details").classList.add("hidden");

    renderSeats();
}

function updateSeatSummary() {

    const seatNames = selectedSeats.map(
        n => String(n).padStart(2, "0")
    );

    $("selectedSeats").textContent =
        seatNames.join(", ") || "None";

    const total = selectedSeats.length * currentJourney.fare;

    $("total").textContent = `₹${total}`;
}

$("showSeats").addEventListener("click", () => {

    if (!currentJourney) return;

    $("seats").classList.remove("hidden");

    renderSeats();

    $("seats").scrollIntoView({
        behavior: "smooth"
    });
});


// =====================================
// 9. PASSENGER DETAILS
// =====================================

$("continueBtn").addEventListener("click", () => {

    if (!currentJourney) return;

    if (selectedSeats.length !== currentJourney.passengers) {

        $("seatError").textContent =
            `Please select ${currentJourney.passengers} seats.`;

        return;
    }

    $("seatError").textContent = "";

    $("finalRoute").textContent =
        `${currentJourney.from} → ${currentJourney.to}`;

    $("finalSeats").textContent =
        selectedSeats.join(", ");

    $("finalTotal").textContent =
        `₹${selectedSeats.length * currentJourney.fare}`;

    $("details").classList.remove("hidden");

    $("details").scrollIntoView({
        behavior: "smooth"
    });
});


// =====================================
// 10. PAYMENT METHOD
// =====================================

function updatePaymentInfo() {

    if ($("payment").value === "Cash") {

        $("paymentInfo").textContent =
            "Pay the ticket amount during your journey.";

    } else {

        $("paymentInfo").textContent =
            "UPI demo only. No real payment is collected.";
    }
}

$("payment").addEventListener("change", updatePaymentInfo);
updatePaymentInfo();


// =====================================
// 11. DEMO OTP
// =====================================

$("sendOtp").addEventListener("click", () => {

    const mobile = $("mobile").value.trim();

    if (!/^[0-9]{10}$/.test(mobile)) {

        $("otpStatus").textContent =
            "Enter a valid 10-digit mobile number.";

        return;
    }

    demoOtp = String(
        Math.floor(100000 + Math.random() * 900000)
    );

    otpMobile = mobile;
    otpExpiry = Date.now() + 120000;

    $("otpStatus").textContent =
        `Demo OTP: ${demoOtp} (valid for 2 minutes)`;

});

$("mobile").addEventListener("input", () => {
    demoOtp = "";
    otpMobile = "";
    $("otpStatus").textContent = "";
});


// =====================================
// 12. CONFIRM BOOKING
// =====================================

$("bookingForm").addEventListener("submit", event => {

    event.preventDefault();

    $("bookingError").textContent = "";

    if (!currentJourney) return;

    const name = $("name").value.trim();
    const mobile = $("mobile").value.trim();

    if (!name) {
        $("bookingError").textContent = "Enter passenger name.";
        return;
    }

    if (
        !demoOtp ||
        $("otp").value !== demoOtp ||
        mobile !== otpMobile ||
        Date.now() > otpExpiry
    ) {

        $("bookingError").textContent =
            "Invalid or expired demo OTP.";

        return;
    }

    if (selectedSeats.length !== currentJourney.passengers) {

        $("bookingError").textContent =
            "Please select the required seats.";

        return;
    }

    const booked = new Set(getBookedSeats());

    if (selectedSeats.some(seat => booked.has(seat))) {

        $("bookingError").textContent =
            "A selected seat is already booked.";

        selectedSeats = [];
        renderSeats();
        $("details").classList.add("hidden");
        return;
    }

    const booking = {

        id: "ST-" + Date.now(),

        name: name,

        mobile: mobile,

        from: currentJourney.from,

        to: currentJourney.to,

        date: currentJourney.date,

        direction: currentJourney.direction,

        seats: [...selectedSeats],

        fare: currentJourney.fare,

        total: selectedSeats.length * currentJourney.fare,

        payment: $("payment").value,

        paymentStatus:
            $("payment").value === "Cash"
            ? "Cash Due"
            : "UPI Pending"

    };

    bookings.push(booking);

    localStorage.setItem(
        "saiBookings",
        JSON.stringify(bookings)
    );

    demoOtp = "";

    showTicket(booking);

    renderDashboard();

    updateAvailability();

    $("details").classList.add("hidden");
    $("seats").classList.add("hidden");
    $("results").classList.add("hidden");

});


// =====================================
// 13. TICKET GENERATION
// =====================================

function addText(parent, text, tag = "p") {

    const element = document.createElement(tag);

    element.textContent = text;

    parent.appendChild(element);
}

function showTicket(b) {

    const ticket = $("ticketDetails");
    ticket.innerHTML = "";

    addText(ticket, `Booking ID: ${b.id}`);
    addText(ticket, `Passenger: ${b.name}`);
    addText(ticket, `Mobile: ${b.mobile}`);
    addText(ticket, `Route: ${b.from} → ${b.to}`);
    addText(ticket, `Date: ${b.date}`);
    addText(ticket, `Seats: ${b.seats.join(", ")}`);
    addText(ticket, `Total: ₹${b.total}`);
    addText(ticket, `Payment: ${b.paymentStatus}`);

    const message =
`Sai Travells - Booking Details

Booking ID: ${b.id}
Passenger: ${b.name}
Mobile: ${b.mobile}
From: ${b.from}
To: ${b.to}
Date: ${b.date}
Seats: ${b.seats.join(", ")}
Total: ₹${b.total}
Payment: ${b.paymentStatus}`;

    const whatsappURL =
        `https://wa.me/${OWNER_WHATSAPP}?text=` +
        encodeURIComponent(message);

    $("whatsappBtn").href = whatsappURL;

    $("ticket").classList.remove("hidden");

    $("ticket").scrollIntoView({
        behavior: "smooth"
    });
}

$("newBooking").addEventListener("click", () => {

    resetJourney();

    $("bookingForm").reset();
    $("otpStatus").textContent = "";
    $("bookingError").textContent = "";

    updatePaymentInfo();

    $("booking").scrollIntoView({
        behavior: "smooth"
    });
});


// =====================================
// 14. OWNER DASHBOARD
// =====================================

function renderDashboard() {

    $("bookingCount").textContent = bookings.length;

    const totalSeats = bookings.reduce(
        (sum, b) => sum + b.seats.length, 0
    );

    const totalValue = bookings.reduce(
        (sum, b) => sum + b.total, 0
    );

    $("bookedCount").textContent = totalSeats;

    $("bookingValue").textContent = `₹${totalValue}`;

    const list = $("bookingList");

    list.innerHTML = "";

    if (bookings.length === 0) {

        addText(list, "No bookings yet.");
        return;
    }

    [...bookings].reverse().forEach(b => {

        const item = document.createElement("div");

        item.className = "booking-item";

        addText(item, b.name, "h3");
        addText(item, `Booking ID: ${b.id}`);
        addText(item, `Mobile: ${b.mobile}`);
        addText(item, `${b.from} → ${b.to}`);
        addText(item, `Date: ${b.date}`);
        addText(item, `Seats: ${b.seats.join(", ")}`);
        addText(item, `Amount: ₹${b.total}`);
        addText(item, `Payment: ${b.paymentStatus}`);

        list.appendChild(item);
    });
}

renderDashboard();