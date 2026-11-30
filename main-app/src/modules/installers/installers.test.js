const request = require("supertest");

// app.js loads routes that pull in the email queue, which opens a Redis
// connection. Mock it so the test needs no Redis and Jest exits cleanly.
jest.mock("../../shared/queue/emailQueue", () => ({
  sendWelcomeEmail: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  sendInstallerVerificationEmail: jest.fn(),
  sendOrderConfirmationEmail: jest.fn(),
}));

// The %PDF- signature check lives in the controller and runs BEFORE the
// service, so stub the service: a valid PDF should reach it, a spoofed one
// never should. installers.upload (multer + isPdfBuffer) is left real.
jest.mock("./installers.service", () => ({
  uploadDocuments: jest.fn(),
  withPresignedUrls: jest.fn(),
  upsertProfile: jest.fn(),
  getMyProfile: jest.fn(),
  deleteDocument: jest.fn(),
  submitForReview: jest.fn(),
}));

const app = require("../../app");
const installersService = require("./installers.service");
const { signAccessToken } = require("../../shared/utils/tokens");

const URL = "/api/v1/installers/documents";
const authHeader = `Bearer ${signAccessToken({
  id: 1,
  email: "ada@brightsun.ng",
  role: "installer",
})}`;

// A real PDF begins with the "%PDF-" signature; a spoofed one does not, even if
// the client labels the part application/pdf.
const realPdf = Buffer.from("%PDF-1.7\n1 0 obj<<>>endobj\n%%EOF");
const spoofed = Buffer.from("This is plain text pretending to be a PDF");

describe("POST /api/v1/installers/documents — PDF signature check", () => {
  it("accepts a file whose bytes start with %PDF-", async () => {
    installersService.uploadDocuments.mockResolvedValue([
      {
        id: 10,
        documentType: "government_id",
        fileName: "id.pdf",
        url: "https://signed",
      },
    ]);

    const res = await request(app)
      .post(URL)
      .set("Authorization", authHeader)
      .attach("government_id", realPdf, {
        filename: "id.pdf",
        contentType: "application/pdf",
      });

    expect(res.status).toBe(201);
    expect(installersService.uploadDocuments).toHaveBeenCalledTimes(1);
  });

  it("rejects a non-PDF sent with a spoofed application/pdf content-type", async () => {
    const res = await request(app)
      .post(URL)
      .set("Authorization", authHeader)
      .attach("government_id", spoofed, {
        filename: "id.pdf",
        contentType: "application/pdf", // passes multer's mimetype filter...
      });

    expect(res.status).toBe(400); // ...but fails the %PDF- signature check
    expect(res.body.success).toBe(false);
    expect(res.body.errors[0].fields).toBe("government_id");
    // the gate runs before the service, so storage/DB is never touched
    expect(installersService.uploadDocuments).not.toHaveBeenCalled();
  });

  it("rejects a part whose content-type is not application/pdf (multer filter)", async () => {
    const res = await request(app)
      .post(URL)
      .set("Authorization", authHeader)
      .attach("government_id", realPdf, {
        filename: "id.txt",
        contentType: "text/plain",
      });

    expect(res.status).toBe(400);
    expect(installersService.uploadDocuments).not.toHaveBeenCalled();
  });

  it("requires authentication", async () => {
    const res = await request(app).post(URL).attach("government_id", realPdf, {
      filename: "id.pdf",
      contentType: "application/pdf",
    });

    expect(res.status).toBe(401);
    expect(installersService.uploadDocuments).not.toHaveBeenCalled();
  });
});
