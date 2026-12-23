export const titles: Record<string, [string, string]> = {
  "": ["Saan ka sasakay?", "Find a bus"],
  routes: ["Mga ruta", "Routes"],
  "how-it-works": ["Paano gamitin", "How it works"],
  "case-study": ["Pag-aaral sa Libreng Sakay", "Libreng Sakay case study"],
  about: ["Tungkol sa HATID", "About HATID"],
  contact: ["Tulong", "Help"],
  "contact/thank-you": ["Nai-save ang mensahe", "Message saved"],
  privacy: ["Pagkapribado", "Privacy"],
  terms: ["Mga tuntunin", "Terms"],
  cookies: ["Cookies", "Cookies"],
  "refund-policy": ["Patakaran sa refund", "Refund policy"],
  "staff/login": ["Para sa kawani", "Staff sign-in"],
  staff: ["Kawani", "Staff workspace"],
};
export const origin = process.env.NEXTAUTH_URL || "http://localhost:3000";
