// Per-site settings for the answering service. The only Yep-specific file in lib/.
// Everything a visitor can be shown here is worded from approved facts in facts/facts.md.
export const SITE = {
  name: "Your Expat Partner",
  baseUrl: process.env.SITE_URL || "https://www.yourexpatpartner.com",
  contactPath: "/index.html#start",
  // No email address is published for now (the .com domain expired). Visitors leave theirs at the end of the questions.
  // Places on the site the Ask box may send a visitor. The model can only pick from this list.
  pages: [
    { path: "/services.html#families", label: "Services for families", about: "family relocation help: pre-arrival, housing, schools, healthcare, banking, settling in, spouse support" },
    { path: "/services.html#employers", label: "Services for employers", about: "working with HR and mobility teams; destination services for relocating employees" },
    { path: "/services.html#netherlands", label: "Help in the Netherlands", about: "regions, in person or remote, languages, BSN, DigiD, huisarts, getting around, The Hague, moving to the US" },
    { path: "/the-hague.html", label: "Settling in The Hague", about: "The Hague: government roles, diplomatic and international-organisation families, BSN, DigiD, huisarts, homes, international schools, in person" },
    { path: "/services.html#how-it-works", label: "How it works", about: "the three steps: listen, plan, support" },
    { path: "/about.html#story", label: "Our story", about: "who we are and why YEP started" },
    { path: "/about.html#values", label: "What we believe", about: "personal, practical, patient" },
    { path: "/index.html#start", label: "Tell us about your move", about: "how to start: four quick questions, then leave your email; Leontien reaches out" },
  ],
  // Snippets: short pieces of the site, shown as cards in answers and on the "Your adventure" page.
  // The model can only pick snippets by id; title, excerpt and link always come from here.
  snippets: [
    { id: "prearrival", section: "For families", title: "Before you arrive", url: "/services.html#families", icon: "plane",
      excerpt: "Pre-arrival planning: what to bring and what to leave behind, a pre-arrival checklist, paperwork and insurance." },
    { id: "paperwork", section: "For families", title: "Official paperwork", url: "/services.html#families", icon: "paper",
      excerpt: "Help with official paperwork (in the US, for example Social Security), and with wills and insurance." },
    { id: "housing", section: "For families", title: "Finding a home", url: "/services.html#families", icon: "home",
      excerpt: "City or suburbs, renting or buying, neighborhood tours, rental agreements, utilities and home insurance." },
    { id: "schools", section: "For families", title: "Schools", url: "/services.html#families", icon: "school",
      excerpt: "Public, private and international options, with help on applications, tours and registration." },
    { id: "healthcare", section: "For families", title: "Healthcare", url: "/services.html#families", icon: "health",
      excerpt: "Health insurance, finding doctors and dentists, and understanding the local system." },
    { id: "banking", section: "For families", title: "Banking and credit", url: "/services.html#families", icon: "bank",
      excerpt: "Opening accounts, building a local credit history, and taxes." },
    { id: "settling", section: "For families", title: "Settling in, for the whole family", url: "/services.html#families", icon: "people",
      excerpt: "Social networks and community, and employment guidance for partners when the time is right. Support continues after move-in day." },
    { id: "nl-region", section: "In the Netherlands", title: "Settling in the Netherlands", url: "/services.html#netherlands", icon: "map",
      excerpt: "The focus is Amsterdam, The Hague, Rotterdam and Utrecht, and we can help anywhere in the country. Mostly in person; the intake and some coordination can happen remotely." },
    { id: "nl-bsn-digid", section: "In the Netherlands", title: "BSN and DigiD", url: "/services.html#netherlands", icon: "paper",
      excerpt: "Registering with the municipality on arrival (BRP), getting a citizen service number (BSN), and setting up DigiD, the Dutch government login." },
    { id: "nl-huisarts", section: "In the Netherlands", title: "A family doctor", url: "/services.html#netherlands", icon: "health",
      excerpt: "Registering with a family doctor (huisarts), and choosing the mandatory Dutch basic health insurance." },
    { id: "nl-transport", section: "In the Netherlands", title: "Getting around", url: "/services.html#netherlands", icon: "bike",
      excerpt: "Bikes, public transport cards, and exchanging a driving licence." },
    { id: "nl-specialists", section: "In the Netherlands", title: "Tax and immigration, if you need it", url: "/services.html#netherlands", icon: "paper",
      excerpt: "Only if you need one, we point you to a specialist for the expat tax arrangement or immigration paperwork, and coordinate with them. We don't give tax or legal advice." },
    { id: "nl-dutch", section: "In the Netherlands", title: "Dutch lessons and community", url: "/services.html#netherlands", icon: "people",
      excerpt: "Dutch lessons, and the local expat and international communities." },
    { id: "nl-hague", section: "In the Netherlands", title: "Diplomatic and international families", url: "/the-hague.html", icon: "map",
      excerpt: "In The Hague region, a first focus is people moving there for a government role. For diplomatic and international-organisation families, we help alongside the employer's own relocation office." },
    { id: "nl-to-us", section: "In the Netherlands", title: "From the Netherlands to the US", url: "/services.html#netherlands", icon: "plane",
      excerpt: "We also help people move from the Netherlands to the United States." },
    { id: "atlanta", section: "Greater Atlanta", title: "Settling in the Atlanta area", url: "/services.html#families", icon: "map",
      excerpt: "We help expatriates and their families relocating to the greater Atlanta area, and have helped dozens of families settle there." },
    { id: "employers", section: "For employers", title: "Destination services for your people", url: "/services.html#employers", icon: "people",
      excerpt: "We work with HR and mobility teams to provide destination services for relocating employees and their families." },
    { id: "how-it-works", section: "How it works", title: "Listen, plan, support", url: "/services.html#how-it-works", icon: "steps",
      excerpt: "A first conversation with no commitment, then a plan covering paperwork, housing, schools, healthcare and day-one details, then in-person coaching through arrival and the first months." },
    { id: "start", section: "Contact", title: "How to start", url: "/index.html#start", icon: "mail",
      excerpt: "Answer four quick questions and leave your email at the end. We send you your page, and Leontien reaches out personally." },
  ],
};
export const contactUrl = () => SITE.baseUrl + SITE.contactPath;

