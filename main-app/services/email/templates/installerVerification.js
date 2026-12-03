const esc = require("./escape");

// Sent when an admin approves or rejects an installer's verification submission.
// `status` is "verified" or "rejected"; `rejectionReason` is present only when rejected.
module.exports = ({ name, businessName, status, rejectionReason }) => {
  if (status === "verified") {
    return {
      subject: `${businessName} is now verified on SolarMatch`,
      html: `
        <p>Hi ${esc(name)},</p>
        <p>Good news — <strong>${esc(businessName)}</strong> has passed verification on SolarMatch.</p>
        <p>Your verified badge is now active, so customers can find and trust your business.</p>
        <p>Thanks for completing the process.</p>
      `,
    };
  }

  return {
    subject: `Update on your SolarMatch verification`,
    html: `
      <p>Hi ${esc(name)},</p>
      <p>We reviewed the verification details for <strong>${esc(businessName)}</strong> and were unable to approve them this time.</p>
      <p><strong>Reason:</strong> ${esc(rejectionReason)}</p>
      <p>You can update your business information or documents and submit again for review.</p>
    `,
  };
};