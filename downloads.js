// Publier les fichiers dans les Releases publiques de PAON suffit à les afficher.
const RELEASES_URL = 'https://api.github.com/repos/frdefaye-blip/paon/releases?per_page=100';
const RELEASES_PAGE = 'https://github.com/frdefaye-blip/paon/releases';
const applicationNames = {
    mathgiciens: /^mathgiciens[-_]/i,
    'assistant-falc': /^assistant-falc[-_]/i,
    tada: /^tada[-_]/i,
    padaf: /^(padaf|adapdf)[-_]/i,
    adavocal: /^adavocal[-_]/i,
    geomada: /^g[eé]omada[-_]/i,
    'ordi-academie': /^ordi-academie[-_]/i,
    clavier: /^clavier[-_]/i,
    caartable: /^caartable[-_]/i,
    classeur: /^classeur[-_]/i,
    histoires: /^histoires[-_]/i,
    'fusion-pdf': /^fusionpdf[-_]/i,
};
const applicationRepositories = {
    'ordi-academie': 'paon-accessibilite/ordi-academie',
    caartable: 'paon-accessibilite/caartable',
    'fusion-pdf': 'paon-accessibilite/fusion-pdf',
};

function assetPlatform(filename) {
    const name = filename.toLowerCase();
    if (/\.(exe|msi)$/.test(name)) return 'windows';
    if (name.endsWith('.zip') && name.includes('windows')) return 'windows';
    if (name.endsWith('.apk')) return 'android';
    if (name.endsWith('.dmg')) return 'macos';
    if (/\.(deb|appimage)$/.test(name)) return 'linux';
    return null;
}

function assetIsPortable(filename) {
    const name = filename.toLowerCase();
    return name.includes('portable') || (name.endsWith('.zip') && name.includes('windows'));
}

function assetVariant(filename) {
    const name = filename.toLowerCase();
    if (/^(adavocal|assistant-falc)[-_].*[-_]leger[-_]/.test(name)) return 'leger';
    if (name.includes('tablette') || name.includes('tablet')) return 'tablette';
    if (name.includes('telephone') || name.includes('téléphone') || name.includes('phone')) return 'telephone';
    return 'standard';
}

function assetDescription(asset) {
    const name = asset.name.toLowerCase();
    let platform = 'Fichier';
    if (/\.(exe|msi)$/.test(name)) {
        platform = assetIsPortable(name) ? 'Windows · version portable' : 'Windows · installateur';
    } else if (name.endsWith('.zip') && name.includes('windows')) {
        platform = 'Windows · version portable';
    } else if (name.endsWith('.deb')) {
        platform = 'Linux · paquet Debian / Ubuntu';
    } else if (name.endsWith('.appimage')) {
        platform = 'Linux · AppImage';
    } else if (name.endsWith('.apk')) {
        if (name.includes('tablette') || name.includes('tablet')) {
            platform = 'Android · tablette · APK';
        } else if (name.includes('telephone') || name.includes('téléphone') || name.includes('phone')) {
            platform = 'Android · téléphone · APK';
        } else {
            platform = name.includes('debug') ? 'Android · APK de test' : 'Android · APK';
        }
    } else if (name.endsWith('.dmg')) {
        platform = 'macOS · image disque';
    } else if (name.endsWith('.zip')) {
        platform = 'Archive ZIP';
    }
    if (/^adavocal[-_].*[-_]test[0-9]+_.*\.deb$/.test(name)) platform += ' · version d’essai';
    if (assetVariant(name) === 'leger') {
        platform += name.startsWith('assistant-falc-') ? ' allégé · modèle à télécharger' : ' léger · voix Windows';
    }
    if (/^adavocal[-_].*setup\.exe$/.test(name) && assetVariant(name) !== 'leger') platform += ' avec Siwis';
    const size = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(asset.size / 1048576);
    return `${platform} · ${size} Mio`;
}

function assetOrder(asset) {
    const platform = assetPlatform(asset.name);
    if (platform === 'windows') return assetIsPortable(asset.name) ? 1 : 0;
    if (platform === 'android') return 2;
    if (platform === 'linux') return 3;
    return 4;
}

function compareAssets(a, b) {
    return assetOrder(a) - assetOrder(b) || a.name.localeCompare(b.name, 'fr');
}

