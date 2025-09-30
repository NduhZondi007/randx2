const RandXIdentityRegistry = artifacts.require("RandXIdentityRegistry");

module.exports = async function (deployer) {
  await deployer.deploy(RandXIdentityRegistry);
};
