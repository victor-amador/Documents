const countdownElement = document.getElementById("countdown");
const fadeInElements = document.querySelectorAll(".fade-in");
const ctaButtons = document.querySelectorAll(".js-cta");

const offerDurationMinutes = 17;
const storageKey = "reset21-offer-deadline";
const checkoutUrlMeta = document.querySelector('meta[name="reset21-checkout-url"]');
const thankYouUrlMeta = document.querySelector('meta[name="reset21-thank-you-url"]');
const checkoutOpenModeMeta = document.querySelector('meta[name="checkout-open-mode"]');
const ga4IdMeta = document.querySelector('meta[name="ga4-id"]');
const pixelIdMeta = document.querySelector('meta[name="meta-pixel-id"]');

const checkoutUrl = checkoutUrlMeta ? checkoutUrlMeta.content.trim() : "";
const thankYouUrl = thankYouUrlMeta ? thankYouUrlMeta.content.trim() : "";
const checkoutOpenMode = checkoutOpenModeMeta
    ? checkoutOpenModeMeta.content.trim().toLowerCase()
    : "same-tab";
const ga4Id = ga4IdMeta ? ga4IdMeta.content.trim() : "";
const pixelId = pixelIdMeta ? pixelIdMeta.content.trim() : "";

function injectScript(src) {
    const script = document.createElement("script");
    script.async = true;
    script.src = src;
    document.head.appendChild(script);
}

function initGA4() {
    if (!ga4Id) return;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() {
        window.dataLayer.push(arguments);
    };

    injectScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`);
    window.gtag("js", new Date());
    window.gtag("config", ga4Id, { anonymize_ip: true });
}

function initMetaPixel() {
    if (!pixelId) return;

    if (!window.fbq) {
        window.fbq = function fbq() {
            window.fbq.callMethod
                ? window.fbq.callMethod.apply(window.fbq, arguments)
                : window.fbq.queue.push(arguments);
        };
        window.fbq.queue = [];
        window.fbq.loaded = true;
        window.fbq.version = "2.0";
    }

    injectScript("https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", pixelId);
    window.fbq("track", "PageView");
}

function trackCTA(location) {
    if (window.gtag) {
        window.gtag("event", "click_cta", {
            cta_location: location,
            checkout_url: checkoutUrl || "nao_configurado",
        });
    }

    if (window.fbq) {
        window.fbq("trackCustom", "ClickCTA", {
            cta_location: location,
        });
    }
}

function trackBeginCheckout(location) {
    if (window.gtag) {
        window.gtag("event", "begin_checkout", {
            currency: "BRL",
            value: 47,
            cta_location: location,
        });
    }

    if (window.fbq) {
        window.fbq("track", "InitiateCheckout", {
            currency: "BRL",
            value: 47,
            cta_location: location,
        });
    }
}

function buildCheckoutUrl(baseUrl) {
    if (!baseUrl) return "";

    try {
        const finalUrl = new URL(baseUrl);
        const pageParams = new URLSearchParams(window.location.search);
        const allowedParams = [
            "utm_source",
            "utm_medium",
            "utm_campaign",
            "utm_content",
            "utm_term",
            "fbclid",
            "gclid",
        ];

        allowedParams.forEach((key) => {
            const value = pageParams.get(key);
            if (value && !finalUrl.searchParams.get(key)) {
                finalUrl.searchParams.set(key, value);
            }
        });

        if (!finalUrl.searchParams.get("src")) {
            finalUrl.searchParams.set("src", "lp_reset21");
        }

        if (thankYouUrl && !finalUrl.searchParams.get("thank_you_url")) {
            finalUrl.searchParams.set("thank_you_url", thankYouUrl);
        }

        return finalUrl.toString();
    } catch (error) {
        return baseUrl;
    }
}

function initCheckoutCTA() {
    if (!ctaButtons.length) return;

    const finalCheckoutUrl = buildCheckoutUrl(checkoutUrl);

    ctaButtons.forEach((button) => {
        if (finalCheckoutUrl) {
            button.setAttribute("href", finalCheckoutUrl);

            if (checkoutOpenMode === "new-tab") {
                button.setAttribute("target", "_blank");
                button.setAttribute("rel", "noopener noreferrer");
            }
        }

        button.addEventListener("click", (event) => {
            const location = button.dataset.ctaLocation || "desconhecido";
            trackCTA(location);
            trackBeginCheckout(location);

            if (!finalCheckoutUrl) {
                event.preventDefault();
                window.alert("Configure seu link de checkout na meta 'reset21-checkout-url' para ativar as vendas.");
            }
        });
    });
}

function getOrCreateDeadline() {
    const now = Date.now();
    const storedDeadline = Number(localStorage.getItem(storageKey));

    if (!storedDeadline || storedDeadline <= now) {
        const newDeadline = now + offerDurationMinutes * 60 * 1000;
        localStorage.setItem(storageKey, String(newDeadline));
        return newDeadline;
    }

    return storedDeadline;
}

function formatTime(msLeft) {
    const totalSeconds = Math.max(0, Math.floor(msLeft / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function initCountdown() {
    if (!countdownElement) return;

    let deadline = getOrCreateDeadline();

    const updateCountdown = () => {
        const now = Date.now();
        const msLeft = deadline - now;

        if (msLeft <= 0) {
            countdownElement.textContent = "00:00";
            deadline = now + offerDurationMinutes * 60 * 1000;
            localStorage.setItem(storageKey, String(deadline));
            return;
        }

        countdownElement.textContent = `Encerra em ${formatTime(msLeft)}`;
    };

    updateCountdown();
    setInterval(updateCountdown, 1000);
}

function initFadeIn() {
    if (!fadeInElements.length) return;

    const observer = new IntersectionObserver(
        (entries, currentObserver) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    currentObserver.unobserve(entry.target);
                }
            });
        },
        {
            threshold: 0.15,
            rootMargin: "0px 0px -40px 0px",
        }
    );

    fadeInElements.forEach((element) => observer.observe(element));
}

initCountdown();
initFadeIn();
initGA4();
initMetaPixel();
initCheckoutCTA();
