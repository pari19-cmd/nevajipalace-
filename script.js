(() => {
  "use strict";

  const WHATSAPP_NUMBER = "918000366138";
  const WHATSAPP_BASE = `https://wa.me/${WHATSAPP_NUMBER}`;

  // Helper: format Date to YYYY-MM-DD in local time
  const toISODate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Helper: format YYYY-MM-DD to readable date (e.g., 14 Jan 2027)
  const formatDisplayDate = (isoString) => {
    if (!isoString) return "";
    const [y, m, d] = isoString.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Helper: build WhatsApp deep link
  const buildWhatsAppUrl = (message) =>
    `${WHATSAPP_BASE}?text=${encodeURIComponent(message)}`;

  // Helper: safely open WhatsApp in new tab
  const openWhatsApp = (url) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // Dynamic footer year
  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // ------------------------------------------------------------------------
  // 1. Sticky header scroll state + Mobile menu toggle
  // ------------------------------------------------------------------------
  const header = document.getElementById("siteHeader");
  const menuToggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");

  const updateHeaderState = () => {
    if (!header) return;
    if (window.scrollY > 40) {
      header.classList.add("scrolled");
    } else {
      header.classList.remove("scrolled");
    }
  };

  updateHeaderState();
  window.addEventListener("scroll", updateHeaderState, { passive: true });

  const setMobileMenuOpen = (isOpen) => {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation menu" : "Open navigation menu"
    );
    mobileNav.setAttribute("aria-hidden", String(!isOpen));
    mobileNav.classList.toggle("open", isOpen);
  };

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", () => {
      const currentlyOpen = menuToggle.getAttribute("aria-expanded") === "true";
      setMobileMenuOpen(!currentlyOpen);
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMobileMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    });
  }

  // Active nav highlighting on scroll
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".nav-desktop .nav-link");

  if ("IntersectionObserver" in window && sections.length && navLinks.length) {
    const activeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          navLinks.forEach((link) => {
            link.classList.toggle(
              "active",
              link.getAttribute("href") === `#${id}`
            );
          });
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
    );
    sections.forEach((sec) => activeObserver.observe(sec));
  }

  // ------------------------------------------------------------------------
  // 2. Subtle Scroll-Reveal Animations
  // ------------------------------------------------------------------------
  const revealItems = document.querySelectorAll(".reveal");

  if (
    "IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealItems.forEach((el, idx) => {
      if (el.closest(".stats-strip-wrap")) {
        el.style.transitionDelay = "0.08s";
      } else {
        el.style.transitionDelay = `${(idx % 3) * 0.06}s`;
      }
      revealObserver.observe(el);
    });
  } else {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  }

  // ------------------------------------------------------------------------
  // 3. Venue Quick-Select -> Pre-fills Event Inquiry Form
  // ------------------------------------------------------------------------
  const eventTypeSelect = document.getElementById("eventType");
  const selectedVenueNote = document.getElementById("selectedVenueNote");
  const eventInquirySection = document.getElementById("event-inquiry");
  let chosenVenueName = "";

  document.querySelectorAll(".venue-select-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const preferredType = button.getAttribute("data-event-type") || "Wedding";
      chosenVenueName = button.getAttribute("data-venue-name") || "";

      if (eventTypeSelect) {
        eventTypeSelect.value = preferredType;
      }

      if (selectedVenueNote && chosenVenueName) {
        selectedVenueNote.textContent = `Selected venue preference: ${chosenVenueName}`;
        selectedVenueNote.hidden = false;
      }

      if (eventInquirySection) {
        eventInquirySection.scrollIntoView({ behavior: "smooth", block: "center" });
      }

      const nameInput = document.getElementById("eventName");
      if (nameInput) {
        setTimeout(() => nameInput.focus({ preventScroll: true }), 450);
      }
    });
  });

  // ------------------------------------------------------------------------
  // 4. Interactive "Plan Your Event" Form -> WhatsApp
  // ------------------------------------------------------------------------
  const eventForm = document.getElementById("eventInquiryForm");
  const eventDateInput = document.getElementById("eventDate");
  const eventFeedback = document.getElementById("eventFormFeedback");

  const today = new Date();
  const todayISO = toISODate(today);

  if (eventDateInput) {
    eventDateInput.min = todayISO;
  }

  if (eventForm) {
    eventForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = document.getElementById("eventName").value.trim();
      const phone = document.getElementById("eventPhone").value.trim();
      const eventType = document.getElementById("eventType").value;
      const dateRaw = document.getElementById("eventDate").value;
      const guests = document.getElementById("eventGuests").value.trim();

      if (!name || !phone || !eventType || !dateRaw || !guests) {
        if (eventFeedback) {
          eventFeedback.classList.add("is-error");
          eventFeedback.textContent =
            "Please complete your name, phone number, event type, preferred date, and estimated guests.";
        }
        return;
      }

      const formattedDate = formatDisplayDate(dateRaw);
      const venueLine = chosenVenueName
        ? `\nPreferred Venue: ${chosenVenueName}`
        : "";

      const message =
        `Hi Nevaji Palace, I'd like to plan an event and request availability & packages.\n` +
        `Name: ${name}\n` +
        `Phone: ${phone}\n` +
        `Event Type: ${eventType}\n` +
        `Preferred Date: ${formattedDate}\n` +
        `Estimated Guests: ${guests}${venueLine}`;

      const url = buildWhatsAppUrl(message);
      openWhatsApp(url);

      if (eventFeedback) {
        eventFeedback.classList.remove("is-error");
        eventFeedback.textContent = "";
        const prefix = document.createTextNode("WhatsApp inquiry prepared for ");
        const strong = document.createElement("strong");
        strong.textContent = eventType;
        const mid = document.createTextNode(
          ` (${guests} guests on ${formattedDate}). `
        );
        const link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Click here if WhatsApp did not open automatically.";
        eventFeedback.append(prefix, strong, mid, link);
      }
    });
  }

  // ------------------------------------------------------------------------
  // 5. Interactive Direct Room Booking Bar -> WhatsApp
  // ------------------------------------------------------------------------
  const bookingForm = document.getElementById("directBookingForm");
  const checkInInput = document.getElementById("checkInDate");
  const checkOutInput = document.getElementById("checkOutDate");
  const bookingFeedback = document.getElementById("bookingFormFeedback");

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfter = new Date(today);
  dayAfter.setDate(dayAfter.getDate() + 2);

  if (checkInInput && checkOutInput) {
    checkInInput.min = todayISO;
    checkInInput.value = toISODate(tomorrow);
    checkOutInput.min = toISODate(tomorrow);
    checkOutInput.value = toISODate(dayAfter);

    checkInInput.addEventListener("change", () => {
      if (!checkInInput.value) return;
      const [y, m, d] = checkInInput.value.split("-").map(Number);
      const nextDay = new Date(y, m - 1, d + 1);
      const minCheckout = toISODate(nextDay);
      checkOutInput.min = minCheckout;
      if (!checkOutInput.value || checkOutInput.value <= checkInInput.value) {
        checkOutInput.value = minCheckout;
      }
    });
  }

  if (bookingForm) {
    bookingForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const checkInRaw = checkInInput ? checkInInput.value : "";
      const checkOutRaw = checkOutInput ? checkOutInput.value : "";
      const guests = document.getElementById("guestCount").value;
      const roomType = document.getElementById("roomType").value;
      const guestName = document.getElementById("guestName").value.trim();

      if (!checkInRaw || !checkOutRaw || !guestName) {
        if (bookingFeedback) {
          bookingFeedback.classList.add("is-error");
          bookingFeedback.textContent =
            "Please select check-in & check-out dates and enter your name to check availability.";
        }
        return;
      }

      if (checkOutRaw <= checkInRaw) {
        if (bookingFeedback) {
          bookingFeedback.classList.add("is-error");
          bookingFeedback.textContent =
            "Check-out date must be after the check-in date.";
        }
        return;
      }

      const checkInLabel = formatDisplayDate(checkInRaw);
      const checkOutLabel = formatDisplayDate(checkOutRaw);

      // Exact message format requested in specification
      const message = `Hi Nevaji Palace, I'd like to check availability for a ${roomType} from ${checkInLabel} to ${checkOutLabel} for ${guests} guests. Name: ${guestName}`;
      const url = buildWhatsAppUrl(message);

      openWhatsApp(url);

      if (bookingFeedback) {
        bookingFeedback.classList.remove("is-error");
        bookingFeedback.textContent = "";
        const prefix = document.createTextNode("Direct availability request ready for ");
        const strong = document.createElement("strong");
        strong.textContent = roomType;
        const mid = document.createTextNode(
          ` (${checkInLabel} – ${checkOutLabel}, ${guests} guests). `
        );
        const link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Open WhatsApp chat manually.";
        bookingFeedback.append(prefix, strong, mid, link);
      }
    });
  }
})();
