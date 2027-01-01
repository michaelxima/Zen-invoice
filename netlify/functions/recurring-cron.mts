export default async () => {
  const site = process.env.URL || "https://zen-invoice.netlify.app";
  const res = await fetch(site + "/api/cron/recurring", {
    method: "POST",
    headers: { "x-cron-secret": process.env.CRON_SECRET || "" },
  });
  console.log("recurring cron", res.status, await res.text());
};
export const config = { schedule: "@daily" };
