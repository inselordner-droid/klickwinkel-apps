// Dateien einsammeln (auch Zip), Nebendateien finden, Blob-URLs für die Loader.
import { unzipSync } from 'fflate';
import { endung } from './import-formate.js';

function deutsch(text) {
  const e = new Error(text);
  e.__de = true;
  return e;
}

export const MAX_ENTPACKT = 300 * 1024 * 1024;
export const MAX_EINTRAEGE = 2000;

const BILD_MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.bmp': 'image/bmp', '.tga': 'application/octet-stream',
};
export const BILD_ENDUNGEN = Object.keys(BILD_MIME);

// 1x1-Platzhalterbild (harmlos, lokal), wenn eine Datei fehlt – es wird nie das Netz gefragt.
const PLATZHALTER_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function pfadNormal(p) {
  return String(p).replace(/\\/g, '/').replace(/^(\.\/|\/)+/, '');
}

function ignoriert(pfad) {
  const teile = pfad.split('/');
  const name = teile[teile.length - 1];
  return !name || teile.includes('__MACOSX') || name === '.DS_Store' || name.startsWith('._') ||
    name.toLowerCase() === 'thumbs.db' || pfad.endsWith('/');
}

/**
 * Macht aus File[] (und Zips) eine Liste { pfad, name, groesse, holeBuffer(), blob() }.
 */
export async function sammleDateien(dateien) {
  const liste = Array.from(dateien || []).filter(Boolean);
  const eintraege = [];
  let gesamt = 0;
  let anzahl = 0;
  const zaehle = (groesse) => {
    anzahl++;
    gesamt += groesse;
    if (anzahl > MAX_EINTRAEGE) {
      throw deutsch(`Das sind zu viele Dateien (mehr als ${MAX_EINTRAEGE}). Bitte lade nur das Modell mit seinen Bildern.`);
    }
    if (gesamt > MAX_ENTPACKT) {
      throw deutsch('Die Dateien sind zusammen zu groß (mehr als 300 MB). Bitte nimm ein kleineres Modell.');
    }
  };

  for (const f of liste) {
    const pfad = pfadNormal(f.webkitRelativePath || f.name || '');
    if (!pfad || ignoriert(pfad)) continue;
    if (endung(pfad) === '.zip') {
      zaehle(0);
      let u8;
      try {
        u8 = new Uint8Array(await f.arrayBuffer());
      } catch (e) {
        throw deutsch(`Die Datei „${f.name}" konnte nicht gelesen werden.`);
      }
      let entpackt;
      try {
        entpackt = unzipSync(u8, {
          filter(info) {
            const n = pfadNormal(info.name);
            if (ignoriert(n)) return false;
            zaehle(info.originalSize);
            return true;
          },
        });
      } catch (e) {
        if (e && e.__de) throw e;
        throw deutsch(`Das Zip-Archiv „${f.name}" ist beschädigt oder kein gültiges Zip.`);
      }
      for (const [n, daten] of Object.entries(entpackt)) {
        const p = pfadNormal(n);
        if (ignoriert(p)) continue;
        eintraege.push(eintragAusBytes(p, daten));
      }
    } else {
      zaehle(f.size || 0);
      eintraege.push({
        pfad,
        name: pfad.split('/').pop(),
        groesse: f.size || 0,
        holeBuffer: () => f.arrayBuffer(),
        blob: () => f,
      });
    }
  }
  return eintraege;
}

function eintragAusBytes(pfad, daten) {
  return {
    pfad,
    name: pfad.split('/').pop(),
    groesse: daten.byteLength,
    holeBuffer: async () => daten.buffer.slice(daten.byteOffset, daten.byteOffset + daten.byteLength),
    blob: (typ) => new Blob([daten], typ ? { type: typ } : undefined),
  };
}

