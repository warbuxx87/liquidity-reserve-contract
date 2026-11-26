# Liquidity Reserve Contract

> Early Solidity prototype of liquidity reserves with a factory and ERC-20 token, plus a small web front end. Truffle.

<p>
<img src="https://img.shields.io/badge/Solidity-363636?style=flat-square&logo=solidity&logoColor=white" alt="Solidity" />
<img src="https://img.shields.io/badge/Truffle-5E464D?style=flat-square&logo=truffle&logoColor=white" alt="Truffle" />
<img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript" />
</p>

The first prototype (2019) of Alkemi's liquidity reserves: `LiquidityReserveFactory` deploys `LiquidityReserve` contracts that hold an ERC-20 token, with a lightweight dapp front end in `src/` and `docs/`.

## How it works

- `contracts/` holds `LiquidityReserve`, `LiquidityReserveFactory`, `AlkemiToken`, `ERC20` and `SafeMath`.
- `src/` is a browser front end that interacts with the contracts through web3.

## Stack

Solidity, Truffle, JavaScript

## Running locally

```bash
npm install
npx truffle compile && npx truffle migrate --network development
npx lite-server
```

## Credits

Built by me, 2019.

---
<sub>Part of <a href="https://github.com/warbuxx87">Ryan Breen's</a> work · <a href="https://www.linkedin.com/in/breen-ryan/">LinkedIn</a></sub>
