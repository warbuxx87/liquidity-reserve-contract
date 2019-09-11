const LiquidityReserve = artifacts.require("./LiquidityReserve.sol");
const AlkemiToken = artifacts.require("./AlkemiToken.sol");

let ethToSend = web3.toWei(1, "ether");
let someGas = web3.toWei(0.01, "ether");
let creator;
let owner;

contract('LiquidityReserve', (accounts) => {

    before(async () => {
        creator = accounts[0];
        owner = accounts[1];
        other = accounts[2];
    });

    it("Owner can withdraw the funds after the unlock date", async () => {
        //set unlock date in unix epoch to now
        let now = Math.floor((new Date).getTime() / 1000);
        //create the contract and load the contract with some eth
        let timeLockedReserve = await LiquidityReserve.new(creator, owner, now);
        await timeLockedReserve.send(ethToSend, {from: creator});
        assert(ethToSend == await web3.eth.getBalance(timeLockedReserve.address));
        let balanceBefore = await web3.eth.getBalance(owner);
        await timeLockedReserve.withdraw({from: owner});
        let balanceAfter = await web3.eth.getBalance(owner);
        assert(balanceAfter - balanceBefore >= ethToSend - someGas);
    });


    it("Nobody can withdraw the funds before the unlock date", async () => {
        //set unlock date in unix epoch to some future date
        let futureTime = Math.floor((new Date).getTime() / 1000) + 50000;

        //create the contract
        let timeLockedReserve = await LiquidityReserve.new(creator, owner, futureTime);

        //load the contract with some eth
        await timeLockedReserve.send(ethToSend, {from: creator});
        assert(ethToSend == await web3.eth.getBalance(timeLockedReserve.address));
        try {
            await timeLockedReserve.withdraw({from: owner})
            assert(false, "Expected error not received");
        } catch (error) {} //expected

        try {
            await timeLockedReserve.withdraw({from: creator})
            assert(false, "Expected error not received");
        } catch (error) {} //expected

        try {
            await timeLockedReserve.withdraw({from: other})
            assert(false, "Expected error not received");
        } catch (error) {} //expected

        //contract balance is intact
        assert(ethToSend == await web3.eth.getBalance(timeLockedReserve.address));
    });

    it("Nobody other than the owner can withdraw funds after the unlock date", async () => {
        //set unlock date in unix epoch to now
        let now = Math.floor((new Date).getTime() / 1000);

        //create the contract
        let timeLockedReserve = await LiquidityReserve.new(creator, owner, now);

        //load the contract with some eth
        await timeLockedReserve.send(ethToSend, {from: creator});
        assert(ethToSend == await web3.eth.getBalance(timeLockedReserve.address));
        let balanceBefore = await web3.eth.getBalance(owner);

        try {
          await timeLockedReserve.withdraw({from: creator})
          assert(false, "Expected error not received");
        } catch (error) {} //expected

        try {
          await timeLockedReserve.withdraw({from: other})
          assert(false, "Expected error not received");
        } catch (error) {} //expected

        //contract balance is intact
        assert(ethToSend == await web3.eth.getBalance(timeLockedReserve.address));
    });

    it("Owner can withdraw the AlkemiToken after the unlock date", async () => {
        //set unlock date in unix epoch to now
        let now = Math.floor((new Date).getTime() / 1000);
        //create the reserve contract 
        let timeLockedReserve = await LiquidityReserve.new(creator, owner, now);

        //create AlkemiToken contract
        let alkemiToken = await AlkemiToken.new({from: creator});
        //check contract initiated well and has 1M of tokens
        assert(1000000000000 == await alkemiToken.balanceOf(creator));        

        //load the reserve with some Alkemi tokens
        let amountOfTokens = 1000000000;
        await alkemiToken.transfer(timeLockedReserve.address, amountOfTokens, {from: creator});
        //check that timeLockedReserve has AlkemiTokens
        assert(amountOfTokens == await alkemiToken.balanceOf(timeLockedReserve.address));
        //now withdraw tokens
        await timeLockedReserve.withdrawTokens(alkemiToken.address, {from: owner});
        //check the balance is correct
        let balance = await alkemiToken.balanceOf(owner);
        assert(balance.toNumber() == amountOfTokens);
    });

    it("Allow getting info about the reserve", async () => {
        // Remember current time.
        let now = Math.floor((new Date).getTime() / 1000);
        // Set unlockDate to future time.
        let unlockDate = now + 100000;
        // Create new LockedReserve.
        let timeLockedReserve = await LiquidityReserve.new(creator, owner, unlockDate);
        // Send ether to the reserve.        
        await timeLockedReserve.send(ethToSend, {from: creator});
        
        // Get info about the reserve. 
        let info = await timeLockedReserve.info();

        // Compare result with expected values.
        assert(info[0] == creator);
        assert(info[1] == owner);
        assert(info[2].toNumber() == unlockDate);
        assert(info[3].toNumber() == now);
        assert(info[4].toNumber() == ethToSend);
    });

});
