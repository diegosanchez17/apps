// What has been recorded and not approved yet, next to what its sheet says. Open it with the development server.
// With `?todos`, also the ones already in the app; with `?otra=<id>`, that one again.
import { bankImages } from '../../gym/bank.ts';
import bank from '../../gym/bank-data.json';
import { focusTones } from '../../gym/figure-muscles.ts';
import { allMoves } from '../../gym/moves.ts';
import { escapeHtml } from '../../shared/html.ts';

const files = import.meta.glob('./out/*.mp4', { query: '?url', import: 'default', eager: true });
const VIEWS = { front: 'Delante', back: 'Detrás' };

const asked = new URLSearchParams(location.search), everything = asked.has('todos'), again = asked.getAll('otra');
const recorded = bank.flatMap((exercise) => {
  if (allMoves.has(exercise.id) && !everything && !again.includes(exercise.id)) return [];
  const views = Object.keys(VIEWS).filter((view) => files[`./out/${exercise.id}.${view}.mp4`]);
  return views.length ? [{ exercise, views }] : [];
});

document.getElementById('list').innerHTML = recorded.map(({ exercise, views }) => {
  const tones = focusTones(exercise.focus);
  return `<article>
    <h2>${escapeHtml(exercise.name)}</h2>
    <div class="views">${views.map((view) => `<figure><video src="${files[`./out/${exercise.id}.${view}.mp4`]}" autoplay muted loop playsinline controls></video><figcaption>${VIEWS[view]}</figcaption></figure>`).join('')}</div>
    <div class="notes">
      <section><h3>Qué trabaja</h3><ul>${exercise.focus.map((line, i) => `<li>${tones[i] ? `<i class="${tones[i]}"></i>` : ''}${escapeHtml(line)}</li>`).join('')}</ul></section>
      <section><h3>Técnica</h3><ol>${exercise.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol></section>
      <section><h3>Fotos de ahora</h3><div class="photos">${bankImages(exercise).map((url) => `<img src="${escapeHtml(url)}" alt="" />`).join('')}</div></section>
    </div>
  </article>`;
}).join('') || '<p>No hay nada por revisar. Graba con «npm run figure -- &lt;id&gt;», o <a href="?todos">mira también las aprobadas</a>.</p>';