// The move questions. Labels are shown to visitors and used in the budget-estimate email.
export const MOVE = {
  destinations: {
    nl: "The Netherlands",
    atlanta: "The Atlanta area",
    "nl-us": "From the Netherlands to the US",
    unsure: "Not sure yet",
  },
  cities: { amsterdam: "Amsterdam", "the-hague": "The Hague", rotterdam: "Rotterdam", utrecht: "Utrecht", elsewhere: "Elsewhere in the Netherlands" },
  timings: { soon: "In the next 3 months", "3-6": "In 3 to 6 months", later: "Later than that", here: "We've already arrived" },
  who: { me: "Just me", partner: "My partner", kids: "Kids" },
  needs: {
    housing: { label: "A home", snippet: "housing" },
    schools: { label: "Schools", snippet: "schools" },
    healthcare: { label: "Healthcare", snippet: "healthcare" },
    paperwork: { label: "Paperwork", snippet: "paperwork" },
    banking: { label: "Banking", snippet: "banking" },
    settling: { label: "Settling in", snippet: "settling" },
    prearrival: { label: "Before we arrive", snippet: "prearrival" },
  },
  employerCounts: { one: "One", few: "A few this year", ongoing: "Ongoing" },
  employerServices: {
    orientation: "Destination orientation",
    home: "Home search and tours",
    school: "School search",
    settling: "Settling-in services",
    spouse: "Spouse and partner support",
    contact: "An ongoing point of contact",
  },
};