function renderRelease(release, assets, showAssetRelease = false) {
    const group = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = release.name || release.tag_name;
    group.append(title);
    const date = document.createElement('p');
    date.className = 'release-date';
    date.textContent = `Publié le ${new Date(release.published_at).toLocaleDateString('fr-FR')}`;
    if (!showAssetRelease) group.append(date);
    const list = document.createElement('ul');
    list.className = 'versions';
    for (const asset of [...assets].sort(compareAssets)) {
        const row = document.createElement('li');
        row.className = 'version';
        const info = document.createElement('div');
        info.className = 'download-info';
        const platform = assetPlatform(asset.name);
        if (platform && platform !== 'macos') {
            const logo = document.createElement('img');
            logo.className = 'platform-logo';
            logo.src = `assets/platform-${platform}.svg`;
            logo.alt = '';
            logo.width = 36;
            logo.height = 36;
            info.append(logo);
        }
        const text = document.createElement('div');
        text.className = 'download-text';
        const name = document.createElement('strong');
        name.className = 'download-label';
        name.textContent = assetDescription(asset);
        const description = document.createElement('small');
        description.className = 'asset-name';
        description.textContent = asset.name;
        const count = document.createElement('small');
        count.textContent = formatDownloads(asset.download_count || 0);
        text.append(name, description, count);
        if (showAssetRelease) {
            const version = document.createElement('small');
            version.textContent = `${asset.release.name || asset.release.tag_name} · Publié le ${new Date(asset.release.published_at).toLocaleDateString('fr-FR')}`;
            text.append(version);
        }
        info.append(text);
        const link = document.createElement('a');
        link.className = 'button';
        link.href = asset.browser_download_url;
        link.textContent = 'Télécharger';
        link.setAttribute('aria-label', `Télécharger ${assetDescription(asset)} (${asset.name})`);
        row.append(info, link);
        list.append(row);
    }
    group.append(list);
    return group;
}

function formatDownloads(count) {
    return `${new Intl.NumberFormat('fr-FR').format(count)} téléchargement${count === 1 ? '' : 's'}`;
}

async function fetchAllReleases(url, signal) {
    const releases = [];
    let next = url;
    while (next) {
        const response = await fetch(next, { signal });
        if (!response.ok) throw new Error('Releases indisponibles');
        releases.push(...await response.json());
        const link = response.headers.get('Link') || '';
        next = link.match(/<([^>]+)>; rel="next"/)?.[1] || null;
    }
    return releases;
}

function renderDownloadStatistics(available) {
    const details = document.createElement('details');
    details.dataset.downloadStatistics = '';
    const assets = available.flatMap(item => item.assets);
    const total = assets.reduce((sum, asset) => sum + (asset.download_count || 0), 0);
    const summary = document.createElement('summary');
    summary.textContent = `${formatDownloads(total)} au total · Détail par version et plateforme`;
    details.append(summary);
    const note = document.createElement('p');
    note.textContent = 'Comptages GitHub des fichiers actuellement publiés, toutes versions incluses, depuis leur mise en ligne. Ils incluent les téléchargements effectués directement sur GitHub.';
    details.append(note);
    const platforms = [
        ['windows', 'Windows'], ['android', 'Android'],
        ['linux', 'Linux'], ['macos', 'macOS'], [null, 'Autres'],
    ].filter(([key]) => assets.some(asset => assetPlatform(asset.name) === key));
    const scroll = document.createElement('div');
    scroll.style.overflowX = 'auto';
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', 'Téléchargements par version et plateforme');
    const table = document.createElement('table');
    table.style.width = '100%';
    const caption = document.createElement('caption');
    caption.textContent = 'Téléchargements par version et plateforme';
    table.append(caption);
    const head = table.createTHead().insertRow();
    for (const label of ['Version', ...platforms.map(([, label]) => label), 'Total']) {
        const cell = document.createElement('th');
        cell.scope = 'col';
        cell.textContent = label;
        head.append(cell);
    }
    const body = table.createTBody();
    for (const item of [...available, { release: { name: 'Total' }, assets }]) {
        const row = body.insertRow();
        const label = document.createElement('th');
        label.scope = 'row';
        label.textContent = item.release.name || item.release.tag_name;
        row.append(label);
        for (const key of [...platforms.map(([key]) => key), 'total']) {
            const count = item.assets
                .filter(asset => key === 'total' || assetPlatform(asset.name) === key)
                .reduce((sum, asset) => sum + (asset.download_count || 0), 0);
            const cell = row.insertCell();
            cell.textContent = new Intl.NumberFormat('fr-FR').format(count);
            cell.style.textAlign = 'right';
        }
    }
    scroll.append(table);
    details.append(scroll);
    return details;
}

