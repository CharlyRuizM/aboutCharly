import { profile } from '../data/profile'

// Página temporal mientras se rediseña el portafolio. Fondo: degradado animado (WebGL)
// con un degradado CSS de respaldo cuando no hay JS, WebGL o se prefiere menos movimiento.
export function renderConstruction(root = './') {
  return `
    <section class="uc" aria-labelledby="uc-t">
      <div class="uc-bg" aria-hidden="true"><canvas data-gradient></canvas></div>
      <div class="uc-grain" aria-hidden="true"></div>
      <header class="uc-top">
        <span class="wordmark">about<em>Charly</em>.</span>
        <span class="uc-status"><i></i>En construcción</span>
      </header>
      <div class="uc-main">
        <p class="uc-eyebrow">${profile.name} · ${profile.role}</p>
        <h1 id="uc-t">Estoy rediseñando <em>mi portafolio.</em></h1>
        <p class="uc-sub">Vuelvo pronto con casos nuevos. Mientras tanto, hablemos.</p>
        <nav class="uc-links" aria-label="Contacto">
          <a href="mailto:${profile.email}">${profile.email}</a>
          ${profile.linkedin ? `<a href="${profile.linkedin}" target="_blank" rel="noopener">LinkedIn ↗</a>` : ''}
          <a href="${root}${profile.cv}" download>Descargar CV ↓</a>
        </nav>
      </div>
      <p class="uc-foot">${profile.location} · ${new Date().getFullYear()}</p>
    </section>`
}
