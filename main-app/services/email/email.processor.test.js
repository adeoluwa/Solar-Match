const { UnrecoverableError } = require("bullmq");

jest.mock("./email.service", () => ({ sendEmail: jest.fn() }));

const { sendEmail } = require("./email.service");
const AppError = require("../../src/shared/utils/AppError");
const { processEmailJob } = require("./email.processor");

const job = {
  id: "a1b2c3",
  data: { type: "welcome", to: "ada@example.com", data: { name: "Ada" } },
};

describe("processEmailJob", () => {
  it("sends the job through the email service with the job id", async () => {
    sendEmail.mockResolvedValue({ log: { id: 7, status: "sent" }, duplicate: false });

    const result = await processEmailJob(job);

    expect(result).toEqual({ emailLogId: 7, status: "sent", duplicate: false });
    expect(sendEmail).toHaveBeenCalledWith({ ...job.data, jobId: "a1b2c3" });
  });

  it("lets BullMQ retry when Resend is down (502)", async () => {
    sendEmail.mockRejectedValue(new AppError("Resend failed", 502));

    const err = await processEmailJob(job).catch((e) => e);

    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(UnrecoverableError);
  });

  it("lets BullMQ retry on a database or network error", async () => {
    sendEmail.mockRejectedValue(new Error("connection terminated"));

    const err = await processEmailJob(job).catch((e) => e);

    expect(err).not.toBeInstanceOf(UnrecoverableError);
  });

  it("fails permanently on a bad job (400)", async () => {
    sendEmail.mockRejectedValue(new AppError("Invalid email job", 400));

    await expect(processEmailJob(job)).rejects.toBeInstanceOf(UnrecoverableError);
  });

  it("fails permanently when Resend rejects the request itself (422)", async () => {
    sendEmail.mockRejectedValue(new AppError("Invalid from address", 422));

    await expect(processEmailJob(job)).rejects.toBeInstanceOf(UnrecoverableError);
  });
});
