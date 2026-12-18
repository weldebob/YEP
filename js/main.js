/* Shared header + footer + nav toggle.
   Each page just needs <div id="site-header"></div>, the page
   content, then <div id="site-footer"></div>. Edit the HTML
   strings below to update nav/footer site-wide. */

const NAV_LINKS = [
  { href: "index.html",    label: "Home"     },
  { href: "#ask",          label: "Ask"      },
  { href: "services.html", label: "Services" },
  { href: "about.html",    label: "About"    },
  { href: "contact.html",  label: "Contact"  },
];

function currentPage() {
  const path = window.location.pathname.split("/").pop();
  return path === "" ? "index.html" : path;
}

function renderHeader() {
  const here = currentPage();
  const links = NAV_LINKS.map(l =>
    `<a href="${l.href}"${l.href === here ? ' class="is-active"' : ""}>${l.label}</a>`
  ).join("");

  document.getElementById("site-header").innerHTML = `
    <header class="site-header">
      <div class="container">
        <a class="site-logo" href="index.html">Your Expat <span>Partner</span></a>
        <button class="nav-toggle" aria-label="Toggle navigation" aria-expanded="false">&#9776;</button>
        <nav class="site-nav" id="site-nav">${links}</nav>
      </div>
    </header>`;

  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
}

function renderFooter() {
  const year = new Date().getFullYear();
  document.getElementById("site-footer").innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="site-logo" style="color:#fff">Your Expat <span>Partner</span></div>
            <p style="margin-top:0.5rem;color:rgba(251,248,244,0.75)">
              Helping expatriates and their families land smoothly in the greater Atlanta area and the Netherlands.
            </p>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              ${NAV_LINKS.map(l => `<li><a href="${l.href}">${l.label}</a></li>`).join("")}
            </ul>
          </div>
          <div>
            <h4>Contact</h4>
            <ul>
              <li><a href="mailto:info@yourexpatpartner.com">info@yourexpatpartner.com</a></li>
              <li>Atlanta, Georgia, USA</li>
              <li>Amsterdam · The Hague · Rotterdam · Utrecht</li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          &copy; ${year} Your Expat Partner LLC. All rights reserved.
        </div>
      </div>
    </footer>`;
}

document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
});
