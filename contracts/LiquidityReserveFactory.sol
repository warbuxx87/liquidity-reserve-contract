pragma solidity ^0.4.18;

import "./LiquidityReserve.sol";


contract LiquidityReserveFactory {
 
    mapping(address => address[]) reserves;

    function getReserves(address _user) 
        public
        view
        returns(address[])
    {
        return reserves[_user];
    }

    function newLiquidityReserve(address _owner, uint256 _unlockDate)
        payable
        public
        returns(address reserve)
    {
        // Create new reserve.
        reserve = new LiquidityReserve(msg.sender, _owner, _unlockDate);
        
        // Add reserve to sender's reserves.
        reserves[msg.sender].push(reserve);

        // If owner is the same as sender then add reserve to sender's reserves too.
        if(msg.sender != _owner){
            reserves[_owner].push(reserve);
        }

        // Send ether from this transaction to the created contract.
        reserve.transfer(msg.value);

        // Emit event.
        emit Created(reserve, msg.sender, _owner, now, _unlockDate, msg.value);
    }

    // Prevents accidental sending of ether to the factory
    function () public {
        revert();
    }

    event Created(address reserve, address from, address to, uint256 createdAt, uint256 unlockDate, uint256 amount);
}
