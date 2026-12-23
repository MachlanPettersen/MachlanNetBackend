const MINUTE = 20;
const RETRY_AFTER = 5 * 60 * 1000;

const untilNext = (now = new Date()) => {
  const next = new Date(now);
  next.setMinutes(MINUTE, 0, 0);
  if (next <= now) next.setHours(next.getHours() + 1);
  return next - now;
};

const callJob = async (url, token) => {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ref: "main" }),
      signal: AbortSignal.timeout(30000),
    });
    if (res.ok) return true;
    console.error(`Hourly job answered ${res.status}`);
  } catch (err) {
    console.error(`Hourly job failed: ${err.name}`);
  }
  return false;
};

// Calls HOURLY_JOB_URL once an hour, with one retry. Does nothing unless both settings are there.
const startHourlyJob = () => {
  const { HOURLY_JOB_URL: url, HOURLY_JOB_TOKEN: token } = process.env;
  if (!url || !token) return;
  const schedule = () =>
    setTimeout(async () => {
      schedule();
      if (!(await callJob(url, token))) setTimeout(() => callJob(url, token), RETRY_AFTER);
    }, untilNext());
  schedule();
  console.log("Hourly job is on");
};

module.exports = { startHourlyJob, callJob, untilNext };
