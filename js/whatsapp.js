/* ==================================================
   SECOND LIFE ASSOCIATION – FORMS → WHATSAPP

   Every form (Contact, Foster, Volunteer, Reviews)
   opens a WhatsApp chat with the association, with the
   message already written from the fields the visitor
   filled in, in the language they selected.

   WhatsApp does not let a website send a message on
   someone's behalf: the visitor presses Send in
   WhatsApp to finish. Nothing is sent anywhere until
   then, and no WhatsApp code is loaded on the site.

   To change the number, edit NUMBER below
   (country code + number, digits only).
================================================== */

(function () {

    const NUMBER = "40757325133";

    const TEXT = {
        ro: {
            contact: "Mesaj nou de pe site – Second Life Association",
            foster: "Cerere de foster – Second Life Association",
            volunteer: "Cerere de voluntariat – Second Life Association",
            review: "Recenzie nouă – Second Life Association",
            yes: "Da",
            consent: "Acord pentru publicare",
            opened: "S-a deschis WhatsApp. Apasă Trimite acolo ca mesajul să ajungă la noi.",
            blocked: "Nu am putut deschide WhatsApp. Încearcă din nou."
        },
        en: {
            contact: "New message from the website – Second Life Association",
            foster: "Foster application – Second Life Association",
            volunteer: "Volunteer application – Second Life Association",
            review: "New review – Second Life Association",
            yes: "Yes",
            consent: "Consent to publish",
            opened: "WhatsApp is open. Press Send there so your message reaches us.",
            blocked: "WhatsApp could not be opened. Please try again."
        },
        de: {
            contact: "Neue Nachricht von der Website – Second Life Association",
            foster: "Pflegestellen-Anfrage – Second Life Association",
            volunteer: "Ehrenamt-Bewerbung – Second Life Association",
            review: "Neue Bewertung – Second Life Association",
            yes: "Ja",
            consent: "Einwilligung zur Veröffentlichung",
            opened: "WhatsApp ist geöffnet. Tippe dort auf Senden, damit uns deine Nachricht erreicht.",
            blocked: "WhatsApp konnte nicht geöffnet werden. Bitte versuche es erneut."
        }
    };

    function lang() {
        try {
            const saved = sessionStorage.getItem("userLanguage") || "ro";
            return TEXT[saved] ? saved : "ro";
        } catch (error) {
            return "ro";
        }
    }

    function t(key) {
        return TEXT[lang()][key] || TEXT.ro[key] || "";
    }

    /* The visible label of a field, in the language on screen */
    function labelFor(el) {
        let label = el.id ? document.querySelector(`label[for="${el.id}"]`) : null;

        if (!label) {
            label = el.closest("label");
        }

        const text = label
            ? label.textContent
            : (el.getAttribute("aria-label") || el.name || el.id || "");

        // Drop a trailing "(optional)" style hint and trailing colons
        return text
            .replace(/\s+/g, " ")
            .replace(/\s*\([^)]*\)\s*$/, "")
            .replace(/[:*]\s*$/, "")
            .replace(/\s+/g, " ")
            .trim();
    }

    /* The value as the visitor sees it (option text, not option code) */
    function valueOf(el) {
        if (el.tagName === "SELECT") {
            const option = el.options[el.selectedIndex];
            return option && option.value !== "" ? option.textContent.trim() : "";
        }

        return (el.value || "").trim();
    }

    /* Build [label, value, multiline] rows from field ids, skipping empty ones */
    function fields(ids) {
        return ids
            .map(function (id) {
                const el = document.getElementById(id);
                if (!el) return null;

                const value = valueOf(el);
                if (!value) return null;

                return [labelFor(el), value, el.tagName === "TEXTAREA"];
            })
            .filter(Boolean);
    }

    function compose(formKey, rows) {
        const lines = ["*" + t(formKey) + "*", ""];

        let afterBlock = false;

        rows.forEach(function (row) {
            const value = row[1];
            const multiline = row[2];
            // No colon after a label that already ends in ? or !
            const label = /[?!:]$/.test(row[0]) ? row[0] : row[0] + ":";

            if (multiline) {
                lines.push("", "*" + label + "*", value);
                afterBlock = true;
            } else {
                if (afterBlock) lines.push("");
                lines.push("*" + label + "* " + value);
                afterBlock = false;
            }
        });

        return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    }

    function link(message) {
        return "https://wa.me/" + NUMBER + "?text=" + encodeURIComponent(message);
    }

    /* Open WhatsApp. Must be called straight from the submit
       event (before any await), or browsers block the new tab. */
    function open(formKey, rows) {
        const url = link(compose(formKey, rows));
        const win = window.open(url, "_blank");

        if (win) {
            try { win.opener = null; } catch (error) {}
        } else {
            // Pop-up blocked (some in-app browsers): open in this tab
            window.location.href = url;
        }

        return true;
    }

    window.SLA_WA = {
        number: NUMBER,
        fields: fields,
        compose: compose,
        link: link,
        open: open,
        text: t
    };

})();
