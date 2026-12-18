// Per-site settings for the answering service. The only Yep-specific file in lib/.
export const SITE = {
  name: "Your Expat Partner",
  baseUrl: process.env.SITE_URL || "https://yourexpatpartner.us",
  contactPath: "/contact.html",
  contactEmail: "info@yourexpatpartner.com",
  // Places on the site the Ask box may send a visitor. The model can only pick from this list.
  pages: [
    { path: "/services.html#families", label: "Services for families", about: "family relocation help: pre-arrival, housing, schools, healthcare, banking, settling in, spouse support" },
    { path: "/services.html#employers", label: "Services for employers", about: "working with HR and mobility teams; destination services for relocating employees" },
    { path: "/services.html#netherlands", label: "Help in the Netherlands", about: "regions, in person or remote, languages, BSN, DigiD, huisarts, getting around, The Hague, moving to the US" },
    { path: "/services.html#how-it-works", label: "How it works", about: "the three steps: listen, plan, support" },
    { path: "/about.html#story", label: "Our story", about: "who we are and why YEP started" },
    { path: "/about.html#values", label: "What we believe", about: "personal, practical, patient" },
    { path: "/contact.html", label: "Contact us", about: "how to start, email, reply time" },
  ],
};
export const contactUrl = () => SITE.baseUrl + SITE.contactPath;
