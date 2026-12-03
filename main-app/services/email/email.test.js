jest.mock("./resend", () => ({
  emails: { send: jest.fn() },
}));

jest.mock("./email.repository", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
}));

process.env.EMAIL_FROM = "Test <test@example.com>";

const resend = require("./resend");
const repo = require("./email.repository");
const { sendEmail } = require("./email.service");

const welcome = {
  type: "welcome",
  to: "ada@example.com",
  jobId: "1",
  data: { name: "Ada" },
};

describe("sendEmail", () => {
  it("rejects an unknown email type with a 400", async () => {
    const err = await sendEmail({ ...welcome, type: "newsletter" }).catch((e) => e);

    expect(err.statusCode).toBe(400);
    expect(resend.emails.send).not.toHaveBeenCalled();
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("rejects data that does not match the type with a 400", async () => {
    // password_reset needs a resetUrl
    const err = await sendEmail({ ...welcome, type: "password_reset" }).catch((e) => e);

    expect(err.statusCode).toBe(400);
    expect(resend.emails.send).not.toHaveBeenCalled();
  });

  it("sends the email and logs it", async () => {
    repo.findOne.mockResolvedValue(null);
    repo.create.mockResolvedValue({ id: 1 });
    resend.emails.send.mockResolvedValue({ data: { id: "re_123" }, error: null });
    repo.update.mockResolvedValue({ id: 1, status: "sent", providerId: "re_123" });

    const result = await sendEmail(welcome);

    expect(result.duplicate).toBe(false);
    expect(result.log.status).toBe("sent");
    expect(resend.emails.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: "ada@example.com", subject: "Welcome!" }),
      { idempotencyKey: "welcome/1" },
    );
  });

  it("does not resend a job that already succeeded", async () => {
    repo.findOne
      .mockResolvedValueOnce({ id: 1, status: "sent" })
      .mockResolvedValueOnce({ id: 1, status: "sent", jobId: "1" });

    const result = await sendEmail(welcome);

    expect(result.duplicate).toBe(true);
    expect(resend.emails.send).not.toHaveBeenCalled();
  });

  it("throws 422 and marks the log failed on a permanent Resend error", async () => {
    repo.findOne.mockResolvedValue(null);
    repo.create.mockResolvedValue({ id: 2 });
    resend.emails.send.mockResolvedValue({
      data: null,
      error: { name: "invalid_from_address", message: "Invalid from address", statusCode: 422 },
    });
    repo.update.mockResolvedValue({ id: 2 });

    const err = await sendEmail(welcome).catch((e) => e);

    expect(err.statusCode).toBe(422);
    expect(repo.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "failed" }) }),
    );
  });

  it("throws 502 and marks the log failed on a transient Resend error", async () => {
    repo.findOne.mockResolvedValue(null);
    repo.create.mockResolvedValue({ id: 3 });
    resend.emails.send.mockResolvedValue({
      data: null,
      error: { name: "internal_server_error", message: "Something went wrong", statusCode: 500 },
    });
    repo.update.mockResolvedValue({ id: 3 });

    const err = await sendEmail(welcome).catch((e) => e);

    expect(err.statusCode).toBe(502);
    expect(repo.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "failed" }) }),
    );
  });

  it("throws 502 when the send throws (network/timeout)", async () => {
    repo.findOne.mockResolvedValue(null);
    repo.create.mockResolvedValue({ id: 4 });
    resend.emails.send.mockRejectedValue(new Error("socket hang up"));
    repo.update.mockResolvedValue({ id: 4 });

    const err = await sendEmail(welcome).catch((e) => e);

    expect(err.statusCode).toBe(502);
  });
});
