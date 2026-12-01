/**
 * @openapi
 * tags:
 *   - name: Quotes
 *     description: Customer quote requests and verified-installer quotations
 *
 * components:
 *   schemas:
 *     SubmitQuoteRequestInput:
 *       type: object
 *       required: [profileId, preferredTimelineCode, whatsappPhone, consentVersion]
 *       properties:
 *         profileId:             { type: integer, description: A calculated energy profile you own }
 *         preferredTimelineCode: { type: string, example: within_one_month }
 *         siteNotes:             { type: string, nullable: true }
 *         whatsappPhone:         { type: string, example: "08012345678", description: Shared only with the installer you accept }
 *         consentVersion:        { type: string, example: v1 }
 *
 *     QuotationInput:
 *       type: object
 *       required: [systemArchitecture, equipmentSubtotalMinor, installationSubtotalMinor, installationTimeline, warrantySummary, equipment]
 *       properties:
 *         systemArchitecture:        { type: string, example: hybrid_solar_battery }
 *         currency:                  { type: string, example: NGN }
 *         equipmentSubtotalMinor:    { type: integer, example: 450000000, description: Kobo }
 *         installationSubtotalMinor: { type: integer, example: 120000000, description: Kobo }
 *         installationTimeline:      { type: string, example: "2-3 weeks" }
 *         warrantySummary:           { type: string }
 *         customerNotes:             { type: string, nullable: true }
 *         equipment:
 *           type: array
 *           minItems: 1
 *           items:
 *             type: object
 *             required: [category, description, quantity]
 *             properties:
 *               category:       { type: string, enum: [inverter, battery, solar_panel, balance_of_system] }
 *               brand:          { type: string, nullable: true }
 *               model:          { type: string, nullable: true }
 *               description:    { type: string }
 *               quantity:       { type: integer, minimum: 1 }
 *               specifications: { type: object, example: { capacity_va: 5000, voltage_v: 48 } }
 *               sortOrder:      { type: integer }
 */

/**
 * @openapi
 * /quotes/requests:
 *   post:
 *     tags: [Quotes]
 *     summary: Submit a quote request (customer)
 *     description: Freezes the profile's current revision and attaches its latest calculation. Requires a prior calculation.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/SubmitQuoteRequestInput' }
 *     responses:
 *       201: { description: Request submitted }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { description: Not your profile }
 *       409: { description: Profile already submitted }
 *   get:
 *     tags: [Quotes]
 *     summary: List my quote requests (customer)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: My requests }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */

/**
 * @openapi
 * /quotes/requests/{requestId}:
 *   get:
 *     tags: [Quotes]
 *     summary: Get my request with requirements, contact and quotations (customer)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: The request }
 *       403: { description: Not your request }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

/**
 * @openapi
 * /quotes/requests/{requestId}/cancel:
 *   post:
 *     tags: [Quotes]
 *     summary: Cancel an open request (customer)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Cancelled }
 *       409: { description: Not open }
 */

/**
 * @openapi
 * /quotes/quotations/{quotationId}/accept:
 *   post:
 *     tags: [Quotes]
 *     summary: Accept a quotation (customer)
 *     description: Accepts one quotation, rejects the other submitted ones, and marks the request accepted. The accepted installer can then fetch your contact.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: quotationId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Accepted }
 *       403: { description: Not your request }
 *       409: { description: Request not open, or quotation not submitted }
 */

/**
 * @openapi
 * /quotes/marketplace:
 *   get:
 *     tags: [Quotes]
 *     summary: Browse open quote requests (verified installer)
 *     description: Returns open requests with requirements references only — no customer identity or contact. Requires a verified installer profile.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Open requests }
 *       403: { description: Not a verified installer }
 */

/**
 * @openapi
 * /quotes/marketplace/{requestId}:
 *   get:
 *     tags: [Quotes]
 *     summary: View a request's requirements (verified installer)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Property, appliances and energy demand (no contact) }
 *       403: { description: Not a verified installer }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

/**
 * @openapi
 * /quotes/marketplace/{requestId}/quotations:
 *   post:
 *     tags: [Quotes]
 *     summary: Submit a quotation (verified installer)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/QuotationInput' }
 *     responses:
 *       201: { description: Quotation submitted }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       403: { description: Not a verified installer }
 *       409: { description: Request not open, or you already quoted }
 */

/**
 * @openapi
 * /quotes/my-quotations:
 *   get:
 *     tags: [Quotes]
 *     summary: List my quotations (verified installer)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: My quotations }
 *       403: { description: Not a verified installer }
 */

/**
 * @openapi
 * /quotes/quotations/{quotationId}/contact:
 *   get:
 *     tags: [Quotes]
 *     summary: Reveal the customer's contact (verified installer, accepted only)
 *     description: Returns the customer's WhatsApp number only if this quotation was accepted.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: quotationId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: The customer's contact }
 *       403: { description: Not your quotation, or not accepted yet }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
