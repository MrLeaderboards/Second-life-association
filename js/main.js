/* ==================================================
   SECOND LIFE ASSOCIATION
   INTERACTIVE GSAP WORLD

   PRECISION CURSOR
   RED HEART TRAIL (CANVAS)
   WALKING GUIDE NAVIGATION
================================================== */


document.addEventListener("DOMContentLoaded", function () {


    /* ==================================================
       ELEMENTS
    ================================================== */

    const viewport =
        document.getElementById("worldViewport");

    const world =
        document.getElementById("world");

    const pawCursor =
        document.getElementById("pawCursor");

    const zoomInButton =
        document.getElementById("zoomIn");

    const zoomOutButton =
        document.getElementById("zoomOut");

    const navigationSigns =
        document.querySelectorAll(".world-icon");


    /* ==================================================
       SAFETY CHECK
    ================================================== */

    if (!viewport || !world) {

        console.warn(
            "Second Life: World viewport or world element not found."
        );

        return;

    }


    /* ==================================================
       SETTINGS
    ================================================== */

    const WORLD_WIDTH = 2400;

    const WORLD_HEIGHT = 1800;

    const MAX_ZOOM = 1.8;

    let currentZoom = 1;

    let draggable = null;

    /* Touch screens (phones, tablets): own controller with momentum
       panning and two-finger pinch zoom. Mouse and trackpad keep
       GSAP Draggable. */
    const touchMap =
        window.matchMedia("(pointer: coarse)").matches &&
        !window.matchMedia("(pointer: fine)").matches;

    let panX = 0;
    let panY = 0;
    let panLocked = false;


    /* Computers (mouse or trackpad): no dragging and no zoom. The map
       stays at its standard size and the wheel / trackpad scrolls it
       up and down. Phones and tablets keep pan + pinch zoom. */
    const scrollMap = !touchMap;

    if (scrollMap) {

        document.documentElement.classList.add("map-scroll");

        const dragHint = document.querySelector('[data-i18n="intro-hint-drag"]');
        if (dragHint) {
            dragHint.setAttribute("data-i18n", "intro-hint-scroll");
            dragHint.textContent = "Derulați în sus și în jos pentru a explora harta";
        }

        const zoomHint = document.querySelector('[data-i18n="intro-hint-zoom"]');
        if (zoomHint && zoomHint.closest("li")) {
            zoomHint.closest("li").remove();
        }

        const statusHint = document.querySelector('[data-i18n="status-hint"]');
        if (statusHint) {
            statusHint.setAttribute("data-i18n", "status-hint-scroll");
            statusHint.textContent = "Derulați pentru a explora · Apăsați un indicator";
        }
    }


    /* ==================================================
       USER / DEVICE SETTINGS
    ================================================== */

    const reducedMotion =
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

    const desktopPointer =
        window.matchMedia(
            "(pointer: fine)"
        ).matches;


    /* ==================================================
       GSAP SAFETY
    ================================================== */

    const hasGSAP =
        typeof gsap !== "undefined";


    /* ==================================================
       CUSTOM CURSOR
       A precise dot plus a ring that follows with a
       little lag. Over a sign the ring opens into a
       dark disc that says "Visit".
    ================================================== */

    const cursorEl =
        document.getElementById("pawCursor");

    const useCustomCursor =
        !!cursorEl &&
        desktopPointer &&
        window.matchMedia("(min-width: 801px)").matches;

    let pawMouseX = window.innerWidth / 2;
    let pawMouseY = window.innerHeight / 2;
    let targetMouseX = pawMouseX;
    let targetMouseY = pawMouseY;

    window.addEventListener(
        "mousemove",
        function (event) {
            targetMouseX = pawMouseX = event.clientX;
            targetMouseY = pawMouseY = event.clientY;
        },
        { passive: true }
    );

    /* While the guide walks, the cursor shrinks away completely */
    let cursorAway = false;

    function setCursorAway(away) {

        cursorAway = away;

        if (cursorEl) {
            cursorEl.classList.toggle("is-away", away);

            if (away) {
                cursorEl.classList.remove("is-sign", "is-link", "is-facebook");
            }
        }
    }

    if (useCustomCursor) {

        document.documentElement.classList.add("has-cursor");

        const dot = cursorEl.querySelector(".cursor-dot");
        const ring = cursorEl.querySelector(".cursor-ring");

        let ringX = -100;
        let ringY = -100;
        let ringScale = 1;
        let targetScale = 1;
        let seen = false;

        window.addEventListener(
            "mousemove",
            function (event) {

                if (!seen) {
                    ringX = event.clientX;
                    ringY = event.clientY;
                    seen = true;
                }

                dot.style.transform =
                    "translate3d(" + event.clientX + "px," + event.clientY + "px,0)";

                cursorEl.classList.add("is-visible");
            },
            { passive: true }
        );

        document.documentElement.addEventListener(
            "mouseleave",
            function () {
                cursorEl.classList.remove("is-visible");
            }
        );

        window.addEventListener("mousedown", function () {
            targetScale = 0.82;
        });

        window.addEventListener("mouseup", function () {
            targetScale = 1;
        });

        document.addEventListener(
            "mouseover",
            function (event) {

                const target = event.target;

                if (cursorAway) {
                    return;
                }

                const onSign =
                    !!target.closest(".world-icon, .about-trigger");

                // The central logo opens the association's Facebook page
                const onFacebook =
                    !onSign &&
                    !!target.closest("#centralLogo");

                const onLink =
                    !onSign &&
                    !onFacebook &&
                    !!target.closest("a, button");

                cursorEl.classList.toggle("is-sign", onSign);
                cursorEl.classList.toggle("is-facebook", onFacebook);
                cursorEl.classList.toggle("is-link", onLink);
            }
        );

        (function renderCursor() {

            ringX += (pawMouseX - ringX) * 0.18;
            ringY += (pawMouseY - ringY) * 0.18;
            ringScale += ((cursorAway ? 0 : targetScale) - ringScale) * (cursorAway ? 0.16 : 0.25);

            ring.style.transform =
                "translate3d(" + ringX.toFixed(2) + "px," + ringY.toFixed(2) + "px,0) scale(" + ringScale.toFixed(3) + ")";

            cursorEl.classList.toggle(
                "is-dragging",
                viewport.classList.contains("is-dragging")
            );

            requestAnimationFrame(renderCursor);
        })();

    }


    /* ==================================================
       HEART TRAIL
       Small red hearts drift away from the cursor.
       Plain canvas 2D: no outside library is loaded.
    ================================================== */

    function createHeartImage() {

        const canvas =
            document.createElement(
                "canvas"
            );

        canvas.width =
            128;

        canvas.height =
            128;


        const context =
            canvas.getContext("2d");


        if (!context) {

            return null;

        }


        context.clearRect(
            0,
            0,
            128,
            128
        );


        context.save();


        context.translate(
            64,
            66
        );


        context.beginPath();


        context.moveTo(
            0,
            42
        );


        context.bezierCurveTo(
            -10,
            32,
            -43,
            15,
            -43,
            -10
        );


        context.bezierCurveTo(
            -43,
            -28,
            -21,
            -39,
            -8,
            -27
        );


        context.bezierCurveTo(
            -3,
            -22,
            0,
            -17,
            0,
            -17
        );


        context.bezierCurveTo(
            0,
            -17,
            3,
            -22,
            8,
            -27
        );


        context.bezierCurveTo(
            21,
            -39,
            43,
            -28,
            43,
            -10
        );


        context.bezierCurveTo(
            43,
            15,
            10,
            32,
            0,
            42
        );


        context.closePath();


        context.fillStyle =
            "#e31b23";


        context.fill();


        context.beginPath();


        context.ellipse(
            -18,
            -16,
            7,
            11,
            -0.5,
            0,
            Math.PI * 2
        );


        context.fillStyle =
            "rgba(255,255,255,0.38)";


        context.fill();


        context.restore();


        return canvas;
    }


    function startHeartTrail() {

        if (!desktopPointer || reducedMotion) {
            return;
        }

        const heartImage = createHeartImage();

        if (!heartImage) {
            return;
        }

        const canvas = document.createElement("canvas");
        canvas.id = "heartTrailCanvas";
        canvas.setAttribute("aria-hidden", "true");
        document.body.appendChild(canvas);

        const ctx = canvas.getContext("2d");
        const MAX_HEARTS = 45;
        const hearts = [];
        let dpr = 1;

        function resize() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(window.innerWidth * dpr);
            canvas.height = Math.round(window.innerHeight * dpr);
        }

        resize();
        window.addEventListener("resize", resize);

        let mouseX = targetMouseX;
        let mouseY = targetMouseY;
        let previousX = mouseX;
        let previousY = mouseY;
        let lastSpawn = 0;

        function spawn(x, y, moveX, moveY) {

            if (hearts.length >= MAX_HEARTS) {
                hearts.shift();
            }

            hearts.push({
                x: x,
                y: y,
                size: (8 + Math.random() * 13) * (0.75 + Math.random() * 0.45),
                vx: moveX * 0.15 + (Math.random() - 0.5) * 0.35,
                vy: moveY * 0.15 * -1 + 0.35 + Math.random() * 0.45,
                rotation: 0,
                spin: (Math.random() - 0.5) * 0.035,
                life: 1,
                decay: 0.012 + Math.random() * 0.012
            });
        }

        function frame(time) {

            requestAnimationFrame(frame);

            mouseX += (targetMouseX - mouseX) * 0.35;
            mouseY += (targetMouseY - mouseY) * 0.35;

            const moveX = mouseX - previousX;
            const moveY = mouseY - previousY;
            const distance = Math.sqrt(moveX * moveX + moveY * moveY);

            if (distance > 1.5 && time - lastSpawn > 24) {
                const count = distance > 14 ? 2 : 1;
                for (let i = 0; i < count; i++) {
                    const t = count === 1 ? 0.5 : i / (count - 1);
                    spawn(previousX + moveX * t, previousY + moveY * t, moveX, moveY);
                }
                lastSpawn = time;
            }

            previousX = mouseX;
            previousY = mouseY;

            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            for (let i = hearts.length - 1; i >= 0; i--) {

                const h = hearts[i];

                // Screen coordinates: positive y is down, so the hearts sink gently
                h.x += h.vx;
                h.y += h.vy;
                h.vy = h.vy * 0.985 + 0.005;
                h.rotation += h.spin;
                h.life -= h.decay;
                h.size *= 0.992;

                if (h.life <= 0) {
                    hearts.splice(i, 1);
                    continue;
                }

                ctx.globalAlpha = Math.max(0, h.life) * 0.95;
                ctx.setTransform(dpr, 0, 0, dpr, h.x * dpr, h.y * dpr);
                ctx.rotate(h.rotation);
                ctx.drawImage(heartImage, -h.size / 2, -h.size / 2, h.size, h.size);
            }

            ctx.globalAlpha = 1;
        }

        window.addEventListener("blur", function () {
            canvas.style.opacity = "0";
        });

        window.addEventListener("focus", function () {
            canvas.style.opacity = "1";
        });

        requestAnimationFrame(frame);
    }


    if (
        desktopPointer &&
        !reducedMotion
    ) {

        startHeartTrail();

    }


    /* ==================================================
       TRANSLATIONS
    ================================================== */


    /* The language choice now lasts only for the current visit
       (sessionStorage), so every new visit starts in Romanian.
       Remove the old permanent choice left by earlier versions. */
    try { localStorage.removeItem("userLanguage"); } catch (error) {}

    const translations = {

        en: {
            "intro-hint-scroll":
                "Scroll up and down to explore the map",

            "status-hint-scroll":
                "Scroll to explore · Click a sign to visit",

            "about-trigger": "About us",
            "about-trigger-sub": "Read our story",
            "about-kicker": "About us",
            "about-title": "The Second Life story",
            "about-p1": "Second Life Association was founded just over four years ago, but my story in animal rescue began almost eight years ago. After a few years of volunteering, I decided to set out alone on this harsh and difficult road.",
            "about-p2": "I have loved animals since I was a child. The inspiration to start this mission came from following the work of the Kola Kariola Association. I saw how many hardships these people went through, but also their joy whenever a rescued soul got a new chance at life.",
            "about-p3": "Today we live that same reality. Long days, sleepless nights, debts and enormous costs. We never know what tomorrow will bring.",
            "about-p4": "But once you set out on this road, you can't give up. It isn't a job you can resign from. Behind you are dozens of souls who depend on you, and abandonments far outnumber adoptions.",
            "about-p5": "Our life has no holidays or days off. It doesn't matter whether it's Sunday or Monday, minus 15 or plus 30 degrees outside, whether we're tired or ill. The animals don't know any of that. They need us every single day.",
            "about-question": "What gives us the strength to keep going?",
            "about-p6": "You, the people who support us, and those souls we first met tormented, starving and frightened, and today see running around happy.",
            "about-p7": "This is our reward.",
            "about-p8": "Second Life is not just an association. It is the life we chose to live, so that others can have a second chance.",
            "about-role": "Founder – Second Life Association",
            "about-back": "Back to the map",

            "privacy-link":
                "Privacy",

            "intro-title":
                "Welcome to the sanctuary",

            "intro-text":
                "Every sign on the map leads somewhere: the dogs waiting for a home, adoption, fostering, volunteering and more.",

            "intro-hint-drag":
                "Drag to move around the map",

            "intro-hint-zoom":
                "Scroll or use + and − to zoom",

            "intro-hint-sign":
                "Click a sign and we will walk you there",

            "intro-button":
                "Start exploring",

            "cursor-label":
                "Visit",

            "status-hint":
                "Drag to explore · Click a sign to visit",

            "status-walking":
                "On our way…",

            "logo-caption":
                "A SECOND CHANCE<br>STARTS HERE",

            "icon-donate":
                "DONATE",

            "icon-adopt":
                "ADOPT",

            "icon-foster":
                "FOSTER",

            "icon-volunteer":
                "VOLUNTEER",

            "icon-contact":
                "CONTACT",

            "icon-reviews":
                "REVIEWS",

            "motto":
                "RESCUE&nbsp;&nbsp;•&nbsp;&nbsp;RECOVER&nbsp;&nbsp;•&nbsp;&nbsp;REHOME",

            "back-to-map":
                "Back to Sanctuary",

            "flip-hint":
                "Hover to turn",

            "footer-motto":
                "Rescue • Rehabilitate • Rehome",

            "dogs-heading":
                "Meet Our Dogs",

            "dogs-subheading":
                "Every dog who arrives at Second Life has a story waiting to be told. Meet the characters, personalities and gentle souls currently in our care.",

            "dog-max-name":
                "Max",

            "dog-max-age":
                "4 years",

            "dog-max-meta":
                "Labrador • Male",

            "dog-max-bio":
                "Max is a happy, playful boy who loves being around people. He's full of energy, affectionate and always ready for an adventure.",

            "dog-luna-name":
                "Luna",

            "dog-luna-age":
                "2 years",

            "dog-luna-meta":
                "Mixed Breed • Female",

            "dog-luna-bio":
                "Luna is a gentle and curious girl. She can be a little shy at first, but once she trusts you she loves nothing more than a quiet cuddle.",

            "dog-buddy-name":
                "Buddy",

            "dog-buddy-age":
                "7 years",

            "dog-buddy-meta":
                "Terrier Mix • Male",

            "dog-buddy-bio":
                "Buddy may be getting older, but he certainly hasn't slowed down. He's affectionate, loyal and happiest when he's beside his favourite person.",

            "dog-bella-name":
                "Bella",

            "dog-bella-age":
                "3 years",

            "dog-bella-meta":
                "Collie Mix • Female",

            "dog-bella-bio":
                "Bella is bright, loving and full of personality. She enjoys exploring, learning new things and spending time with people she trusts."

        },


        ro: {
            "intro-hint-scroll":
                "Derulați în sus și în jos pentru a explora harta",

            "status-hint-scroll":
                "Derulați pentru a explora · Apăsați un indicator",

            "about-trigger": "Despre noi",
            "about-trigger-sub": "Citește povestea",
            "about-kicker": "Despre noi",
            "about-title": "Povestea Second Life",
            "about-p1": "Asociația Second Life a luat ființă în urmă cu puțin peste patru ani, însă povestea mea în salvarea animalelor a început acum aproape opt ani. După câțiva ani de voluntariat, am decis să pornesc singur pe acest drum crud și anevoios.",
            "about-p2": "Iubesc animalele de când eram copil. Inspirația de a începe această misiune a venit urmărind activitatea Asociației Kola Kariola. Vedeam prin câte greutăți trec acești oameni, dar și bucuria lor atunci când un suflet salvat primea o nouă șansă la viață.",
            "about-p3": "Astăzi trăim aceeași realitate. Zile lungi, nopți nedormite, datorii și costuri colosale. Nu știm niciodată ce ne rezervă ziua de mâine.",
            "about-p4": "Dar odată pornit pe acest drum, nu mai poți renunța. Nu este un loc de muncă de unde îți poți da demisia. În urma ta rămân zeci de suflete care depind de tine, iar abandonul depășește cu mult numărul adopțiilor.",
            "about-p5": "Viața noastră nu are concedii sau zile libere. Nu contează dacă este duminică sau luni, dacă afară sunt minus 15 sau plus 30 de grade, dacă suntem obosiți sau bolnavi. Animalele nu știu toate acestea. Ele au nevoie de noi în fiecare zi.",
            "about-question": "Ce ne dă puterea să mergem mai departe?",
            "about-p6": "Dumneavoastră, cei care ne susțineți, și acele suflete pe care le-am cunoscut chinuite, înfometate și speriate, iar astăzi le vedem alergând fericite.",
            "about-p7": "Aceasta este răsplata noastră.",
            "about-p8": "Second Life nu este doar o asociație. Este viața pe care am ales să o trăim pentru a le oferi altora o a doua șansă.",
            "about-role": "Fondator – Asociația Second Life",
            "about-back": "Înapoi la hartă",

            "privacy-link":
                "Confidențialitate",

            "intro-title":
                "Bine ați venit în sanctuar",

            "intro-text":
                "Fiecare indicator de pe hartă duce undeva: la câinii care își așteaptă o casă, la adopție, plasament temporar, voluntariat și altele.",

            "intro-hint-drag":
                "Trageți pentru a vă mișca pe hartă",

            "intro-hint-zoom":
                "Derulați sau folosiți + și − pentru zoom",

            "intro-hint-sign":
                "Apăsați pe un indicator și vă conducem acolo",

            "intro-button":
                "Începeți explorarea",

            "cursor-label":
                "Vezi",

            "status-hint":
                "Trageți pentru a explora · Apăsați un indicator",

            "status-walking":
                "Suntem pe drum…",

            "logo-caption":
                "O A DOUA ȘANSĂ<br>ÎNCEPE AICI",

            "icon-donate":
                "DONEAZĂ",

            "icon-adopt":
                "ADOPTĂ",

            "icon-foster":
                "PLASAMENT",

            "icon-volunteer":
                "VOLUNTARIAT",

            "icon-contact":
                "CONTACT",

            "icon-reviews":
                "RECENZII",

            "motto":
                "SALVARE&nbsp;&nbsp;•&nbsp;&nbsp;RECUPERARE&nbsp;&nbsp;•&nbsp;&nbsp;REINTEGRARE",

            "back-to-map":
                "Înapoi la Sanctuar",

            "flip-hint":
                "Treci cu mouse-ul pentru a întoarce",

            "footer-motto":
                "Salvare • Reabilitare • Reintegrare",

            "dogs-heading":
                "Cățeii Noștri",

            "dogs-subheading":
                "Fiecare câine care ajunge la Second Life are o poveste ce așteaptă să fie spusă. Cunoaște personalitățile și sufletele blânde aflate în grija noastră.",

            "dog-max-name":
                "Max",

            "dog-max-age":
                "4 ani",

            "dog-max-meta":
                "Labrador • Mascul",

            "dog-max-bio":
                "Max este un băiat fericit și jucăuș căruia îi place să fie în preajma oamenilor. Este plin de energie, afectuos și mereu pregătit pentru o aventură.",

            "dog-luna-name":
                "Luna",

            "dog-luna-age":
                "2 ani",

            "dog-luna-meta":
                "Rasă Mixtă • Femelă",

            "dog-luna-bio":
                "Luna este o fată blândă și curioasă. Poate fi puțin timidă la început, dar odată ce prinde încredere, nu își dorește nimic mai mult decât o îmbrățișare liniștită.",

            "dog-buddy-name":
                "Buddy",

            "dog-buddy-age":
                "7 ani",

            "dog-buddy-meta":
                "Mix de Terrier • Mascul",

            "dog-buddy-bio":
                "Buddy poate că înaintează în vârstă, dar cu siguranță nu a încetinit ritmul. Este afectuos, loial și cel mai fericit atunci când se află alături de persoana lui preferată.",

            "dog-bella-name":
                "Bella",

            "dog-bella-age":
                "3 ani",

            "dog-bella-meta":
                "Mix de Collie • Femelă",

            "dog-bella-bio":
                "Bella este inteligentă, iubitoare și plină de personalitate. Îi place să exploreze, să învețe lucruri noi și să își petreacă timpul cu oamenii în care are încredere."

        },


        de: {
            "intro-hint-scroll":
                "Nach oben und unten scrollen, um die Karte zu erkunden",

            "status-hint-scroll":
                "Scrollen zum Erkunden · Schild anklicken",

            "about-trigger": "Über uns",
            "about-trigger-sub": "Unsere Geschichte",
            "about-kicker": "Über uns",
            "about-title": "Die Geschichte von Second Life",
            "about-p1": "Die Second Life Association wurde vor etwas mehr als vier Jahren gegründet, doch meine Geschichte in der Tierrettung begann vor fast acht Jahren. Nach einigen Jahren als Freiwilliger beschloss ich, diesen harten und mühsamen Weg allein zu gehen.",
            "about-p2": "Ich liebe Tiere, seit ich ein Kind war. Die Inspiration für diese Mission kam, als ich die Arbeit des Vereins Kola Kariola verfolgte. Ich sah, durch wie viele Schwierigkeiten diese Menschen gehen, aber auch ihre Freude, wenn eine gerettete Seele eine neue Chance auf ein Leben bekam.",
            "about-p3": "Heute leben wir dieselbe Realität. Lange Tage, schlaflose Nächte, Schulden und gewaltige Kosten. Wir wissen nie, was der nächste Tag bringt.",
            "about-p4": "Doch wer diesen Weg einmal eingeschlagen hat, kann nicht mehr aufgeben. Es ist keine Stelle, die man einfach kündigen kann. Hinter dir bleiben Dutzende Seelen, die von dir abhängen, und es werden weit mehr Tiere ausgesetzt als adoptiert.",
            "about-p5": "Unser Leben kennt keinen Urlaub und keine freien Tage. Es spielt keine Rolle, ob Sonntag oder Montag ist, ob draußen minus 15 oder plus 30 Grad herrschen, ob wir müde oder krank sind. Die Tiere wissen das alles nicht. Sie brauchen uns jeden einzelnen Tag.",
            "about-question": "Was gibt uns die Kraft weiterzumachen?",
            "about-p6": "Sie, die uns unterstützen, und jene Seelen, die wir gequält, ausgehungert und verängstigt kennengelernt haben und die wir heute glücklich herumrennen sehen.",
            "about-p7": "Das ist unser Lohn.",
            "about-p8": "Second Life ist nicht nur ein Verein. Es ist das Leben, das wir gewählt haben, um anderen eine zweite Chance zu geben.",
            "about-role": "Gründer – Second Life Association",
            "about-back": "Zurück zur Karte",

            "privacy-link":
                "Datenschutz",

            "intro-title":
                "Willkommen bei uns",

            "intro-text":
                "Jedes Schild auf der Karte führt irgendwohin: zu den Hunden, die ein Zuhause suchen, zu Adoption, Pflegestelle, Ehrenamt und mehr.",

            "intro-hint-drag":
                "Ziehen, um sich auf der Karte zu bewegen",

            "intro-hint-zoom":
                "Scrollen oder + und − zum Zoomen",

            "intro-hint-sign":
                "Ein Schild anklicken, wir bringen Sie hin",

            "intro-button":
                "Los geht’s",

            "cursor-label":
                "Ansehen",

            "status-hint":
                "Ziehen zum Erkunden · Schild anklicken",

            "status-walking":
                "Wir sind unterwegs …",

            "logo-caption":
                "EINE ZWEITE CHANCE<br>BEGINNT HIER",

            "icon-donate":
                "SPENDEN",

            "icon-adopt":
                "ADOPTIEREN",

            "icon-foster":
                "PFLEGESTELLE",

            "icon-volunteer":
                "EHRENAMT",

            "icon-contact":
                "KONTAKT",

            "icon-reviews":
                "BEWERTUNGEN",

            "motto":
                "RETTEN&nbsp;&nbsp;•&nbsp;&nbsp;ERHOLEN&nbsp;&nbsp;•&nbsp;&nbsp;VERMITTELN",

            "back-to-map":
                "Zurück zum Tierheim",

            "flip-hint":
                "Zum Wenden berühren",

            "footer-motto":
                "Retten • Rehabilitieren • Vermitteln",

            "dogs-heading":
                "Unsere Hunde",

            "dogs-subheading":
                "Jeder Hund, der bei Second Life ankommt, hat eine Geschichte, die darauf wartet, erzählt zu werden. Lernen Sie die Charaktere und sanften Seelen in unserer Obhut kennen.",

            "dog-max-name":
                "Max",

            "dog-max-age":
                "4 Jahre",

            "dog-max-meta":
                "Labrador • Rüde",

            "dog-max-bio":
                "Max ist ein fröhlicher, verspielter Junge, der es liebt, unter Menschen zu sein. Er ist voller Energie, liebevoll und immer bereit für ein Abenteuer.",

            "dog-luna-name":
                "Luna",

            "dog-luna-age":
                "2 Jahre",

            "dog-luna-meta":
                "Mischling • Hündin",

            "dog-luna-bio":
                "Luna ist ein sanftes und neugieriges Mädchen. Sie kann anfangs etwas schüchtern sein, aber sobald sie vertraut, liebt sie nichts mehr als ein ruhiges Kuscheln.",

            "dog-buddy-name":
                "Buddy",

            "dog-buddy-age":
                "7 Jahre",

            "dog-buddy-meta":
                "Terrier-Mischling • Rüde",

            "dog-buddy-bio":
                "Buddy wird vielleicht älter, aber er ist definitiv nicht langsamer geworden. Er ist anhänglich, treu und am glücklichsten, wenn er an der Seite seines Lieblingsmenschen ist.",

            "dog-bella-name":
                "Bella",

            "dog-bella-age":
                "3 Jahre",

            "dog-bella-meta":
                "Collie-Mischling • Hündin",

            "dog-bella-bio":
                "Bella ist aufgeweckt, liebevoll und voller Persönlichkeit. Sie genießt es, auf Entdeckungstour zu gehen, neue Dinge zu lernen und Zeit mit Menschen zu verbringen, denen sie vertraut."

        }

    };


    /* ==================================================
       TRANSLATION ENGINE
    ================================================== */

    function translatePage(lang) {

        const language =
            translations[lang]
                ? lang
                : "ro";


        const elements =
            document.querySelectorAll(
                "[data-i18n]"
            );


        elements.forEach(
            function (element) {

                const key =
                    element.getAttribute(
                        "data-i18n"
                    );


                if (
                    translations[language] &&
                    Object.prototype.hasOwnProperty.call(
                        translations[language],
                        key
                    )
                ) {

                    element.innerHTML =
                        translations[language][key];

                }

            }
        );


        document.documentElement.lang =
            language;


        // Labels read by screen readers and image descriptions
        document.querySelectorAll("[aria-label], img[alt]").forEach(
            function (element) {

                const attr = element.hasAttribute("aria-label") ? "aria-label" : "alt";
                const value = element.getAttribute(attr);

                const entry = ATTR_TEXT.find(function (item) {
                    return item.en === value || item.ro === value || item.de === value;
                });

                if (entry) {
                    element.setAttribute(attr, entry[language]);
                }
            }
        );

    }


    /* Same text in all three languages, for attributes */
    const ATTR_TEXT = [
        { en: "Language selection", ro: "Alegerea limbii", de: "Sprachauswahl" },
        { en: "Switch to English", ro: "Schimbă în engleză", de: "Auf Englisch umschalten" },
        { en: "Switch to Romanian", ro: "Schimbă în română", de: "Auf Rumänisch umschalten" },
        { en: "Switch to German", ro: "Schimbă în germană", de: "Auf Deutsch umschalten" },
        { en: "Second Life Association on Facebook", ro: "Asociația Second Life pe Facebook", de: "Second Life Association auf Facebook" },
        { en: "Second Life Association logo", ro: "Sigla Asociației Second Life", de: "Logo der Second Life Association" },
        { en: "Meet the dogs", ro: "Cunoaște câinii", de: "Lerne die Hunde kennen" },
        { en: "Adoption", ro: "Adopție", de: "Adoption" },
        { en: "Foster a dog", ro: "Găzduiește un câine", de: "Einen Hund in Pflege nehmen" },
        { en: "Volunteer", ro: "Voluntariat", de: "Ehrenamt" },
        { en: "Donate", ro: "Donează", de: "Spenden" },
        { en: "Rescue stories", ro: "Povești de salvare", de: "Rettungsgeschichten" },
        { en: "Contact", ro: "Contact", de: "Kontakt" },
        { en: "Customer reviews", ro: "Recenzii", de: "Bewertungen" },
        { en: "Zoom", ro: "Zoom", de: "Zoom" },
        { en: "Close", ro: "Închide", de: "Schließen" },
        { en: "Zoom in", ro: "Mărește", de: "Vergrößern" },
        { en: "Zoom out", ro: "Micșorează", de: "Verkleinern" }
    ];


    /* ==================================================
       LANGUAGE SELECTOR
    ================================================== */

    const flagButtons =
        document.querySelectorAll(
            ".flag-btn"
        );


    function setActiveLanguage(lang) {

        flagButtons.forEach(
            function (button) {

                button.classList.toggle(
                    "active",
                    button.getAttribute(
                        "data-lang"
                    ) === lang
                );

            }
        );

    }


    flagButtons.forEach(
        function (button) {

            button.addEventListener(
                "click",
                function (event) {

                    event.preventDefault();

                    event.stopPropagation();


                    const selectedLanguage =
                        button.getAttribute(
                            "data-lang"
                        );


                    if (
                        !translations[
                            selectedLanguage
                        ]
                    ) {

                        return;

                    }


                    setActiveLanguage(
                        selectedLanguage
                    );


                    translatePage(
                        selectedLanguage
                    );


                    sessionStorage.setItem(
                        "userLanguage",
                        selectedLanguage
                    );

                }
            );

        }
    );


    /* ==================================================
       RESTORE SAVED LANGUAGE
    ================================================== */

    const savedLanguage =
        sessionStorage.getItem(
            "userLanguage"
        ) || "ro";


    const initialLanguage =
        translations[savedLanguage]
            ? savedLanguage
            : "ro";


    setActiveLanguage(
        initialLanguage
    );


    translatePage(
        initialLanguage
    );


    /* ==================================================
       ZOOM
    ================================================== */

    function getMinimumZoom() {

        const viewportWidth =
            viewport.clientWidth;

        const viewportHeight =
            viewport.clientHeight;


        const widthZoom =
            viewportWidth /
            WORLD_WIDTH;


        const heightZoom =
            viewportHeight /
            WORLD_HEIGHT;


        const requiredZoom =
            Math.max(
                widthZoom,
                heightZoom
            ) + 0.02;


        return Math.max(
            0.5,
            requiredZoom
        );

    }


    function keepZoomValid() {

        const minimumZoom =
            getMinimumZoom();


        // Computers: always the standard size, no zoom
        if (scrollMap) {
            currentZoom = minimumZoom;
            return;
        }


        if (
            currentZoom <
            minimumZoom
        ) {

            currentZoom =
                minimumZoom;

        }


        if (
            currentZoom >
            MAX_ZOOM
        ) {

            currentZoom =
                MAX_ZOOM;

        }

    }


    function getWorldBounds() {

        const viewportWidth =
            viewport.clientWidth;

        const viewportHeight =
            viewport.clientHeight;


        const scaledWidth =
            WORLD_WIDTH *
            currentZoom;


        const scaledHeight =
            WORLD_HEIGHT *
            currentZoom;


        const maxX =
            Math.max(
                0,
                (
                    scaledWidth -
                    viewportWidth
                ) / 2
            );


        const maxY =
            Math.max(
                0,
                (
                    scaledHeight -
                    viewportHeight
                ) / 2
            );


        return {

            minX:
                -maxX,

            maxX:
                maxX,

            minY:
                -maxY,

            maxY:
                maxY

        };

    }


    function createDraggable() {

        // Phones and tablets use the touch controller below instead
        if (touchMap) {
            clampPan();
            renderPan();
            return;
        }

        // Computers scroll up and down only (see MOUSE WHEEL)
        if (scrollMap) {
            readPan();
            panX = 0;
            clampPan();
            renderPan();
            return;
        }

        if (
            typeof Draggable === "undefined"
        ) {

            console.warn(
                "Second Life: GSAP Draggable is not loaded."
            );

            return;

        }


        const bounds =
            getWorldBounds();


        if (draggable) {

            draggable.applyBounds(
                bounds
            );

            return;

        }


        try {

            draggable =
                Draggable.create(
                    world,
                    {

                        type:
                            "x,y",

                        bounds:
                            bounds,

                        edgeResistance:
                            1,

                        dragClickables:
                            false,

                        minimumMovement:
                            5,

                        allowNativeTouchScrolling:
                            false,

                        onPress:
                            function () {

                                viewport.classList.add(
                                    "is-dragging"
                                );

                            },

                        onRelease:
                            function () {

                                viewport.classList.remove(
                                    "is-dragging"
                                );

                            }

                    }
                )[0];

        } catch (error) {

            console.warn(
                "Second Life: Could not create Draggable.",
                error
            );

        }

    }


    function applyZoom(
        animate = true
    ) {

        keepZoomValid();


        if (!hasGSAP) {

            world.style.transform =
                "scale(" +
                currentZoom +
                ")";

            return;

        }


        if (touchMap) {

            const fromScale = gsap.getProperty(world, "scale") || currentZoom;
            const ratio = currentZoom / fromScale;
            readPan();
            const target = { x: panX * ratio, y: panY * ratio };

            gsap.to(world, {
                scale: currentZoom,
                x: target.x,
                y: target.y,
                duration: animate ? 0.35 : 0,
                ease: "power3.out",
                overwrite: true,
                onUpdate: function () {
                    readPan();
                    clampPan();
                    renderPan();
                }
            });

            return;
        }

        const zoomSettings = {

            scale:
                currentZoom,

            duration:
                animate
                    ? 0.45
                    : 0,

            ease:
                "power3.out",

            onUpdate:
                function () {

                    if (draggable) {

                        draggable.applyBounds(
                            getWorldBounds()
                        );

                    }

                },

            onComplete:
                function () {

                    if (draggable) {

                        draggable.applyBounds(
                            getWorldBounds()
                        );

                    }

                }

        };


        if (animate) {

            gsap.to(
                world,
                zoomSettings
            );

        } else {

            gsap.set(
                world,
                zoomSettings
            );

        }

    }


    /* ==================================================
       INITIAL ZOOM
    ================================================== */

    currentZoom =
        getMinimumZoom();


    applyZoom(
        false
    );


    createDraggable();


    /* ==================================================
       TOUCH CONTROLLER (phones and tablets)
       One finger: pan, with momentum when flicked.
       Two fingers: pinch to zoom around the point between
       the fingers, and pan at the same time.
    ================================================== */

    function readPan() {
        if (!hasGSAP) return;
        panX = gsap.getProperty(world, "x");
        panY = gsap.getProperty(world, "y");
    }

    function clampPan() {
        const b = getWorldBounds();
        panX = Math.min(b.maxX, Math.max(b.minX, panX));
        panY = Math.min(b.maxY, Math.max(b.minY, panY));
    }

    function renderPan() {
        if (!hasGSAP) return;
        gsap.set(world, { x: panX, y: panY });
    }

    if (touchMap && hasGSAP) {

        viewport.classList.add("is-touch");

        const pointers = new Map();
        let mode = null;              // "pan" | "pinch" | null
        let startPan = null;          // { x, y, panX, panY }
        let pinch = null;             // { dist, zoom, worldX, worldY }
        let moved = 0;
        let lastMoveAt = 0;
        let velocity = { x: 0, y: 0 };
        let lastPoint = null;
        let glideFrame = 0;
        let frame = 0;
        let pending = false;

        function centre() {
            const r = viewport.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }

        function stopGlide() {
            if (glideFrame) {
                cancelAnimationFrame(glideFrame);
                glideFrame = 0;
            }
        }

        function draw() {
            frame = 0;
            if (pending) {
                gsap.set(world, { x: panX, y: panY, scale: currentZoom });
                pending = false;
            }
        }

        function schedule() {
            pending = true;
            if (!frame) frame = requestAnimationFrame(draw);
        }

        function startPanFrom(p) {
            mode = "pan";
            startPan = { x: p.x, y: p.y, panX: panX, panY: panY };
            lastPoint = { x: p.x, y: p.y, t: performance.now() };
            velocity = { x: 0, y: 0 };
        }

        function startPinch() {
            const pts = Array.from(pointers.values());
            const c = centre();
            const midX = (pts[0].x + pts[1].x) / 2 - c.x;
            const midY = (pts[0].y + pts[1].y) / 2 - c.y;
            mode = "pinch";
            pinch = {
                dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1,
                zoom: currentZoom,
                // the point of the map under the fingers, in map units
                worldX: (midX - panX) / currentZoom,
                worldY: (midY - panY) / currentZoom
            };
        }

        viewport.addEventListener("pointerdown", function (event) {

            if (event.pointerType === "mouse" || panLocked) return;

            stopGlide();
            gsap.killTweensOf(world);
            readPan();

            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

            if (pointers.size === 1) {
                moved = 0;
                startPanFrom(pointers.get(event.pointerId));
            } else if (pointers.size === 2) {
                startPinch();
            }

        }, { passive: true });

        viewport.addEventListener("pointermove", function (event) {

            if (!pointers.has(event.pointerId) || panLocked) return;

            const prev = pointers.get(event.pointerId);
            moved += Math.abs(event.clientX - prev.x) + Math.abs(event.clientY - prev.y);
            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

            if (mode === "pinch" && pointers.size >= 2) {

                const pts = Array.from(pointers.values());
                const c = centre();
                const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
                const midX = (pts[0].x + pts[1].x) / 2 - c.x;
                const midY = (pts[0].y + pts[1].y) / 2 - c.y;

                currentZoom = Math.min(
                    MAX_ZOOM,
                    Math.max(getMinimumZoom(), pinch.zoom * dist / pinch.dist)
                );

                // keep the same spot of the map under the fingers
                panX = midX - pinch.worldX * currentZoom;
                panY = midY - pinch.worldY * currentZoom;
                clampPan();
                schedule();

            } else if (mode === "pan") {

                const p = pointers.get(event.pointerId);
                panX = startPan.panX + (p.x - startPan.x);
                panY = startPan.panY + (p.y - startPan.y);
                clampPan();

                const now = performance.now();
                const dt = Math.max(1, now - lastPoint.t);
                // smoothed finger speed, for the glide after release
                velocity.x = 0.8 * ((p.x - lastPoint.x) / dt) + 0.2 * velocity.x;
                velocity.y = 0.8 * ((p.y - lastPoint.y) / dt) + 0.2 * velocity.y;
                lastPoint = { x: p.x, y: p.y, t: now };
                lastMoveAt = now;

                schedule();
            }

            if (moved > 8) {
                viewport.classList.add("is-dragging");
            }

        }, { passive: true });

        function release(event) {

            if (!pointers.has(event.pointerId)) return;

            pointers.delete(event.pointerId);

            if (pointers.size === 1) {
                // one finger left after a pinch: carry on panning from here
                readPanFromState();
                startPanFrom(Array.from(pointers.values())[0]);
                return;
            }

            if (pointers.size > 0) return;

            viewport.classList.remove("is-dragging");

            const wasPan = mode === "pan";
            mode = null;

            // flick: let the map glide and slow down
            if (wasPan && performance.now() - lastMoveAt < 80) {

                let vx = velocity.x;
                let vy = velocity.y;
                let last = performance.now();

                if (Math.hypot(vx, vy) > 0.15) {

                    const glide = function (now) {
                        const dt = Math.min(32, now - last);
                        last = now;
                        panX += vx * dt;
                        panY += vy * dt;
                        const beforeX = panX;
                        const beforeY = panY;
                        clampPan();
                        if (panX !== beforeX) vx = 0;
                        if (panY !== beforeY) vy = 0;
                        const decay = Math.pow(0.94, dt / 16);
                        vx *= decay;
                        vy *= decay;
                        gsap.set(world, { x: panX, y: panY });
                        glideFrame = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(glide) : 0;
                    };

                    glideFrame = requestAnimationFrame(glide);
                }
            }
        }

        function readPanFromState() {
            // the values were set by this controller, so they are current
            clampPan();
        }

        viewport.addEventListener("pointerup", release, { passive: true });
        viewport.addEventListener("pointercancel", release, { passive: true });

        // A drag or pinch must not also count as a tap on a sign
        viewport.addEventListener("click", function (event) {
            if (moved > 10) {
                event.preventDefault();
                event.stopPropagation();
                moved = 0;
            }
        }, true);

        // Stop the browser's own page zoom and scroll gestures on the map
        ["gesturestart", "gesturechange"].forEach(function (name) {
            viewport.addEventListener(name, function (event) {
                event.preventDefault();
            }, { passive: false });
        });

        // Start in the middle
        panX = 0;
        panY = 0;
        clampPan();
        renderPan();
    }


    /* ==================================================
       DESKTOP SCROLL (computers only)
       The wheel, trackpad and arrow / page keys move the
       map up and down, eased.
    ================================================== */

    let scrollTargetY = 0;

    function scrollMapBy(delta) {

        if (panLocked) {
            return;
        }

        const b = getWorldBounds();

        // Start from where the map is now if no scroll is under way
        if (!hasGSAP || !gsap.isTweening(world)) {
            scrollTargetY = hasGSAP ? gsap.getProperty(world, "y") : panY;
        }

        scrollTargetY = Math.min(b.maxY, Math.max(b.minY, scrollTargetY - delta));
        panY = scrollTargetY;

        if (!hasGSAP) {
            return;
        }

        gsap.to(world, {
            y: scrollTargetY,
            duration: reducedMotion ? 0 : 0.6,
            ease: "power3.out",
            overwrite: "auto"
        });
    }

    if (scrollMap) {

        document.addEventListener("keydown", function (event) {

            const typing = event.target.closest && event.target.closest("input, textarea, select, [contenteditable]");
            const dialogOpen = document.querySelector(".intro:not([hidden])");

            if (typing || dialogOpen || event.altKey || event.ctrlKey || event.metaKey) {
                return;
            }

            const step = { ArrowDown: 120, ArrowUp: -120, PageDown: viewport.clientHeight * 0.8, PageUp: -viewport.clientHeight * 0.8, " ": viewport.clientHeight * 0.8, End: 99999, Home: -99999 }[event.key];

            if (step !== undefined) {
                event.preventDefault();
                scrollMapBy(event.shiftKey && event.key === " " ? -step : step);
            }
        });

    }


    /* ==================================================
       ZOOM IN
    ================================================== */

    if (zoomInButton) {

        zoomInButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                event.stopPropagation();


                currentZoom +=
                    0.12;


                if (
                    currentZoom >
                    MAX_ZOOM
                ) {

                    currentZoom =
                        MAX_ZOOM;

                }


                applyZoom(
                    true
                );

            }
        );

    }


    /* ==================================================
       ZOOM OUT
    ================================================== */

    if (zoomOutButton) {

        zoomOutButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                event.stopPropagation();


                const minimumZoom =
                    getMinimumZoom();


                currentZoom -=
                    0.15;


                if (
                    currentZoom <
                    minimumZoom
                ) {

                    currentZoom =
                        minimumZoom;

                }


                applyZoom(
                    true
                );

            }
        );

    }


    /* ==================================================
       MOUSE WHEEL ZOOM
    ================================================== */

    viewport.addEventListener(
        "wheel",
        function (event) {

            event.preventDefault();


            if (scrollMap) {
                scrollMapBy(event.deltaMode === 1 ? event.deltaY * 16 : event.deltaMode === 2 ? event.deltaY * viewport.clientHeight : event.deltaY);
                return;
            }


            if (
                event.deltaY < 0
            ) {

                currentZoom +=
                    0.08;


                if (
                    currentZoom >
                    MAX_ZOOM
                ) {

                    currentZoom =
                        MAX_ZOOM;

                }

            } else {

                const minimumZoom =
                    getMinimumZoom();


                currentZoom -=
                    0.08;


                if (
                    currentZoom <
                    minimumZoom
                ) {

                    currentZoom =
                        minimumZoom;

                }

            }


            applyZoom(
                true
            );

        },
        {
            passive: false
        }
    );


    /* ==================================================
       WINDOW RESIZE
    ================================================== */

    window.addEventListener(
        "resize",
        function () {

            keepZoomValid();

            applyZoom(
                false
            );

            createDraggable();

        }
    );


    /* ==================================================
       NAVIGATION SIGN HOVER
    ================================================== */

    if (
        desktopPointer &&
        hasGSAP
    ) {

        navigationSigns.forEach(
            function (sign) {

                sign.addEventListener(
                    "mouseenter",
                    function () {

                        gsap.to(
                            sign,
                            {

                                y:
                                    -8,

                                duration:
                                    0.3,

                                ease:
                                    "power3.out"

                            }
                        );

                    }
                );


                sign.addEventListener(
                    "mouseleave",
                    function () {

                        gsap.to(
                            sign,
                            {

                                y:
                                    0,

                                duration:
                                    0.3,

                                ease:
                                    "power3.out"

                            }
                        );

                    }
                );

            }
        );

    }


    /* ==================================================
       INTRO ANIMATION
    ================================================== */

    if (
        !reducedMotion &&
        hasGSAP
    ) {

        const intro =
            gsap.timeline();


        intro

            .from(
                ".top-header",
                {

                    opacity:
                        0,

                    y:
                        -30,

                    duration:
                        0.7,

                    ease:
                        "power3.out"

                }
            )

            .from(
                ".shelter-background",
                {

                    opacity:
                        0,

                    scale:
                        1.08,

                    duration:
                        1.4,

                    ease:
                        "power3.out"

                },
                "-=0.35"
            )

            .from(
                ".central-logo",
                {

                    opacity:
                        0,

                    scale:
                        0.7,

                    duration:
                        1,

                    ease:
                        "back.out(1.5)"

                },
                "-=0.8"
            )

            .from(
                ".world-icon",
                {

                    opacity:
                        0,

                    scale:
                        0.6,

                    duration:
                        0.65,

                    stagger:
                        0.1,

                    ease:
                        "back.out(1.5)"

                },
                "-=0.55"
            )

            // The About us badge pops in last, like one more sign
            .from(
                ".about-trigger",
                {

                    opacity:
                        0,

                    scale:
                        0.6,

                    duration:
                        0.65,

                    ease:
                        "back.out(1.5)"

                },
                "-=0.45"
            )

            .from(
                ".map-label, .map-coordinate",
                {

                    opacity:
                        0,

                    duration:
                        0.5,

                    stagger:
                        0.08,

                    ease:
                        "power2.out"

                },
                "-=0.4"
            );

    }


    /* ==================================================
       FLOATING SIGNS
    ================================================== */

    if (
        !reducedMotion &&
        hasGSAP
    ) {

        navigationSigns.forEach(
            function (
                sign,
                index
            ) {

                gsap.to(
                    sign,
                    {

                        y:
                            gsap.utils.random(
                                -7,
                                7
                            ),

                        rotation:
                            gsap.utils.random(
                                -0.7,
                                0.7
                            ),

                        duration:
                            gsap.utils.random(
                                2.8,
                                4
                            ),

                        delay:
                            index * 0.12,

                        repeat:
                            -1,

                        yoyo:
                            true,

                        ease:
                            "sine.inOut"

                    }
                );

            }
        );

    }


    /* ==================================================
       CENTRAL LOGO FLOAT
    ================================================== */

    if (
        !reducedMotion &&
        hasGSAP
    ) {

        // The About us speech bubble floats with the logo,
        // so its tail stays on the mouth
        gsap.to(
            ".central-logo, .about-trigger",
            {

                y:
                    -10,

                duration:
                    3.5,

                repeat:
                    -1,

                yoyo:
                    true,

                ease:
                    "sine.inOut"

            }
        );

    }


    /* ==================================================
       ORBIT ANIMATION
    ================================================== */

    if (
        !reducedMotion &&
        hasGSAP
    ) {

        gsap.to(
            ".orbit-one",
            {

                rotation:
                    360,

                duration:
                    25,

                repeat:
                    -1,

                ease:
                    "none"

            }
        );


        gsap.to(
            ".orbit-two",
            {

                rotation:
                    -360,

                duration:
                    38,

                repeat:
                    -1,

                ease:
                    "none"

            }
        );

    }


    /* ==================================================
       BACKGROUND PARALLAX
    ================================================== */

    if (
        desktopPointer &&
        !reducedMotion &&
        hasGSAP
    ) {

        window.addEventListener(
            "mousemove",
            function (event) {

                const mouseX =
                    (
                        event.clientX /
                        window.innerWidth
                    ) - 0.5;


                const mouseY =
                    (
                        event.clientY /
                        window.innerHeight
                    ) - 0.5;


                gsap.to(
                    ".shelter-background",
                    {

                        x:
                            mouseX * -14,

                        y:
                            mouseY * -10,

                        duration:
                            1.4,

                        ease:
                            "power3.out"

                    }
                );

            }
        );

    }


    /* ==================================================
       NAVIGATION ROUTES
    ================================================== */

    const linkDictionary = {

        "icon-donate":
            "donate.html",

        "icon-adopt":
            "adopt.html",

        "icon-foster":
            "foster.html",

        "icon-volunteer":
            "volunteer.html",

        "icon-contact":
            "contact.html",

        "icon-reviews":
            "reviews.html"

    };


    /* ==================================================
       WALKING GUIDE
       A volunteer walks one of the rescue dogs on a lead
       from the central logo over to the sign that was
       clicked, then opens that page.
       Everything lives inside #world, so the pair stays
       on the map while it is zoomed or dragged.
    ================================================== */

    const INK = "#231f19";

    const WALKER_SVG =
        '<svg viewBox="0 0 200 150" aria-hidden="true" focusable="false">' +

            '<ellipse class="w-shadow" cx="104" cy="145" rx="88" ry="5"/>' +

            /* ---------- lead (runs behind the dog to its collar) ---------- */
            '<path d="M74 78 Q124 94 176 95" fill="none" stroke="#2f5f86" stroke-width="2.4" stroke-linecap="round"/>' +

            /* ---------- dog ---------- */
            '<g class="w-dog">' +

                /* tail */
                '<g class="w-tail">' +
                    '<path d="M122 99 C112 96 106 90 104 80" fill="none" stroke="' + INK + '" stroke-width="10" stroke-linecap="round"/>' +
                    '<path d="M122 99 C112 96 106 90 104 80" fill="none" stroke="#d4954a" stroke-width="6" stroke-linecap="round"/>' +
                '</g>' +

                /* far legs */
                dogLeg(134, "#b97a35", "w-dleg-a") +
                dogLeg(170, "#b97a35", "w-dleg-b") +

                /* body */
                '<path d="M118 100 C118 88 132 86 150 86 C166 86 178 88 178 100 C178 112 166 116 150 116 C132 116 118 112 118 100 Z" fill="#d99b50" stroke="' + INK + '" stroke-width="2.6"/>' +
                '<path d="M128 108 C140 113 160 113 170 108" fill="none" stroke="#f0c48a" stroke-width="4" stroke-linecap="round" opacity=".7"/>' +

                /* near legs */
                dogLeg(128, "#d99b50", "w-dleg-b") +
                dogLeg(164, "#d99b50", "w-dleg-a") +

                /* head */
                '<path d="M168 92 C166 80 172 70 182 70 C192 70 197 78 196 86 L198 87 C203 88 205 92 203 96 C201 99 196 100 190 99 C184 99 178 98 174 96 Z" fill="#d99b50" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
                '<circle cx="203" cy="92" r="2.8" fill="' + INK + '"/>' +
                '<circle cx="187" cy="80" r="1.9" fill="' + INK + '"/>' +
                '<path d="M175 73 C168 76 166 86 170 94 C174 92 178 84 178 76 Z" fill="#a96b2c" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +

                /* collar */
                '<path d="M171 90 C174 96 178 99 182 100" fill="none" stroke="#c2412d" stroke-width="4" stroke-linecap="round"/>' +
                '<circle cx="180" cy="102" r="2.4" fill="#e7c158" stroke="' + INK + '" stroke-width="1.2"/>' +

            '</g>' +

            /* ---------- volunteer ---------- */
            '<g class="w-body">' +

                /* far leg */
                '<g class="w-leg-b">' + personLeg("#2d4766", "#5a3a22") + '</g>' +

                /* far arm */
                '<g class="w-arm-b">' +
                    '<path d="M52 56 L50 82" stroke="' + INK + '" stroke-width="11" stroke-linecap="round"/>' +
                    '<path d="M52 56 L50 82" stroke="#d9a27c" stroke-width="7" stroke-linecap="round"/>' +
                    '<path d="M52 56 L51 66" stroke="#2f6640" stroke-width="10" stroke-linecap="round"/>' +
                '</g>' +

                /* near leg */
                '<g class="w-leg-a">' + personLeg("#3c5f88", "#6b4426") + '</g>' +

                /* torso */
                '<path d="M38 60 C38 50 44 46 52 46 C60 46 66 50 66 60 L66 92 C66 96 63 98 59 98 L45 98 C41 98 38 96 38 92 Z" fill="#3e7a4a" stroke="' + INK + '" stroke-width="2.6"/>' +
                '<path d="M46 47 C49 51 55 51 58 47" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>' +

                /* head */
                '<path d="M50 40 L50 47 L58 47 L58 40 Z" fill="#e9b58f" stroke="' + INK + '" stroke-width="2.2"/>' +
                '<circle cx="55" cy="28" r="13" fill="#e9b58f" stroke="' + INK + '" stroke-width="2.6"/>' +
                '<path d="M42 30 C40 16 50 12 58 13 C66 14 69 20 68 25 C62 22 55 22 50 26 C48 30 47 33 46 37 Z" fill="#3b2a1e" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
                '<path d="M43 30 C37 34 36 42 40 46 C43 42 45 37 45 32 Z" fill="#3b2a1e" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' +
                '<path d="M52 33 C54 40 60 42 66 37 C67 34 67 32 66 31 C62 34 57 34 52 33 Z" fill="#4a3424"/>' +
                '<circle cx="62" cy="26" r="3.6" fill="none" stroke="' + INK + '" stroke-width="1.6"/>' +
                '<circle cx="62.5" cy="26" r="1.2" fill="' + INK + '"/>' +
                '<path d="M58.4 26 L52 25" stroke="' + INK + '" stroke-width="1.4"/>' +

                /* near arm, holding the lead */
                '<g class="w-arm-hold">' +
                    '<path d="M54 56 L60 70 L74 78" fill="none" stroke="' + INK + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>' +
                    '<path d="M54 56 L60 70 L74 78" fill="none" stroke="#e9b58f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
                    '<path d="M54 56 L58 66" stroke="#3e7a4a" stroke-width="10" stroke-linecap="round"/>' +
                    '<circle cx="75" cy="78" r="4.2" fill="#e9b58f" stroke="' + INK + '" stroke-width="1.8"/>' +
                '</g>' +

            '</g>' +

        '</svg>';


    function personLeg(jeans, shoe) {

        return (
            '<path d="M52 92 L52 134" stroke="' + INK + '" stroke-width="15" stroke-linecap="round"/>' +
            '<path d="M52 92 L52 134" stroke="' + jeans + '" stroke-width="10" stroke-linecap="round"/>' +
            '<path d="M45 138 C45 133 49 132 53 132 C59 132 64 135 64 139 C64 141 62 142 59 142 L47 142 C45.5 142 45 140 45 138 Z" fill="' + shoe + '" stroke="' + INK + '" stroke-width="2"/>'
        );

    }


    function dogLeg(x, fur, phase) {

        return (
            '<g class="' + phase + '" style="transform-origin:' + x + 'px 104px">' +
                '<path d="M' + x + ' 104 L' + x + ' 138" stroke="' + INK + '" stroke-width="10" stroke-linecap="round"/>' +
                '<path d="M' + x + ' 104 L' + x + ' 138" stroke="' + fur + '" stroke-width="6.5" stroke-linecap="round"/>' +
                '<ellipse cx="' + (x + 2) + '" cy="140" rx="5" ry="3" fill="' + fur + '" stroke="' + INK + '" stroke-width="1.8"/>' +
            '</g>'
        );

    }


    const WALKER_W = 240;
    const WALKER_H = 180;
    const WALK_SPEED = 300;     // world pixels per second
    const MAX_WALK = 720;       // longest stroll, in world pixels
    const MIN_WALK = 260;

    const statusBar = document.querySelector(".world-status");
    const statusText = statusBar ? statusBar.querySelector("[data-i18n]") : null;

    let guideBusy = false;


    function currentLang() {

        const lang = document.documentElement.lang;

        return translations[lang] ? lang : "en";

    }


    function setStatus(key, walking) {

        if (!statusBar || !statusText) {
            return;
        }

        if (scrollMap && key === "status-hint") {
            key = "status-hint-scroll";
        }

        statusText.setAttribute("data-i18n", key);
        statusText.innerHTML = translations[currentLang()][key];
        statusBar.classList.toggle("is-walking", walking);

    }


    function navigateWithGuide(icon, targetUrl) {

        if (guideBusy) {
            return;
        }

        guideBusy = true;

        /* ---------- where to walk, in world pixels ---------- */

        const logo = document.getElementById("centralLogo");

        const logoX = logo ? logo.offsetLeft + logo.offsetWidth / 2 : WORLD_WIDTH / 2;
        const logoY = logo ? logo.offsetTop + logo.offsetHeight / 2 : WORLD_HEIGHT / 2;

        const signLeft = icon.offsetLeft;
        const signRight = icon.offsetLeft + icon.offsetWidth;
        const signCentreX = signLeft + icon.offsetWidth / 2;
        const comingFromRight = logoX > signCentreX;

        // The pair stops beside the sign, on the side they came from,
        // with the dog's nose at the sign's edge
        const endX = comingFromRight
            ? signRight + WALKER_W / 2 - 18
            : signLeft - WALKER_W / 2 + 18;

        const endY = icon.offsetTop + icon.offsetHeight + 10;

        const dx = endX - logoX;
        const dy = endY - logoY;
        const fullDistance = Math.hypot(dx, dy) || 1;
        const ux = dx / fullDistance;
        const uy = dy / fullDistance;

        // Leave from the edge of the logo, but never stroll too far or too little
        const walkDistance =
            Math.min(MAX_WALK, Math.max(MIN_WALK, fullDistance - 200));

        const startX = endX - ux * walkDistance;
        const startY = endY - uy * walkDistance;

        /* ---------- build the pair ---------- */

        const walker = document.createElement("div");
        walker.className = "walker is-walking" + (comingFromRight ? " is-left" : "");
        walker.id = "walkingGuide";
        walker.innerHTML = '<div class="walker-flip">' + WALKER_SVG + "</div>";
        world.appendChild(walker);

        icon.classList.add("is-target");
        setCursorAway(true);
        setStatus("status-walking", true);

        if (draggable) {
            draggable.disable();
        }

        panLocked = true;

        /* ---------- walk ---------- */

        const duration =
            Math.min(2.6, Math.max(1.2, walkDistance / WALK_SPEED));

        gsap.set(walker, {
            x: startX - WALKER_W / 2,
            y: startY - WALKER_H,
            opacity: 0
        });

        gsap.timeline({
            onComplete: function () {

                walker.classList.remove("is-walking");
                walker.classList.add("is-arrived");

                setTimeout(function () {
                    window.location.href = targetUrl;
                }, 520);

            }
        })
            .to(walker, { opacity: 1, duration: 0.25, ease: "power1.out" })
            .to(walker, {
                x: endX - WALKER_W / 2,
                y: endY - WALKER_H,
                duration: duration,
                ease: "power1.inOut"
            }, 0);

    }


    /* Coming back with the browser's Back button restores
       the page from memory: tidy up the finished walk. */

    window.addEventListener("pageshow", function (event) {

        if (!event.persisted) {
            return;
        }

        const old = document.getElementById("walkingGuide");

        if (old) {
            old.remove();
        }

        document.querySelectorAll(".world-icon.is-target").forEach(function (sign) {
            sign.classList.remove("is-target");
        });

        if (draggable) {
            draggable.enable();
        }

        panLocked = false;

        setStatus("status-hint", false);
        guideBusy = false;
        setCursorAway(false);

    });


    /* ==================================================
       NAVIGATION CLICK EVENTS
    ================================================== */

    navigationSigns.forEach(function (sign) {

        sign.addEventListener("click", function (event) {

            event.preventDefault();
            event.stopPropagation();

            let targetUrl = sign.getAttribute("href");

            for (const className in linkDictionary) {
                if (sign.classList.contains(className)) {
                    targetUrl = linkDictionary[className];
                    break;
                }
            }

            if (!targetUrl) {
                return;
            }

            if (reducedMotion || !hasGSAP) {
                window.location.href = targetUrl;
                return;
            }

            navigateWithGuide(sign, targetUrl);

        });

    });


    /* ==================================================
       INTRO
       Shown once per visit, the first time the
       sanctuary opens.
    ================================================== */

    const welcomeOverlay = document.getElementById("welcomeOverlay");
    const welcomeClose = document.getElementById("welcomeClose");

    if (welcomeOverlay && welcomeClose) {

        // Show on every entry to the site and on reload. Skip only when
        // the visitor has just come back from one of the inner pages
        // (they set "slaFromInner" as they are left; see js/site.js).
        let introSeen = false;

        try {
            introSeen = sessionStorage.getItem("slaFromInner") === "1";
            sessionStorage.removeItem("slaFromInner");
            sessionStorage.removeItem("slaIntroSeen");
        } catch (error) {
            introSeen = false;
        }

        function openWelcome() {

            welcomeOverlay.hidden = false;

            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    welcomeOverlay.classList.add("show");
                    welcomeClose.focus({ preventScroll: true });
                });
            });

        }

        function closeWelcome() {

            if (welcomeOverlay.hidden) {
                return;
            }

            welcomeOverlay.classList.remove("show");

            setTimeout(function () {
                welcomeOverlay.hidden = true;
            }, reducedMotion ? 0 : 450);

        }

        if (!introSeen) {
            setTimeout(openWelcome, reducedMotion ? 0 : 900);
        }

        welcomeClose.addEventListener("click", closeWelcome);

        welcomeOverlay.addEventListener("click", function (event) {
            if (event.target === welcomeOverlay) {
                closeWelcome();
            }
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                closeWelcome();
            }
        });

    }

    /* ==================================================
       ABOUT US WINDOW
       Opened from the badge beside the central logo.
    ================================================== */

    const aboutOverlay = document.getElementById("aboutOverlay");
    const aboutOpen = document.getElementById("aboutOpen");

    if (aboutOverlay && aboutOpen) {

        const aboutClose = document.getElementById("aboutClose");
        const aboutBack = document.getElementById("aboutBack");
        const aboutBody = aboutOverlay.querySelector(".about-body");

        function openAbout() {
            aboutOverlay.hidden = false;
            if (aboutBody) {
                aboutBody.scrollTop = 0;
            }
            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    aboutOverlay.classList.add("show");
                    aboutClose.focus({ preventScroll: true });
                });
            });
        }

        function closeAbout() {
            if (aboutOverlay.hidden) {
                return;
            }
            aboutOverlay.classList.remove("show");
            setTimeout(function () {
                aboutOverlay.hidden = true;
                aboutOpen.focus({ preventScroll: true });
            }, reducedMotion ? 0 : 450);
        }

        aboutOpen.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();
            openAbout();
        });

        aboutClose.addEventListener("click", closeAbout);
        aboutBack.addEventListener("click", closeAbout);

        aboutOverlay.addEventListener("click", function (event) {
            if (event.target === aboutOverlay) {
                closeAbout();
            }
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                closeAbout();
            }
        });

    }


});
