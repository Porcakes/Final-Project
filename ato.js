"use strict";

const STORAGE_KEY = "carepoint_appointments_v1";

const CLINIC_TIMES = [
    "09:00", "10:00", "11:00",
    "13:00", "14:00", "15:00"
];

let appointments = [];

// INITIALIZE
document.addEventListener("DOMContentLoaded", function () {
    loadAppointments();

    document
        .getElementById("appointmentForm")
        .addEventListener("submit", handleAppointmentSubmit);

    // Set minimum appointment date to today
    document.getElementById("appointmentDate").min =
        getLocalDateString();

    displayAppointments();
    updateStats();

    console.log("CarePoint system loaded successfully.");
});

// LOCAL DATE
function getLocalDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// LOAD DATA
function loadAppointments() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        appointments = saved ? JSON.parse(saved) : [];

        if (!Array.isArray(appointments)) {
            appointments = [];
        }

    } catch (error) {
        console.error("Loading error:", error);
        appointments = [];
    }
}

// SAVE DATA
function saveAppointments() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(appointments)
        );

        const check = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        if (!Array.isArray(check)) {
            throw new Error("Save verification failed.");
        }

        console.log("Saved successfully:", check);
        return true;

    } catch (error) {
        console.error("Saving error:", error);
        alert("Unable to save. Please check browser storage.");
        return false;
    }
}

// REFERENCE NUMBER
function makeReference() {
    return "CP-" + Date.now() + "-" +
        Math.random().toString(36).substring(2, 7).toUpperCase();
}

// SUBMIT APPOINTMENT
function handleAppointmentSubmit(event) {
    event.preventDefault();

    const getValue = id =>
        document.getElementById(id).value.trim();

    const name = getValue("patientName");
    const email = getValue("patientEmail");
    const phone = getValue("patientPhone");
    const doctor = getValue("doctor");
    const date = getValue("appointmentDate");
    const time = getValue("appointmentTime");
    const reason = getValue("reason");

    if (!name || !email || !phone || !doctor || !date || !time) {
        alert("Please complete all required fields.");
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert("Please enter a valid email address.");
        return;
    }

    if (date < getLocalDateString()) {
        alert("Please select today or a future date.");
        return;
    }

    if (!CLINIC_TIMES.includes(time)) {
        alert("Invalid appointment time.");
        return;
    }

    const alreadyBooked = appointments.some(a =>
        a.doctor === doctor &&
        a.date === date &&
        a.time === time &&
        a.status !== "Cancelled"
    );

    if (alreadyBooked) {
        alert("This doctor is already booked at this time.");
        return;
    }

    const newAppointment = {
        reference: makeReference(),
        name,
        email,
        phone,
        doctor,
        date,
        time,
        reason,
        status: "Pending",
        createdAt: new Date().toISOString()
    };

    appointments.push(newAppointment);

    if (!saveAppointments()) {
        appointments.pop();
        return;
    }

    document.getElementById("appointmentForm").reset();

    displayAppointments();
    updateStats();

    alert("Appointment successfully saved!");
}

// DISPLAY
function displayAppointments() {
    const container = document.getElementById("appointmentList");

    if (appointments.length === 0) {
        container.innerHTML =
            '<p class="empty-message">No appointments available.</p>';
        return;
    }

    container.innerHTML = appointments.map(a => `
        <div class="appointment-card">

            <h3>${escapeHTML(a.name)}</h3>

            <p><strong>Reference:</strong> ${escapeHTML(a.reference)}</p>
            <p><strong>Email:</strong> ${escapeHTML(a.email)}</p>
            <p><strong>Phone:</strong> ${escapeHTML(a.phone)}</p>
            <p><strong>Doctor:</strong> ${escapeHTML(a.doctor)}</p>
            <p><strong>Date:</strong> ${escapeHTML(a.date)}</p>
            <p><strong>Time:</strong> ${escapeHTML(a.time)}</p>
            <p><strong>Reason:</strong> ${escapeHTML(a.reason || "N/A")}</p>

            <p>
                <strong>Status:</strong>
                <span class="status-${String(a.status).toLowerCase()}">
                    ${escapeHTML(a.status)}
                </span>
            </p>

            ${
                a.status === "Pending"
                ? `<button class="confirm-btn" type="button"
                    onclick="confirmAppointment('${a.reference}')">
                    Confirm
                   </button>`
                : ""
            }

            ${
                a.status !== "Cancelled"
                ? `<button class="cancel-btn" type="button"
                    onclick="cancelAppointment('${a.reference}')">
                    Cancel
                   </button>`
                : ""
            }

            <button class="delete-btn" type="button"
                onclick="deleteAppointment('${a.reference}')">
                Delete
            </button>

        </div>
    `).join("");
}

// CONFIRM
function confirmAppointment(reference) {
    const appointment = appointments.find(a => a.reference === reference);

    if (!appointment || appointment.status !== "Pending") return;

    appointment.status = "Confirmed";

    if (saveAppointments()) {
        displayAppointments();
        updateStats();
        alert("Appointment confirmed!");
    }
}

// CANCEL
function cancelAppointment(reference) {
    const appointment = appointments.find(a => a.reference === reference);

    if (!appointment || appointment.status === "Cancelled") return;

    appointment.status = "Cancelled";

    if (saveAppointments()) {
        displayAppointments();
        updateStats();
        alert("Appointment cancelled.");
    }
}

// DELETE
function deleteAppointment(reference) {
    const previousAppointments = [...appointments];

    appointments = appointments.filter(a => a.reference !== reference);

    if (saveAppointments()) {
        displayAppointments();
        updateStats();
        alert("Appointment deleted.");
    } else {
        appointments = previousAppointments;
    }
}

// DASHBOARD
function updateStats() {
    document.getElementById("totalAppointments").textContent =
        appointments.length;

    document.getElementById("pendingAppointments").textContent =
        appointments.filter(a => a.status === "Pending").length;

    document.getElementById("confirmedAppointments").textContent =
        appointments.filter(a => a.status === "Confirmed").length;

    document.getElementById("cancelledAppointments").textContent =
        appointments.filter(a => a.status === "Cancelled").length;
}

// ESCAPE HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}
