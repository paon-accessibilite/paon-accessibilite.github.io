const VISITS_SITE = 'https://paon.goatcounter.com';

async function startVisitCounter() {
    if (!VISITS_SITE || location.hostname !== 'paon-accessibilite.github.io') return;
    const footer = document.querySelector('footer .footer');
    if (!footer) return;

    // Un chemin commun permet de compter les visites du site pendant la session,
    // sans ajouter une visite à chaque changement de page.
    const path = '/visites';
    window.goatcounter = { path, title: 'Visites du site PAON', no_events: true };
    const tracker = document.createElement('script');
    tracker.src = 'https://gc.zgo.at/count.js';
    tracker.async = true;
    tracker.dataset.goatcounter = `${VISITS_SITE}/count`;
    document.head.append(tracker);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(
            `${VISITS_SITE}/counter/${encodeURIComponent(path)}.json`,
            { signal: controller.signal }
        );
        if (!response.ok) return;
        const data = await response.json();
        if (typeof data.count !== 'string' && typeof data.count !== 'number') return;
        const counter = document.createElement('small');
        counter.className = 'visit-counter';
        counter.textContent = `${data.count} visites`;
        counter.title = 'Visites du site depuis l’activation du compteur. Actualisation différée de quelques heures.';
        footer.append(counter);
    } catch {
        // Le pied de page reste utilisable lorsque le service est indisponible.
    } finally {
        clearTimeout(timeout);
    }
}

startVisitCounter();