function appendReleaseNoteText(element, text, releaseUrl) {
    // Release notes are external Markdown. Build only the elements we support.
    const inline = /\[([^\]]+)\]\(([^\s)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|\*([^*]+)\*/g;
    let offset = 0;
    for (const match of text.matchAll(inline)) {
        element.append(text.slice(offset, match.index));
        const [, label, target, bold, code, emphasis] = match;
        if (target) {
            let url;
            try {
                url = new URL(target, releaseUrl);
            } catch {
                // Invalid Markdown links are displayed as text.
            }
            if (url?.protocol === 'https:' || url?.protocol === 'http:') {
                const link = document.createElement('a');
                link.href = url.href;
                link.textContent = label;
                element.append(link);
            } else {
                element.append(label);
            }
        } else {
            const formatted = document.createElement(bold ? 'strong' : code ? 'code' : 'em');
            formatted.textContent = bold || code || emphasis;
            element.append(formatted);
        }
        offset = match.index + match[0].length;
    }
    element.append(text.slice(offset));
}

function appendReleaseNoteBody(container, release) {
    const lines = (release.body || '').trim().split(/\r?\n/);
    let list;
    let technicalSection = false;
    for (const rawLine of lines) {
        const line = rawLine.trim();
        const heading = line.match(/^(#{1,6})\s+(.+)$/);
        const technicalLabel = /^(?:empreintes?|checksums?|sha[- ]?256|fichiers disponibles|fichiers publiés|téléchargements?)\b/i;
        if (heading) technicalSection = technicalLabel.test(heading[2]);
        if (technicalSection || technicalLabel.test(line) || /\b[a-f0-9]{64}\b/i.test(line)) continue;
        if (!line || /^[-*_]{3,}$/.test(line)) {
            list = null;
            continue;
        }
        if (heading && (/^nouveautés\b/i.test(heading[2]) || (heading[1] === '#' && /\d+\.\d+/.test(heading[2])))) continue;

        const item = line.match(/^([-*+]\s+|\d+[.)]\s+)(.+)$/);
        if (item) {
            const type = /^\d/.test(item[1]) ? 'ol' : 'ul';
            if (list?.localName !== type) {
                list = document.createElement(type);
                container.append(list);
            }
            const entry = document.createElement('li');
            appendReleaseNoteText(entry, item[2], release.html_url);
            list.append(entry);
        } else {
            list = null;
            const paragraph = document.createElement('p');
            appendReleaseNoteText(paragraph, heading ? `**${heading[2]}**` : line, release.html_url);
            container.append(paragraph);
        }
    }
}

function renderReleaseNotes(container, available, releasesPage) {
    const byVersion = new Map();
    for (const item of available) {
        const version = item.release.tag_name.match(/\d+(?:\.\d+)+/)?.[0];
        if (!version || item.release.prerelease) continue;
        if (!byVersion.has(version)) byVersion.set(version, []);
        byVersion.get(version).push(item);
    }
    const versionOrder = new Intl.Collator('fr', { numeric: true });
    const versions = [...byVersion].sort(([a], [b]) => versionOrder.compare(b, a)).slice(0, 10);
    if (!versions.length) return;

    const platformNames = { windows: 'Windows', android: 'Android', linux: 'Linux', macos: 'macOS' };
    const versionBlocks = versions.map(([version, items]) => {
        const block = document.createElement('section');
        block.className = 'release-note';
        const title = document.createElement('h3');
        title.textContent = `Version ${version}`;
        block.append(title);
        for (const { release, assets } of items) {
            const platforms = new Set(assets.map(asset => platformNames[assetPlatform(asset.name)]).filter(Boolean));
            const revision = release.tag_name.slice(release.tag_name.indexOf(version) + version.length).match(/-(?:linux-)?(\d+)$/)?.[1];
            const label = [...platforms].join(' · ') || (release.name || release.tag_name);
            const scope = document.createElement(items.length > 1 ? 'h4' : 'p');
            scope.textContent = revision ? `${label} · Révision ${revision}` : label;
            block.append(scope);
            appendReleaseNoteBody(block, release);

            if (release.html_url?.startsWith(`${releasesPage}/tag/`)) {
                const source = document.createElement('p');
                const link = document.createElement('a');
                link.href = release.html_url;
                link.textContent = 'Notes complètes sur GitHub';
                link.setAttribute('aria-label', `Notes complètes sur GitHub pour ${release.name || release.tag_name}`);
                source.append(link);
                block.append(source);
            }
        }
        return block;
    });

    container.replaceChildren(...versionBlocks.slice(0, 2));
    if (versionBlocks.length < 3) return;
    const history = document.createElement('details');
    const summary = document.createElement('summary');
    const show = `Afficher les nouveautés des ${versionBlocks.length} dernières versions`;
    summary.textContent = show;
    history.addEventListener('toggle', () => {
        summary.textContent = history.open ? 'Masquer les versions plus anciennes' : show;
    });
    history.append(summary, ...versionBlocks.slice(2));
    container.append(history);
}

async function loadDownloads(section) {
    const repository = applicationRepositories[section.dataset.downloadApp];
    const releasesUrl = repository ? `https://api.github.com/repos/${repository}/releases?per_page=100` : RELEASES_URL;
    const releasesPage = repository ? `https://github.com/${repository}/releases` : RELEASES_PAGE;
    const status = section.querySelector('[data-download-status]');
    const current = section.querySelector('[data-current-release]');
    const history = section.querySelector('[data-release-history]');
    const previous = section.querySelector('[data-previous-releases]');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
        const releases = await fetchAllReleases(releasesUrl, controller.signal);
        const matcher = applicationNames[section.dataset.downloadApp];
        const available = releases
            .filter(release => !release.draft && (!release.prerelease ||
                (section.dataset.downloadApp === 'adavocal' && /^adavocal-linux-v[0-9.]+-test[0-9]+$/.test(release.tag_name))))
            .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))
            .map(release => ({ release, assets: release.assets.filter(asset =>
                matcher.test(asset.name) && /\.(exe|msi|deb|appimage|apk|dmg|zip)$/i.test(asset.name) &&
                asset.browser_download_url.startsWith(`${releasesPage}/download/`)
            ) }))
            .filter(item => item.assets.length > 0);
        if (!available.length) {
            status.textContent = 'Les fichiers de ce logiciel seront bientôt disponibles ici.';
            return;
        }
        status.textContent = 'Choisissez le fichier adapté à votre système.';
        if (available.some(item => item.assets.some(asset => assetPlatform(asset.name) === 'windows' && /portable/i.test(asset.name)))) {
            status.textContent += ' La version portable Windows s’utilise sans installation.';
        }
        // Chaque plateforme peut avoir son propre numéro de version.
        // Garder le dernier fichier de chaque format disponible au premier plan.
        const seenFormats = new Set();
        const currentGroups = [];
        const olderGroups = [];
        for (const item of available) {
            const latestAssets = [];
            const olderAssets = [];
            for (const asset of item.assets) {
                const name = asset.name.toLowerCase();
                const extension = name.split('.').pop();
                const format = `${assetPlatform(name) || 'archive'}-${extension}-${assetIsPortable(name) ? 'portable' : 'standard'}-${assetVariant(name)}`;
                if (seenFormats.has(format) || (section.dataset.downloadApp === 'tada' && extension === 'appimage')) {
                    olderAssets.push(asset);
                } else {
                    seenFormats.add(format);
                    latestAssets.push(asset);
                }
            }
            const visibleAssets = section.dataset.downloadApp === 'tada'
                ? latestAssets.filter(asset => !/[-_]sources(?:[-_][^.]+)?\.zip$/i.test(asset.name))
                : latestAssets;
            currentGroups.push(...visibleAssets.map(asset => ({ ...asset, release: item.release })));
            if (olderAssets.length) olderGroups.push(renderRelease(item.release, olderAssets));
        }
        current.replaceChildren(renderRelease({ name: 'Versions disponibles' }, currentGroups, true));
        previous.replaceChildren(...olderGroups);
        history.hidden = olderGroups.length === 0;
        section.querySelector('[data-download-statistics]')?.remove();
        history.after(renderDownloadStatistics(available));

        const releaseNotes = document.querySelector('[data-release-notes]');
        if (releaseNotes) renderReleaseNotes(releaseNotes, available, releasesPage);
    } catch {
        status.textContent = 'La liste des téléchargements est momentanément indisponible. Vous pouvez consulter les versions sur GitHub ci-dessous.';
    } finally {
        clearTimeout(timeout);
    }
}

document.querySelectorAll('[data-download-app]').forEach(loadDownloads);
