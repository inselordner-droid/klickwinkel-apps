/* Fertige Verhalten für Böden und Lava (Aufbau wie themen-verhalten.js), wird in behaviors.js an BEH angehängt */
import { J, stack } from './blockdefs.js';
const lava = (A, R, S) => J('l_lava', { A, R, S }), snd = A => J('s_play', { A }), title = (T, S) => J('l_title', { T, S });
export const BODEN_BEH = [
  { id: 't_lavaquelle', th: ['abenteuer', 'natur'], g: 'gegner', n: 'Lavaquelle', ic: 'hill', d: 'Vulkan: Lava fließt los, sobald du näher kommst', mk: () => [stack(J('e_near', { O: '@player', D: 12 }), snd('boom'), J('l_fx', { A: 'boom' }), title('Der Vulkan bricht aus!', 1.5), lava('7', 14, 16), J('c_halt'))] },
  { id: 't_lavazeit', th: ['abenteuer', 'spiel'], g: 'gegner', n: 'Lava kommt nach Zeit', ic: 'stopwatch', d: 'Nach 15 Sekunden breitet sie sich weit aus', mk: () => [stack(J('e_start'), J('c_wait', { S: 12 }), snd('gong'), title('Vorsicht, gleich kommt Lava!', 3), lava('7', 30, 40))] },
  { id: 't_lavakalt', th: ['abenteuer', 'fabrik'], g: 'abenteuer', n: 'Lava kühlt ab', ic: 'switch', d: 'Bei Nachricht „auf“ (Schalter) wird Lava zu Stein', mk: () => [stack(J('e_msg', { M: 'auf' }), snd('splash'), J('l_fx', { A: 'smoke' }), lava('kalt', 25, 5))] },
  { id: 't_blumenspur', th: ['natur', 'spiel'], g: 'welt', n: 'Hier wachsen Blumen', ic: 'tree', d: 'Berühren: rundherum blüht eine Blumenwiese auf', mk: () => [stack(J('e_touch', { O: '@player' }), snd('power'), J('l_fx', { A: 'spark' }), lava('12', 7, 3), J('c_halt'))] }
];
