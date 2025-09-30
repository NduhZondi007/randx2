const RandXIdentityRegistry = artifacts.require("RandXIdentityRegistry");
const RandXToken = artifacts.require("RandXToken");
const ReserveOracle = artifacts.require("ReserveOracle");

module.exports = async function (deployer) {
  const identity = await RandXIdentityRegistry.deployed();
  await deployer.deploy(RandXToken, identity.address);
  await deployer.deploy(ReserveOracle);
};
