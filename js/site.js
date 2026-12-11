/* ==================================================
   SECOND LIFE ASSOCIATION
   SHARED PAGE SCRIPT

   1. Rounded dropdowns
      Every <select> gets a custom menu with the same
      rounded shape as the fields. The real <select>
      stays in the form, so validation, form data and
      the translation scripts keep working.

   2. Page transitions
      A calm fade between pages (inner pages only).
================================================== */

(function () {

    "use strict";

    const reducedMotion =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;


    /* ==================================================
       1. ROUNDED DROPDOWNS
    ================================================== */

    const CHEVRON =
        '<svg class="select-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

    const CHECK =
        '<svg class="select-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

    const nativeValue =
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");

    const nativeIndex =
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex");

    let openSelect = null;
    let uid = 0;


    /* An open menu must sit above everything that follows it
       (other cards, the next form, the footer). Each section
       and card on its way up is raised while the menu is open. */
    function liftAncestors(el, on) {
        for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
            node.classList.toggle("has-open-select", on);
            if (on && getComputedStyle(node).position === "static") {
                node.style.position = "relative";
                node.dataset.slaLifted = "1";
            } else if (!on && node.dataset.slaLifted) {
                node.style.position = "";
                delete node.dataset.slaLifted;
            }
        }
    }


    function enhance(select) {

        if (select.dataset.enhanced || select.multiple) {
            return;
        }

        select.dataset.enhanced = "true";
        uid += 1;

        const wrap = document.createElement("div");
        wrap.className = "select";

        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "select-trigger";
        trigger.setAttribute("aria-haspopup", "listbox");
        trigger.setAttribute("aria-expanded", "false");

        const valueEl = document.createElement("span");
        valueEl.className = "select-value";

        trigger.appendChild(valueEl);
        trigger.insertAdjacentHTML("beforeend", CHEVRON);

        const menu = document.createElement("ul");
        menu.className = "select-menu";
        menu.id = "select-menu-" + uid;
        menu.setAttribute("role", "listbox");
        menu.tabIndex = -1;

        trigger.setAttribute("aria-controls", menu.id);

        // Keep the field's label pointing at something clickable
        if (select.id) {
            const label = document.querySelector('label[for="' + select.id + '"]');
            if (label) {
                label.addEventListener("click", function (event) {
                    event.preventDefault();
                    trigger.focus();
                });
                trigger.setAttribute("aria-label", label.textContent.trim());
            }
        }

        select.parentNode.insertBefore(wrap, select);
        wrap.appendChild(select);
        wrap.appendChild(trigger);
        wrap.appendChild(menu);

        select.classList.add("select-native");
        select.tabIndex = -1;
        select.setAttribute("aria-hidden", "true");

        let activeIndex = -1;


        function options() {
            return Array.from(select.options);
        }


        function syncLabel() {

            const option = select.options[nativeIndex.get.call(select)];
            const placeholder = !option || option.value === "";

            valueEl.textContent = option ? option.textContent.trim() : "";
            trigger.classList.toggle("is-placeholder", placeholder);

            Array.from(menu.children).forEach(function (item, i) {
                item.setAttribute(
                    "aria-selected",
                    i === nativeIndex.get.call(select) ? "true" : "false"
                );
            });
        }


        function build() {

            menu.innerHTML = "";

            options().forEach(function (option, i) {

                const item = document.createElement("li");
                item.className = "select-option";
                item.id = menu.id + "-" + i;
                item.setAttribute("role", "option");
                item.dataset.index = String(i);

                if (option.disabled) {
                    item.setAttribute("aria-disabled", "true");
                }

                if (option.value === "") {
                    item.classList.add("is-placeholder");
                }

                const text = document.createElement("span");
                text.textContent = option.textContent.trim();

                item.appendChild(text);
                item.insertAdjacentHTML("beforeend", CHECK);
                menu.appendChild(item);
            });

            syncLabel();
        }


        function setActive(i) {

            const items = Array.from(menu.children);

            items.forEach(function (item) {
                item.classList.remove("is-active");
            });

            if (i < 0 || i >= items.length) {
                activeIndex = -1;
                menu.removeAttribute("aria-activedescendant");
                return;
            }

            activeIndex = i;
            items[i].classList.add("is-active");
            menu.setAttribute("aria-activedescendant", items[i].id);

            const top = items[i].offsetTop;
            const bottom = top + items[i].offsetHeight;

            if (top < menu.scrollTop) {
                menu.scrollTop = top - 6;
            } else if (bottom > menu.scrollTop + menu.clientHeight) {
                menu.scrollTop = bottom - menu.clientHeight + 6;
            }
        }


        function open() {

            if (openSelect && openSelect !== api) {
                openSelect.close(false);
            }

            build();

            // Open upwards when there is no room below
            const rect = trigger.getBoundingClientRect();
            const room = window.innerHeight - rect.bottom;
            wrap.classList.toggle("opens-up", room < 260 && rect.top > room);

            wrap.classList.add("is-open");
            trigger.setAttribute("aria-expanded", "true");
            liftAncestors(wrap, true);
            openSelect = api;

            setActive(Math.max(0, nativeIndex.get.call(select)));
            menu.focus({ preventScroll: true });
        }


        function close(returnFocus) {

            wrap.classList.remove("is-open");
            trigger.setAttribute("aria-expanded", "false");
            liftAncestors(wrap, false);

            if (openSelect === api) {
                openSelect = null;
            }

            if (returnFocus !== false) {
                trigger.focus({ preventScroll: true });
            }
        }


        function choose(i) {

            const option = select.options[i];

            if (!option || option.disabled) {
                return;
            }

            const changed = nativeIndex.get.call(select) !== i;

            nativeIndex.set.call(select, i);
            syncLabel();
            close();

            if (changed) {
                select.dispatchEvent(new Event("input", { bubbles: true }));
                select.dispatchEvent(new Event("change", { bubbles: true }));
            }
        }


        function step(from, dir) {

            const list = options();
            let i = from;

            do {
                i += dir;
            } while (i >= 0 && i < list.length && list[i].disabled);

            return i >= 0 && i < list.length ? i : from;
        }


        trigger.addEventListener("click", function () {
            if (wrap.classList.contains("is-open")) {
                close();
            } else {
                open();
            }
        });

        trigger.addEventListener("keydown", function (event) {
            if (["ArrowDown", "ArrowUp", "Enter", " "].indexOf(event.key) !== -1) {
                event.preventDefault();
                open();
            }
        });

        menu.addEventListener("keydown", function (event) {

            const last = select.options.length - 1;

            switch (event.key) {
                case "ArrowDown":
                    event.preventDefault();
                    setActive(step(activeIndex, 1));
                    break;
                case "ArrowUp":
                    event.preventDefault();
                    setActive(step(activeIndex, -1));
                    break;
                case "Home":
                    event.preventDefault();
                    setActive(step(-1, 1));
                    break;
                case "End":
                    event.preventDefault();
                    setActive(step(last + 1, -1));
                    break;
                case "Enter":
                case " ":
                    event.preventDefault();
                    choose(activeIndex);
                    break;
                case "Escape":
                    event.preventDefault();
                    close();
                    break;
                case "Tab":
                    close(false);
                    break;
                default:
                    // Jump to the first option starting with the typed letter
                    if (event.key.length === 1) {
                        const key = event.key.toLowerCase();
                        const match = options().findIndex(function (o, i) {
                            return i > activeIndex && o.textContent.trim().toLowerCase().startsWith(key);
                        });
                        const wrapMatch = match === -1
                            ? options().findIndex(function (o) {
                                return o.textContent.trim().toLowerCase().startsWith(key);
                            })
                            : match;
                        if (wrapMatch !== -1) {
                            setActive(wrapMatch);
                        }
                    }
            }
        });

        menu.addEventListener("mousemove", function (event) {
            const item = event.target.closest(".select-option");
            if (item) {
                setActive(Number(item.dataset.index));
            }
        });

        menu.addEventListener("click", function (event) {
            const item = event.target.closest(".select-option");
            if (item) {
                choose(Number(item.dataset.index));
            }
        });

        // Value set by other scripts, with or without a change event
        select.addEventListener("change", syncLabel);

        Object.defineProperty(select, "value", {
            configurable: true,
            get: function () {
                return nativeValue.get.call(this);
            },
            set: function (v) {
                nativeValue.set.call(this, v);
                syncLabel();
            }
        });

        Object.defineProperty(select, "selectedIndex", {
            configurable: true,
            get: function () {
                return nativeIndex.get.call(this);
            },
            set: function (v) {
                nativeIndex.set.call(this, v);
                syncLabel();
            }
        });

        if (select.form) {
            select.form.addEventListener("reset", function () {
                setTimeout(syncLabel, 0);
            });
        }

        // Option text changes when the language changes
        new MutationObserver(function () {
            if (wrap.classList.contains("is-open")) {
                build();
            } else {
                syncLabel();
            }
        }).observe(select, {
            childList: true,
            subtree: true,
            characterData: true
        });

        const api = { close: close };

        build();
    }


    document.addEventListener("click", function (event) {
        if (openSelect && !event.target.closest(".select.is-open")) {
            openSelect.close(false);
        }
    });

    window.addEventListener("resize", function () {
        if (openSelect) {
            openSelect.close(false);
        }
    });

    document.querySelectorAll("select").forEach(enhance);


    /* ==================================================
       2. PAGE TRANSITIONS
       The page fades in on arrival (CSS, see site.css)
       and fades out before following an internal link.
    ================================================== */

    const root = document.documentElement;

    function isInternal(link, event) {

        if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            link.target === "_blank" ||
            link.hasAttribute("download")
        ) {
            return false;
        }

        const url = new URL(link.href, location.href);

        if (url.origin !== location.origin && location.protocol !== "file:") {
            return false;
        }

        if (!/^https?:|^file:/.test(url.protocol)) {
            return false;
        }

        // Same page, only the #hash differs
        if (url.pathname === location.pathname && url.hash) {
            return false;
        }

        return true;
    }

    document.addEventListener("click", function (event) {

        const link = event.target.closest("a[href]");

        if (!link || reducedMotion || !isInternal(link, event)) {
            return;
        }

        event.preventDefault();

        if (root.classList.contains("is-leaving")) {
            return;
        }

        // Pages may run their own exit (see volunteer.html)
        const custom = new CustomEvent("sla:leave", {
            cancelable: true,
            detail: { href: link.href }
        });

        if (!document.dispatchEvent(custom)) {
            return;
        }

        root.classList.add("is-leaving");

        setTimeout(function () {
            location.href = link.href;
        }, 320);
    });

    // Restored from the back/forward cache: show the page again
    window.addEventListener("pageshow", function (event) {
        if (event.persisted) {
            root.classList.remove("is-leaving");
            document.dispatchEvent(new CustomEvent("sla:restore"));
        }
    });



    /* ==================================================
       3. SHARED TEXT (privacy links, consent notes)
       Uses its own data-sla attribute so it never clashes
       with each page's translation script. Follows the
       same saved language ("userLanguage"), Romanian
       by default.
    ================================================== */


    /* The language choice now lasts only for the current visit
       (sessionStorage), so every new visit starts in Romanian.
       Remove the old permanent choice left by earlier versions. */
    try { localStorage.removeItem("userLanguage"); } catch (error) {}

    /* Coming back to the map from this page should not reopen the
       welcome window, so mark it as the visitor leaves. */
    try { sessionStorage.removeItem("slaFromInner"); } catch (error) {}

    window.addEventListener("pagehide", function () {
        try { sessionStorage.setItem("slaFromInner", "1"); } catch (error) {}
    });

    const SHARED_TEXT = {
        ro: {
            "motto": "Salvare • Recuperare • Adopție",
            "send-error": "Mesajul nu a putut fi trimis. Încearcă din nou sau scrie-ne direct la <a href=\"mailto:JingaDragos31@gmail.com\">JingaDragos31@gmail.com</a>.",
            "privacy-link": "Politica de confidențialitate",
            "form-note": "Butonul deschide WhatsApp cu mesajul gata completat; îl trimiți tu de acolo. Folosim datele doar ca să îți răspundem despre câini și despre asociație. Nu ai WhatsApp? Scrie-ne la <a href=\"mailto:JingaDragos31@gmail.com\">JingaDragos31@gmail.com</a>. Detalii în <a href=\"privacy.html\">Politica de confidențialitate</a>.",
            "review-consent": "Sunt de acord ca prenumele, numele, nota și mesajul meu să fie publicate pe acest site. Pot retrage acordul oricând. <a href=\"privacy.html\">Detalii</a>",
            "review-consent-error": "Bifează acordul pentru publicare ca să poți trimite recenzia.",
            "donate-note": "Plata se face direct la PayPal, Revolut sau la banca ta. Noi nu vedem și nu păstrăm datele cardului. <a href=\"privacy.html\">Confidențialitate</a>"
        },
        en: {
            "motto": "Rescue • Rehabilitate • Rehome",
            "send-error": "Your message could not be sent. Please try again or email us at <a href=\"mailto:JingaDragos31@gmail.com\">JingaDragos31@gmail.com</a>.",
            "privacy-link": "Privacy policy",
            "form-note": "The button opens WhatsApp with your message ready; you send it from there. We only use what you send to answer you about our dogs and the association. No WhatsApp? Email us at <a href=\"mailto:JingaDragos31@gmail.com\">JingaDragos31@gmail.com</a>. See our <a href=\"privacy.html\">Privacy policy</a>.",
            "review-consent": "I agree that my first name, last name, rating and message are published on this website. I can withdraw this at any time. <a href=\"privacy.html\">Details</a>",
            "review-consent-error": "Please tick the publishing consent to send your review.",
            "donate-note": "Payment happens directly with PayPal, Revolut or your bank. We never see or keep your card details. <a href=\"privacy.html\">Privacy</a>"
        },
        de: {
            "motto": "Rettung • Genesung • Vermittlung",
            "send-error": "Ihre Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder schreiben Sie uns an <a href=\"mailto:JingaDragos31@gmail.com\">JingaDragos31@gmail.com</a>.",
            "privacy-link": "Datenschutzerklärung",
            "form-note": "Der Button öffnet WhatsApp mit Ihrer fertigen Nachricht; Sie senden sie von dort ab. Wir nutzen Ihre Angaben nur, um Ihnen zu unseren Hunden und zum Verein zu antworten. Kein WhatsApp? Schreiben Sie uns an <a href=\"mailto:JingaDragos31@gmail.com\">JingaDragos31@gmail.com</a>. Mehr in der <a href=\"privacy.html\">Datenschutzerklärung</a>.",
            "review-consent": "Ich bin einverstanden, dass mein Vorname, Nachname, meine Bewertung und Nachricht auf dieser Website veröffentlicht werden. Ich kann dies jederzeit widerrufen. <a href=\"privacy.html\">Details</a>",
            "review-consent-error": "Bitte bestätigen Sie die Einwilligung zur Veröffentlichung.",
            "donate-note": "Die Zahlung erfolgt direkt bei PayPal, Revolut oder Ihrer Bank. Ihre Kartendaten sehen und speichern wir nie. <a href=\"privacy.html\">Datenschutz</a>"
        }
    };

    function currentLanguage() {
        let lang = "ro";
        try {
            lang = sessionStorage.getItem("userLanguage") || "ro";
        } catch (error) {
            lang = "ro";
        }
        return SHARED_TEXT[lang] ? lang : "ro";
    }

    function applySharedText() {
        const dict = SHARED_TEXT[currentLanguage()];
        document.querySelectorAll("[data-sla]").forEach(function (el) {
            const key = el.getAttribute("data-sla");
            if (dict[key]) {
                el.innerHTML = dict[key];
            }
        });
    }

    /* Text inside attributes and the tab title: placeholders, labels
       read by screen readers, image descriptions. Each entry lists the
       same text in all three languages, so whichever one is on the page
       can be switched to the chosen language. */
    const ATTR_TEXT = [
        { en: "you@example.com", ro: "tu@exemplu.ro", de: "du@beispiel.de" },
        { en: "Your name", ro: "Numele tău", de: "Dein Name" },
        { en: "Have you fostered or owned dogs before?", ro: "Ai mai găzduit sau ai avut câini până acum?", de: "Hast du schon Hunde in Pflege gehabt oder gehalten?" },
        { en: "Have you volunteered or owned pets before?", ro: "Ai mai făcut voluntariat sau ai avut animale?", de: "Warst du schon ehrenamtlich tätig oder hattest du Haustiere?" },
        { en: "Other pets, children, schedule...", ro: "Alte animale, copii, program...", de: "Andere Haustiere, Kinder, Tagesablauf..." },
        { en: "Tell us a bit about yourself and your motivation...", ro: "Spune-ne câte ceva despre tine și ce te motivează...", de: "Erzähl uns etwas über dich und deine Motivation..." },
        { en: "Tell us about your experience...", ro: "Povestește-ne despre experiența ta...", de: "Erzähl uns von deiner Erfahrung..." },
        { en: "Tell us how we can help...", ro: "Spune-ne cum te putem ajuta...", de: "Sag uns, wie wir helfen können..." },
        { en: "1 paw", ro: "1 lăbuță", de: "1 Pfote" },
        { en: "2 paws", ro: "2 lăbuțe", de: "2 Pfoten" },
        { en: "3 paws", ro: "3 lăbuțe", de: "3 Pfoten" },
        { en: "4 paws", ro: "4 lăbuțe", de: "4 Pfoten" },
        { en: "5 paws", ro: "5 lăbuțe", de: "5 Pfoten" },
        { en: "Adoption", ro: "Adopție", de: "Adoption" },
        { en: "Contact", ro: "Contact", de: "Kontakt" },
        { en: "Customer reviews", ro: "Recenzii", de: "Bewertungen" },
        { en: "Donate", ro: "Donează", de: "Spenden" },
        { en: "Volunteer", ro: "Voluntariat", de: "Ehrenamt" },
        { en: "Foster a dog", ro: "Găzduiește un câine", de: "Einen Hund in Pflege nehmen" },
        { en: "Meet the dogs", ro: "Cunoaște câinii", de: "Lerne die Hunde kennen" },
        { en: "Rescue stories", ro: "Povești de salvare", de: "Rettungsgeschichten" },
        { en: "Language selection", ro: "Alegerea limbii", de: "Sprachauswahl" },
        { en: "English", ro: "Engleză", de: "Englisch" },
        { en: "Romanian", ro: "Română", de: "Rumänisch" },
        { en: "German", ro: "Germană", de: "Deutsch" },
        { en: "Switch to English", ro: "Schimbă în engleză", de: "Auf Englisch umschalten" },
        { en: "Switch to Romanian", ro: "Schimbă în română", de: "Auf Rumänisch umschalten" },
        { en: "Switch to German", ro: "Schimbă în germană", de: "Auf Deutsch umschalten" },
        { en: "Next dog", ro: "Câinele următor", de: "Nächster Hund" },
        { en: "Previous dog", ro: "Câinele anterior", de: "Vorheriger Hund" },
        { en: "Next story", ro: "Povestea următoare", de: "Nächste Geschichte" },
        { en: "Previous story", ro: "Povestea anterioară", de: "Vorherige Geschichte" },
        { en: "Zoom in", ro: "Mărește", de: "Vergrößern" },
        { en: "Zoom out", ro: "Micșorează", de: "Verkleinern" },
        { en: "Second Life Association logo", ro: "Sigla Asociației Second Life", de: "Logo der Second Life Association" },
        { en: "Second Life Association on Facebook", ro: "Asociația Second Life pe Facebook", de: "Second Life Association auf Facebook" },
        { en: "On this page", ro: "Pe această pagină", de: "Auf dieser Seite" },
        { en: "In short", ro: "Pe scurt", de: "Kurz gesagt" },
        { en: "Copy IBAN", ro: "Copiază IBAN", de: "IBAN kopieren" },
        { en: "Copy EUR IBAN", ro: "Copiază IBAN EUR", de: "EUR-IBAN kopieren" },
        { en: "Copy payment details", ro: "Copiază detaliile plății", de: "Verwendungszweck kopieren" },
        { en: "ING QR code for a donation to Asociația Second Life", ro: "Cod QR ING pentru donație către Asociația Second Life", de: "ING-QR-Code für eine Spende an Asociația Second Life" }
    ];

    /* Texts with a dog's name in them */
    const ATTR_PATTERNS = [
        { en: "Previous photo of {name}", ro: "Fotografia anterioară cu {name}", de: "Vorheriges Foto von {name}" },
        { en: "Next photo of {name}", ro: "Fotografia următoare cu {name}", de: "Nächstes Foto von {name}" }
    ];

    /* Browser tab titles, by page */
    const PAGE_TITLES = [
        { en: "Adopt", ro: "Adoptă", de: "Adoptieren" },
        { en: "Contact", ro: "Contact", de: "Kontakt" },
        { en: "Our Dogs", ro: "Câinii noștri", de: "Unsere Hunde" },
        { en: "Donate", ro: "Donează", de: "Spenden" },
        { en: "Foster", ro: "Plasament temporar", de: "Pflegestelle" },
        { en: "Reviews", ro: "Recenzii", de: "Bewertungen" },
        { en: "Stories", ro: "Povești", de: "Geschichten" },
        { en: "Volunteer", ro: "Voluntariat", de: "Ehrenamt" }
    ];

    const LANGS = ["en", "ro", "de"];

    function findEntry(list, value) {
        for (let i = 0; i < list.length; i++) {
            for (let j = 0; j < LANGS.length; j++) {
                if (list[i][LANGS[j]] === value) {
                    return list[i];
                }
            }
        }
        return null;
    }

    function translateValue(value, lang) {
        const entry = findEntry(ATTR_TEXT, value);
        if (entry) {
            return entry[lang];
        }

        for (let i = 0; i < ATTR_PATTERNS.length; i++) {
            for (let j = 0; j < LANGS.length; j++) {
                const parts = ATTR_PATTERNS[i][LANGS[j]].split("{name}");
                if (value.indexOf(parts[0]) === 0 && value.slice(-parts[1].length || value.length) === parts[1]) {
                    const name = value.slice(parts[0].length, value.length - parts[1].length);
                    if (name) {
                        return ATTR_PATTERNS[i][lang].replace("{name}", name);
                    }
                }
            }
        }

        return null;
    }

    function applyAttributeText() {
        const lang = currentLanguage();

        ["placeholder", "aria-label", "alt"].forEach(function (attr) {
            document.querySelectorAll("[" + attr + "]").forEach(function (el) {
                const next = translateValue(el.getAttribute(attr), lang);
                if (next && next !== el.getAttribute(attr)) {
                    el.setAttribute(attr, next);
                }
            });
        });

        const parts = document.title.split(" | ");
        if (parts.length === 2) {
            const entry = findEntry(PAGE_TITLES, parts[0]);
            if (entry) {
                document.title = entry[lang] + " | " + parts[1];
            }
        }
    }

    function applyAllText() {
        applySharedText();
        applyAttributeText();
        // Tell browsers and screen readers which language is on screen
        document.documentElement.lang = currentLanguage();
    }

    applyAllText();

    // After a flag is clicked (the page saves the choice first)
    document.addEventListener("click", function (event) {
        if (event.target.closest(".flag-btn")) {
            setTimeout(applyAllText, 0);
        }
    });


    /* ==================================================
       4. CONSENT CHECKBOXES
       A form with a required consent box cannot be sent
       until it is ticked.
    ================================================== */

    document.querySelectorAll("form").forEach(function (form) {

        const box = form.querySelector(".consent-check input[type=checkbox][required]");

        if (!box) {
            return;
        }

        const error = form.querySelector(".consent-error");

        box.addEventListener("change", function () {
            if (box.checked && error) {
                error.classList.remove("visible");
            }
        });

        // Capture phase: runs before the page's own submit handler
        form.addEventListener("submit", function (event) {
            if (!box.checked) {
                event.preventDefault();
                event.stopImmediatePropagation();
                if (error) {
                    error.classList.add("visible");
                }
                box.focus();
            }
        }, true);
    });

    // Clear the box again after a successful send (form.reset)
    document.querySelectorAll("form").forEach(function (form) {
        form.addEventListener("reset", function () {
            const error = form.querySelector(".consent-error");
            if (error) {
                error.classList.remove("visible");
            }
        });
    });

})();
