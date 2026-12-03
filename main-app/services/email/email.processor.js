const { UnrecoverableError } = require("bullmq");
const { sendEmail } = require("./email.service");

// BullMQ calls this for every job on the "email" queue.
//
// sendEmail throws an AppError. A status below 500 (400 bad job, 422 Resend
// said the request itself is wrong) can never succeed on retry, so we turn it
// into an UnrecoverableError and BullMQ stops retrying. Anything else (502
// from Resend, a database or network error) is thrown as is and BullMQ retries.
async function processEmailJob(job) {
  const { type, to, data } = job.data;

  try {
    const { log, duplicate } = await sendEmail({
      type,
      to,
      data,
      jobId: String(job.id), // a retry of a job that already sent is skipped
    });

    return { emailLogId: log?.id, status: log?.status, duplicate };
  } catch (error) {
    if (error.statusCode && error.statusCode < 500) {
      throw new UnrecoverableError(error.message);
    }
    throw error;
  }
}

module.exports = { processEmailJob };
