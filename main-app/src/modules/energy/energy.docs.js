/**
 * @openapi
 * tags:
 *   - name: Energy
 *     description: Customer energy-demand calculator (profiles, appliances, calculation)
 *
 * components:
 *   schemas:
 *     ApplianceVariant:
 *       type: object
 *       properties:
 *         id:                { type: integer }
 *         code:              { type: string, example: tv_medium }
 *         label:             { type: string, example: "Medium TV — 40–50 inches" }
 *         wattsMin:          { type: number, example: 60 }
 *         wattsTypical:      { type: number, example: 90 }
 *         wattsMax:          { type: number, example: 120 }
 *         defaultDutyCycle:  { type: number, example: 1 }
 *         assumptionVersion: { type: string, example: v1 }
 *
 *     Appliance:
 *       type: object
 *       properties:
 *         id:          { type: integer }
 *         code:        { type: string, example: television }
 *         name:        { type: string, example: Television }
 *         description: { type: string, nullable: true }
 *         variants:
 *           type: array
 *           items: { $ref: '#/components/schemas/ApplianceVariant' }
 *
 *     PropertyDetailsInput:
 *       type: object
 *       required: [propertyUse, stateCode, cityArea]
 *       properties:
 *         propertyUse:             { type: string, enum: [residential, commercial] }
 *         residentialPropertyType: { type: string, example: apartment_flat, description: Required when residential }
 *         commercialFacilityType:  { type: string, example: office, description: Required when commercial }
 *         operatingScheduleCode:   { type: string, example: daytime_business, description: Required when commercial }
 *         countryCode:             { type: string, example: NG }
 *         stateCode:               { type: string, example: NG-LA }
 *         cityArea:                { type: string, example: "Lekki Phase 1" }
 *         buildingPowerPhase:      { type: string, enum: [single_phase, three_phase, unknown] }
 *
 *     ApplianceLoadInput:
 *       type: object
 *       required: [quantity]
 *       description: Give applianceVariantId for a catalog item (name/wattage snapshotted server-side), or name + wattage for a custom appliance.
 *       properties:
 *         applianceVariantId: { type: integer, description: A catalog variant; omit for a custom appliance }
 *         quantity:           { type: integer, minimum: 1, example: 2 }
 *         hoursPerDay:        { type: number, minimum: 0.5, maximum: 24, example: 5, description: Required before calculating }
 *         dutyCycle:          { type: number, example: 1 }
 *         sortOrder:          { type: integer, example: 0 }
 *         nameSnapshot:       { type: string, example: "Ceiling fan", description: Required for a custom appliance }
 *         wattsMin:           { type: number, description: Required for a custom appliance }
 *         wattsTypical:       { type: number, description: Required for a custom appliance }
 *         wattsMax:           { type: number, description: Required for a custom appliance }
 *
 *     AddLoadsInput:
 *       type: object
 *       required: [loads]
 *       properties:
 *         loads:
 *           type: array
 *           minItems: 1
 *           description: One or more appliances to add in a single request.
 *           items: { $ref: '#/components/schemas/ApplianceLoadInput' }
 *
 *     EnergyCalculation:
 *       type: object
 *       properties:
 *         id:                 { type: integer }
 *         calculationVersion: { type: string, example: v1 }
 *         dailyWhMin:         { type: number }
 *         dailyWhTypical:     { type: number }
 *         dailyWhMax:         { type: number }
 *         calculatedAt:       { type: string, format: date-time }
 *         items:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               applianceLoadId: { type: integer }
 *               dailyWhMin:      { type: number }
 *               dailyWhTypical:  { type: number }
 *               dailyWhMax:      { type: number }
 */

/**
 * @openapi
 * /energy/appliances:
 *   get:
 *     tags: [Energy]
 *     summary: List the appliance catalog (with variants) for the picker
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Active appliances and their variants
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Appliance' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */

/**
 * @openapi
 * /energy/profiles:
 *   get:
 *     tags: [Energy]
 *     summary: List my energy profiles
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: My profiles }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *   post:
 *     tags: [Energy]
 *     summary: Create (start) an energy profile
 *     description: Creates the profile and its first input revision.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string, example: "My Lagos Apartment" }
 *     responses:
 *       201: { description: Profile created }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */

/**
 * @openapi
 * /energy/profiles/{profileId}:
 *   get:
 *     tags: [Energy]
 *     summary: Get a profile with its current revision, property, loads and latest calculation
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: profileId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: The profile }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { description: Not your profile }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

/**
 * @openapi
 * /energy/profiles/{profileId}/property:
 *   put:
 *     tags: [Energy]
 *     summary: Save step 1 property details
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: profileId
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/PropertyDetailsInput' }
 *     responses:
 *       200: { description: Saved }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       409: { description: Revision frozen }
 */

/**
 * @openapi
 * /energy/profiles/{profileId}/loads:
 *   post:
 *     tags: [Energy]
 *     summary: Add one or more appliances (step 2/3)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: profileId
 *         required: true
 *         schema: { type: integer }
 *     description: >
 *       Send a `loads` array. Each item is either catalog (send `applianceVariantId`
 *       only — name and wattage are snapshotted server-side, do NOT send them) or
 *       custom (omit `applianceVariantId`, send `nameSnapshot` + ordered wattage).
 *       All items are added in one transaction.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/AddLoadsInput' }
 *           examples:
 *             custom:
 *               summary: Custom appliances (no catalog needed)
 *               value:
 *                 loads:
 *                   - { quantity: 2, hoursPerDay: 5, nameSnapshot: Ceiling fan, wattsMin: 40, wattsTypical: 60, wattsMax: 75 }
 *                   - { quantity: 1, hoursPerDay: 8, nameSnapshot: Refrigerator, wattsMin: 100, wattsTypical: 150, wattsMax: 200 }
 *             catalog:
 *               summary: Catalog appliances (need seeded variant ids)
 *               value:
 *                 loads:
 *                   - { applianceVariantId: 3, quantity: 2, hoursPerDay: 5 }
 *                   - { applianceVariantId: 7, quantity: 1, hoursPerDay: 8 }
 *     responses:
 *       201: { description: Appliances added }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

/**
 * @openapi
 * /energy/profiles/{profileId}/calculate:
 *   post:
 *     tags: [Energy]
 *     summary: Calculate daily energy demand and the per-appliance breakdown
 *     description: Requires property details, at least one appliance, and hoursPerDay on every appliance. Writes the calculation and breakdown in one transaction.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: profileId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       201:
 *         description: Calculation result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 data:    { $ref: '#/components/schemas/EnergyCalculation' }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       409: { description: Revision frozen }
 */

/**
 * @openapi
 * /energy/loads/{loadId}:
 *   patch:
 *     tags: [Energy]
 *     summary: Update an appliance's quantity / usage hours / order
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: loadId
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               quantity:    { type: integer, minimum: 1 }
 *               hoursPerDay: { type: number, minimum: 0.5, maximum: 24 }
 *               sortOrder:   { type: integer, minimum: 0 }
 *     responses:
 *       200: { description: Updated }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   delete:
 *     tags: [Energy]
 *     summary: Remove an appliance
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: loadId
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Removed }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
