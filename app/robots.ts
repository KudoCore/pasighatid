export default function robots() {
  return {
    rules: {
      userAgent: "*",
      disallow: ["/staff", "/api/", "/contact/thank-you"],
    },
  };
}
