const quotesService = require("./quotes.service");

// --- customer ---

async function submitRequest(req, res) {
  const request = await quotesService.submitRequest(req.user.id, req.body);
  res.status(201).json({
    success: true,
    message: "Quote request submitted",
    data: request,
  });
}

async function listMyRequests(req, res) {
  const requests = await quotesService.listMyRequests(req.user.id);
  res.status(200).json({ success: true, data: requests });
}

async function getMyRequest(req, res) {
  const request = await quotesService.getMyRequest(
    req.user.id,
    req.params.requestId,
  );
  res.status(200).json({ success: true, data: request });
}

async function cancelRequest(req, res) {
  const request = await quotesService.cancelRequest(
    req.user.id,
    req.params.requestId,
  );
  res
    .status(200)
    .json({ success: true, message: "Quote request cancelled", data: request });
}

async function acceptQuotation(req, res) {
  const quotation = await quotesService.acceptQuotation(
    req.user.id,
    req.params.quotationId,
  );
  res.status(200).json({
    success: true,
    message: "Quotation accepted",
    data: quotation,
  });
}

// --- verified installer ---

async function listOpenRequests(_req, res) {
  const requests = await quotesService.listOpenRequests();
  res.status(200).json({ success: true, data: requests });
}

async function getOpenRequest(req, res) {
  const request = await quotesService.getRequestForInstaller(
    req.params.requestId,
  );
  res.status(200).json({ success: true, data: request });
}

async function submitQuotation(req, res) {
  const quotation = await quotesService.submitQuotation(
    req.user.id,
    req.params.requestId,
    req.body,
  );
  res
    .status(201)
    .json({ success: true, message: "Quotation submitted", data: quotation });
}

async function listMyQuotations(req, res) {
  const quotations = await quotesService.listMyQuotations(req.user.id);
  res.status(200).json({ success: true, data: quotations });
}

async function getQuotationContact(req, res) {
  const contact = await quotesService.getQuotationContact(
    req.user.id,
    req.params.quotationId,
  );
  res.status(200).json({ success: true, data: contact });
}

module.exports = {
  submitRequest,
  listMyRequests,
  getMyRequest,
  cancelRequest,
  acceptQuotation,
  listOpenRequests,
  getOpenRequest,
  submitQuotation,
  listMyQuotations,
  getQuotationContact,
};
