const energyService = require("./energy.service");

async function listAppliances(_req, res) {
  const appliances = await energyService.listAppliances();
  res.status(200).json({ success: true, data: appliances });
}

async function createProfile(req, res) {
  const profile = await energyService.createProfile(req.user.id, req.body);
  res
    .status(201)
    .json({ success: true, message: "Energy profile created", data: profile });
}

async function listProfiles(req, res) {
  const profiles = await energyService.listProfiles(req.user.id);
  res.status(200).json({ success: true, data: profiles });
}

async function getProfile(req, res) {
  const profile = await energyService.getProfile(
    req.user.id,
    req.params.profileId,
  );
  res.status(200).json({ success: true, data: profile });
}

async function upsertProperty(req, res) {
  const details = await energyService.upsertPropertyDetails(
    req.user.id,
    req.params.profileId,
    req.body,
  );
  res
    .status(200)
    .json({ success: true, message: "Property details saved", data: details });
}

async function addLoads(req, res) {
  const loads = await energyService.addLoads(
    req.user.id,
    req.params.profileId,
    req.body.loads,
  );
  res.status(201).json({
    success: true,
    message: `${loads.length} appliance(s) added`,
    data: loads,
  });
}

async function updateLoad(req, res) {
  const load = await energyService.updateLoad(
    req.user.id,
    req.params.loadId,
    req.body,
  );
  res
    .status(200)
    .json({ success: true, message: "Appliance updated", data: load });
}

async function deleteLoad(req, res) {
  await energyService.deleteLoad(req.user.id, req.params.loadId);
  res.status(200).json({ success: true, message: "Appliance removed" });
}

async function calculate(req, res) {
  const calculation = await energyService.calculate(
    req.user.id,
    req.params.profileId,
  );
  res.status(201).json({
    success: true,
    message: "Energy demand calculated",
    data: calculation,
  });
}

module.exports = {
  listAppliances,
  createProfile,
  listProfiles,
  getProfile,
  upsertProperty,
  addLoads,
  updateLoad,
  deleteLoad,
  calculate,
};