function normUrl(u) {
  let s = String(u);
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*\//i, '');
  s = s.replace(/^file:\/*/i, '');
  s = s.split(/[?#]/)[0];
  try { s = decodeURIComponent(s); } catch (e) { /* bleibt */ }
  s = s.replace(/\\/g, '/').replace(/^[a-z]:\//i, '');
  return s.split('/').filter((x) => x && x !== '.' && x !== '..').join('/').toLowerCase();
}

/**
 * Baut den URL-Modifier für den LoadingManager. Alles Gesuchte kommt aus den eigenen Dateien;
 * Fehlendes wird zum Platzhalter und als Warnung gemeldet. Nichts geht ins Netz.
 */
export function baueAufloeser(eintraege, warn) {
  const nachPfad = new Map();
  const nachName = new Map();
  for (const e of eintraege) {
    const p = e.pfad.toLowerCase();
    nachPfad.set(p, e);
    const n = e.name.toLowerCase();
    if (!nachName.has(n)) nachName.set(n, []);
    nachName.get(n).push(e);
  }
  const blobUrls = new Map();
  const fehlend = new Set();
  let platzhalterUrl = null;

  function finde(url) {
    const s = normUrl(url);
    if (!s) return null;
    if (nachPfad.has(s)) return nachPfad.get(s);
    for (const [p, e] of nachPfad) if (p.endsWith('/' + s)) return e;
    const basis = s.split('/').pop();
    if (nachName.has(basis)) return nachName.get(basis)[0];
    // gleiche Datei mit anderer Bildendung (z. B. .tif verlangt, .png vorhanden)
    const stamm = basis.replace(/\.[^.]+$/, '');
    if (BILD_ENDUNGEN.includes(endung(basis)) || endung(basis) === '.tif' || endung(basis) === '.tiff') {
      for (const ext of BILD_ENDUNGEN) {
        const k = nachName.get(stamm + ext);
        if (k) return k[0];
      }
    }
    return null;
  }

  function urlFuer(e) {
    if (!blobUrls.has(e)) {
      const typ = BILD_MIME[endung(e.name)];
      const b = e.blob(typ);
      const blob = (typ && b.type !== typ) ? new Blob([b], { type: typ }) : b;
      blobUrls.set(e, URL.createObjectURL(blob));
    }
    return blobUrls.get(e);
  }

  function platzhalter() {
    if (!platzhalterUrl) {
      const bin = atob(PLATZHALTER_B64);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      platzhalterUrl = URL.createObjectURL(new Blob([u8], { type: 'image/png' }));
    }
    return platzhalterUrl;
  }

  function modifier(url) {
    if (/^(data|blob):/i.test(url)) return url;
    const e = finde(url);
    if (e) return urlFuer(e);
    const name = normUrl(url).split('/').pop() || String(url);
    const echt = String(url).split(/[?#]/)[0].split(/[\\/]/).pop();
    let anzeige = echt;
    try { anzeige = decodeURIComponent(echt); } catch (er) { /* bleibt */ }
    if (!fehlend.has(name)) {
      fehlend.add(name);
      const bild = BILD_ENDUNGEN.includes(endung(name)) || ['.tif', '.tiff', '.psd', '.dds', '.pcx'].includes(endung(name));
      warn(bild
        ? `Textur ${anzeige} fehlt – dafür wird eine einfarbige Fläche benutzt. Lade das Bild beim nächsten Mal mit hoch (oder alles als Zip).`
        : `Die Datei ${anzeige} fehlt. Lade sie beim nächsten Mal mit hoch (oder alles als Zip).`);
    }
    return platzhalter();
  }

  return {
    modifier,
    finde,
    anzahlFehlend: () => fehlend.size,
    widerrufe() {
      for (const u of blobUrls.values()) URL.revokeObjectURL(u);
      blobUrls.clear();
      if (platzhalterUrl) URL.revokeObjectURL(platzhalterUrl);
      platzhalterUrl = null;
    },
  };
}
