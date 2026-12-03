// Queue names live here so the web app (producer) and the email worker
// (consumer) can never drift apart.
const EMAIL_QUEUE = "email";

module.exports = { EMAIL_QUEUE };
