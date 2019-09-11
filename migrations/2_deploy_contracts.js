var LiquidityReserveFactory = artifacts.require("LiquidityReserveFactory");
var AlkemiToken = artifacts.require("AlkemiToken");

module.exports = function(deployer) {
	deployer.deploy(LiquidityReserveFactory);
	deployer.deploy(AlkemiToken);
};