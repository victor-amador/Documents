const ga4IdMeta = document.querySelector('meta[name="ga4-id"]');
const pixelIdMeta = document.querySelector('meta[name="meta-pixel-id"]');
const valueMeta = document.querySelector('meta[name="purchase-value"]');
const currencyMeta = document.querySelector('meta[name="purchase-currency"]');

const orderBox = document.getElementById("orderBox");
const orderIdElement = document.getElementById("orderId");

const ga4Id = ga4IdMeta ? ga4IdMeta.content.trim() : "";
const pixelId = pixelIdMeta ? pixelIdMeta.content.trim() : "";
const purchaseValue = valueMeta ? Number(valueMeta.content) || 47 : 47;
const purchaseCurrency = currencyMeta ? currencyMeta.content.trim() || "BRL" : "BRL";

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

function getOrderId() {
    const params = new URLSearchParams(window.location.search);
    const possibleKeys = [
        "order_id",
        "transaction_id",
        "tid",
        "pedido",
        "id",
        "kiwify_transaction",
    ];

    for (const key of possibleKeys) {
        const value = params.get(key);
        if (value) return value;
    }

    return "";
}

function trackPurchaseOnce() {
    const orderId = getOrderId();
    const storageKey = `reset21-purchase-tracked-${orderId || "generic"}`;

    if (sessionStorage.getItem(storageKey)) return;

    const payload = {
        transaction_id: orderId || `manual-${Date.now()}`,
        value: purchaseValue,
        currency: purchaseCurrency,
        item_name: "Reset21 - Metodo de 21 dias",
    };

    if (window.gtag) {
        window.gtag("event", "purchase", payload);
    }

    if (window.fbq) {
        window.fbq("track", "Purchase", {
            value: purchaseValue,
            currency: purchaseCurrency,
            content_name: "Reset21 - Metodo de 21 dias",
        });
    }

    sessionStorage.setItem(storageKey, "1");

    if (orderId && orderBox && orderIdElement) {
        orderIdElement.textContent = orderId;
        orderBox.hidden = false;
    }
}

initGA4();
initMetaPixel();
setTimeout(trackPurchaseOnce, 350);
