/* ==================================================
   SECOND LIFE ASSOCIATION
   FORMS → EMAILJS

   Every form on the site sends through EmailJS's
   REST API with a plain fetch. No EmailJS script,
   cookie or tracker is loaded: the only request
   happens when someone presses Send.

   SET-UP (once, in your EmailJS dashboard):
   1. Email Services → connect the Gmail account
      that should receive the messages → copy its
      Service ID.
   2. Email Templates → create ONE template, e.g.
        Subject:  {{subject}}
        Reply-To: {{reply_to}}
        Body:     {{details}}
      → copy its Template ID.
   3. Account → General → copy the Public Key.
   4. Paste the three values below.
   5. Account → Security → add your website's
      domain to the allowed origins.
================================================== */

window.SLA_EMAILJS = {
    publicKey: "YOUR_PUBLIC_KEY",
    serviceId: "YOUR_SERVICE_ID",
    templateId: "YOUR_TEMPLATE_ID"
};


(function () {

    "use strict";

    const ENDPOINT = "https://api.emailjs.com/api/v1.0/email/send";

    const FORM_NAMES = {
        contact: "Mesaj de contact",
        foster: "Cerere de foster",
        volunteer: "Cerere de voluntariat",
        review: "Recenzie nouă"
    };

    // Readable labels for the email body
    const LABELS = {
        name: "Nume",
        firstName: "Prenume",
        lastName: "Nume",
        email: "E-mail",
        phone: "Telefon",
        subject: "Subiect",
        message: "Mesaj",
        homeType: "Tip locuință",
        experience: "Experiență",
        availability: "Disponibilitate",
        preferredDogType: "Tip de câine preferat",
        preferredDogSize: "Mărime preferată",
        preferredDuration: "Durată",
        rating: "Notă (1–5)",
        consent: "Acord publicare"
    };

    function isConfigured() {
        const c = window.SLA_EMAILJS || {};
        return [c.publicKey, c.serviceId, c.templateId].every(function (v) {
            return v && v.indexOf("YOUR_") !== 0;
        });
    }

    /**
     * Send one form through EmailJS.
     * Resolves to an object with `ok` (like fetch), so
     * the pages can keep their own success / error code.
     */
    function send(formKey, data) {

        if (!isConfigured()) {
            console.warn("Second Life: EmailJS is not set up yet (js/emailjs.js).");
            return Promise.resolve({ ok: false, status: 0, notConfigured: true });
        }

        const fields = Object.assign({}, data);
        delete fields._subject;

        const details = Object.keys(fields)
            .filter(function (key) {
                return fields[key] !== "" && fields[key] !== null && fields[key] !== undefined;
            })
            .map(function (key) {
                return (LABELS[key] || key) + ": " + fields[key];
            })
            .join("\n");

        const fullName =
            data.name ||
            [data.firstName, data.lastName].filter(Boolean).join(" ");

        const params = Object.assign({}, fields, {
            form_name: FORM_NAMES[formKey] || formKey,
            subject: data._subject || ((FORM_NAMES[formKey] || "Mesaj nou") + " – " + fullName),
            from_name: fullName,
            reply_to: data.email || "",
            details: details,
            page: location.pathname.split("/").pop() || "index.html"
        });

        return fetch(ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                service_id: window.SLA_EMAILJS.serviceId,
                template_id: window.SLA_EMAILJS.templateId,
                user_id: window.SLA_EMAILJS.publicKey,
                template_params: params
            })
        }).catch(function (error) {
            console.error("Second Life: EmailJS request failed.", error);
            return { ok: false, status: 0 };
        });
    }

    window.SLA_EMAIL = {
        send: send,
        isConfigured: isConfigured
    };

})();
