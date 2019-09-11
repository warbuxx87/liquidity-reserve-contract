const LiquidityReserve = artifacts.require("./LiquidityReserve.sol");
const LiquidityReserveFactory = artifacts.require("./LiquidityReserveFactory.sol");

let ethToSend = web3.toWei(1, "ether");
let someGas = web3.toWei(0.01, "ether");
let timeLockedReserveFactory;
let creator;
let owner;
let timeLockedReserveAbi;

contract('LiquidityReserveFactory', (accounts) => {

	before(async () => {
		creator = accounts[0];
		owner = accounts[1];
		timeLockedReserveFactory = await LiquidityReserveFactory.new({
			from: creator
		});

	});

	it("Factory created contract is working well", async () => {
		// Create the reserve contract.
		let now = Math.floor((new Date).getTime() / 1000);
		await timeLockedReserveFactory.newLiquidityReserve(
			owner, now, {
				from: creator,
				value: ethToSend
			}
		);

		// Check if reserve can be found in creator's reserves.
		let creatorReserves = await timeLockedReserveFactory.getReserves.call(creator);
		assert(1 == creatorReserves.length);

		// Check if reserve can be found in owners's reserves.
		let ownerReserves = await timeLockedReserveFactory.getReserves.call(owner);
		assert(1 == ownerReserves.length);

		// Check if this is the same reserve for both of them.
		assert(creatorReserves[0] === ownerReserves[0]);
	});

});