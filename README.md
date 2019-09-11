# liquidity-reserve-contract

## User Story for what we are building

### Covered in This Repo
1. User creates a new liquidity reserve ( This REPO )

### On Deck
2. User selects corresponding service that will interface with their new account. ( ex: Alkemi, Compound, Staked )

3. User specifies options for how they would like to place funds with corresponding service…
  ( requires call to specific service options, terms, fees, time limits, etc. )

4. User sees summaries of terms, conditions, fees, and confirms amount of funds to send from their main reserve into the new smart contract they created.


| Type   | Actions                                                                    |
| ------ | -------------------------------------------------------------------------- |
| Save   | Stake, Profit Splits                                                       |
| Invest | Terms / Fees /                                                             |
| Lend   | Annual Percentage Return for Investor / Annual Percentage Fee for Borrower |

## This project uses:
- [Truffle v5](https://truffleframework.com/)
- [Ganache](https://truffleframework.com/ganache)
- [EthLint (a.k.a. Solium)](https://github.com/duaraghav8/Ethlint)
- [OpenZeppelin](https://github.com/OpenZeppelin/openzeppelin-solidity)

## Installation

1. Install Truffle and Ganache CLI globally.

```javascript
npm install -g truffle@beta
npm install -g ganache-cli
```

2. Create a `.env` file in the root directory and add your private key.

## Commands:

```
Compile contracts:                  truffle compile
Migrate contracts:                  truffle migrate
Test contracts:                     truffle test
Run lint, solium, and truffle test: npm run test
```

### Repo Structure
It is important to note that the project follows the standard Truffle project structure and the directories of interest are:

*   `contracts`: Holds all the Solidity contracts
*   `migrations`: Contains scripts describing the steps of migration
*   `src`: Includes the ÐApp code
*   `test`: Stores all the contract tests


## Overview of the Included Smart Contracts

There are several contracts included in this project. Here’s the rundown:

*   `LiquidityReserve.sol` is the main contract of this project and it is described in detail below.

*   `LiquidityReserveFactory.sol` is the `factory` contract which lets anyone easily deploy their own `LiquidityReserve`.

*   `ERC20.sol` is an interface of the ERC20 standard for Ethereum tokens.

*   `AlkemiToken.sol` is a customized ERC20 token.

*   `SafeMath.sol` is a small library used for performing safe arithmetic operations.

*   `Migrations.sol` is an internal Truffle contract facilitating migrations.

### LiquidityReserve.sol

Our `LiquidityReserve.sol` Solidity contract looks like this:
```sh
    pragma solidity ^0.4.18;
```

The above line indicates the minimum version of the Solidity compiler required for this contract.
```
    import "./ERC20.sol";
```

Here, we import other contract definitions, used later in the code.

```sh
    contract LiquidityReserve {
        ...
    }
```

The above is our main object. `contract` scopes the code of our contract. The code described below is from inside the curly brackets.

```sh
    address public creator;
    address public owner;
    uint public unlockDate;
    uint public createdAt;
```

Here we define several `public` variables which by default generate corresponding getter methods. A couple of them are of type `uint` (unsigned integers) and a couple are `address` (16-character long Ethereum addresses.)
```sh
    modifier onlyOwner {
      require(msg.sender == owner);
      _;
    }
```

In simple terms, `modifier` is a precondition that has to be met before even starting the execution of the function it is attached to.
```sh
    function LiquidityReserve(
        address _creator, address _owner, uint _unlockDate
    ) public {
        creator = _creator;
        owner = _owner;
        unlockDate = _unlockDate;
        createdAt = now;
    }
```

This is our first function. As the name is exactly the same as our contract name, it is the constructor and gets called only once when the contract is created.

```sh
    function() payable public {
      Received(msg.sender, msg.value);
    }
```

The above function is of a special type and is called the `fallback` function. If someone sends any ETH to this contract, we will happily receive it. The contract’s ETH balance will increase and it will trigger a `Received` event. To enable any other functions to accept incoming ETH, you can mark them with the `payable` keyword.

```sh
    function info() public view returns(address, address, uint, uint, uint) {
        return (creator, owner, unlockDate, createdAt, this.balance);
    }
```

This is our first regular function. It has no function parameters and defines the output tuple to be returned. Note that `this.balance` returns the current ether balance of this contract.

```sh
    function withdraw() onlyOwner public {
       require(now >= unlockDate);
       msg.sender.transfer(this.balance);
       Withdrew(msg.sender, this.balance);
    }
```

The above function can only be executed if `onlyOwner` modifier defined earlier is satisfied. If the `require` statement is not true, the contract exits with an error. That’s where we check if the `unlockDate` has gone by. `msg.sender` is the caller of this function and it gets transferred the entire ether balance of the contract. In the last line, we also fire a `Withdrew` event.

```sh
    function withdrawTokens(address _tokenContract) onlyOwner public {
       require(now >= unlockDate);
       ERC20 token = ERC20(_tokenContract);
       uint tokenBalance = token.balanceOf(this);
       token.transfer(owner, tokenBalance);
       WithdrewTokens(_tokenContract, msg.sender, tokenBalance);
    }
```

Here is our function for withdrawing ERC20 tokens. As the contract itself is unaware of any tokens assigned to this address, we must pass in the address of the deployed ERC20 token we want to withdraw. We instantiate it with `ERC20(_tokenContract)` and then find and transfer the entire token balance to the recipient. We also fire a `WithdrewTokens` event.

```sh
    event Received(address _from, uint _amount);
    event Withdrew(address _to, uint _amount);
    event WithdrewTokens(address _tokenContract, address _to, uint _amount);
```

In this snippet, we are defining several events. Triggered events are basically log entries attached to the transaction receipts on the blockchain. Each transaction can attach zero or more log entries. The main uses of events are [debugging and monitoring](https://docs.web3j.io/filters.html).



### LiquidityReserveFactory.sol

There are two main reasons behind creating a higher-level factory contract. The first one is a security concern. By separating the funds in different reserves, we won’t end up with just one contract with a massive amount of ether and tokens. This will give 100% of control to just the reserve owner and hopefully discourage the hackers from trying to exploit it.

Secondly, a factory contract allows easy and effortless `LiquidityReserve` contract creation, without the requirement of having any development setup present. All you need to do is to call a function from another reserve or ĐApp.

```sh
  pragma solidity ^0.4.18;

    import "./LiquidityReserve.sol";

    contract LiquidityReserveFactory {
          ...
        }
```

The above is straightforward and very similar to the previous contract.

```sh
    mapping(address => address[]) reserves;
```

Here, we define a `mapping` type, which is like a dictionary or a map, but with all the possible keys preset and pointing to default values. In the case of the `address` type, the default is a zero address `0x00`. We also have an array type, `address[]`, which is holding `address`es.

In the Solidity language, Arrays always contain one type and can have a fixed or variable length. In our case, the array is unbounded.

To sum up our business logic here, we define a mapping called `reserves` which consists of user addresses—contract creators and owners alike—each pointing to an array of associated reserve contract addresses.
```sh
    function getReserves(address _user)
        public
        view
        returns(address[])
    {
        return reserves[_user];
    }
```
Here, we are using the above function to return all contract reserves a `_user` created or has rights to. Note that `view` (in older complier versions called `constant`) denotes that this is a function that doesn’t change the blockchain state and can be therefore called for free, without spending any gas.
```sh
    function newLiquidityReserve(address _owner, uint _unlockDate)
        payable
        public
        returns(address reserve)
    {
        reserve = new LiquidityReserve(msg.sender, _owner, _unlockDate);
        reserves[msg.sender].push(reserve);
        if(msg.sender != _owner){
            reserves[_owner].push(reserve);
        }
        reserve.transfer(msg.value);
        Created(reserve, msg.sender, _owner, now, _unlockDate, msg.value);
    }
```

This is the most important part of the contract: The factory method. It lets us create a new time-locked reserve on the fly, by calling its constructor:
```sh
    new LiquidityReserve(msg.sender, _owner, _unlockDate)
```

We then store its address for the creator and the recipient. Later we transfer all the optional ether passed in this function execution to the newly created reserve address. Finally, we signal the `Create` event, defined as:

```sh
    event Created(address reserve, address from, address to, uint createdAt, uint unlockDate, uint amount);
```

## License
```
MIT License

Copyright (c) 2019 Alkemi

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
