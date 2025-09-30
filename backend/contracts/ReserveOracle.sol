// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

/// @title ReserveOracle
/// @notice A simple oracle contract used by the RandX platform to publish the
///         total fiat reserves backing the stablecoin. This value can be
///         updated by the contract owner (typically the reserve or auditor) to
///         reflect the amount of ZAR held off-chain. External observers can
///         query the oracle to compare circulating supply of the RandXToken
///         with the underlying fiat backing, increasing transparency.
contract ReserveOracle {
    /// @dev Address of the contract owner. The owner is the only party who
    ///      may update the reserve value.
    address public owner;

    /// @dev Stores the total fiat reserves backing the RandX stablecoin (in
    ///      ZAR, scaled by 18 decimals). This value should correspond to the
    ///      amount of Rand held in reserve accounts off‑chain.
    uint256 public totalFiatReserves;

    /// @dev Emitted when the reserve value is updated.
    /// @param newReserves The updated total fiat reserves.
    event ReservesUpdated(uint256 newReserves);

    /// @notice Deploys the oracle and sets the deployer as the owner.
    constructor() {
        owner = msg.sender;
    }

    /// @notice Modifier to restrict functions to only the owner account.
    modifier onlyOwner() {
        require(msg.sender == owner, "ReserveOracle: caller is not the owner");
        _;
    }

    /// @notice Updates the total fiat reserves. Should reflect the current
    ///         off‑chain reserves held in bank accounts backing the stablecoin.
    /// @param newReserves The new reserve amount (scaled by 18 decimals).
    function updateReserves(uint256 newReserves) external onlyOwner {
        totalFiatReserves = newReserves;
        emit ReservesUpdated(newReserves);
    }
}