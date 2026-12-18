// Per-site settings for the answering service. The only Yep-specific file in lib/.
export const SITE = {
  name: "Your Expat Partner",
  baseUrl: process.env.SITE_URL || "https://yourexpatpartner.us",
  contactPath: "/contact.html",
  contactEmail: "info@yourexpatpartner.com",
};
export const contactUrl = () => SITE.baseUrl + SITE.contactPath;
