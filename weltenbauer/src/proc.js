// Selbstgebaute Weltenbauer-Modelle (reiner Code). Aufteilung: proc-core.js (Bausteine), proc-<gruppe>.js (Modelle), proc-sizes.js (automatisch).
import { L } from './proc-core.js';
import './proc-formen.js';
import './proc-natur.js';
import './proc-platt.js';
import './proc-items.js';
import './proc-strasse.js';
import './proc-fahrz.js';
import './proc-tiere.js';
import './proc-gegner.js';
import './proc-spiel.js';
import './proc-meer.js';
import './proc-tiere2.js'; /* neue Modelle immer hinten anhängen: die Bildnummer ist die Reihenfolge */
export const PROC = L;
export const PROC_PACK = { id: 'proc', name: 'Weltenbauer-Modelle', autor: 'klickwinkel', thumbs: 'assets/proc/thumbs.webp', cols: 16, cell: 96 };
