// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

/// @title RandXIdentityRegistry
/// @notice Simple identity registry for the RandX platform. Maintains a list of
///         trusted identity issuers and records which user accounts have been
///         verified. This contract allows authorised issuers to mark users as
///         verified and optionally revoke that status. Only the owner of the
///         registry can manage issuers.
contract RandXIdentityRegistry {
    /// @dev Address of the contract owner. The owner is allowed to add or
    ///      remove trusted identity issuers.
    address public owner;

    /// @dev Mapping of addresses that are authorised to act as identity
    ///      issuers. Only these addresses may call `confirmIdentity` to
    ///      verify a user.
    mapping(address => bool) public trustedIssuers;

    /// @dev Mapping to track whether a given user address has been verified.
    ///      If `isVerified[user]` is true, the user has passed KYC/identity
    ///      checks via a trusted issuer.
    mapping(address => bool) public isVerified;

    /// @dev Mapping to record which issuer verified a given user. This allows
    ///      for accountability and enables issuers (or the owner) to revoke
    ///      verifications if needed. If a user has not been verified, the
    ///      mapping will return the zero address.
    mapping(address => address) public issuerOf;

    /// @dev Emitted when a new issuer is added by the owner.
    event IssuerAdded(address indexed issuer);

    /// @dev Emitted when an issuer is removed by the owner.
    event IssuerRemoved(address indexed issuer);

    /// @dev Emitted when a user is successfully verified by an issuer.
    event IdentityVerified(address indexed user, address indexed issuer);

    /// @dev Emitted when a user's verification is revoked by an issuer or the owner.
    event IdentityRevoked(address indexed user, address indexed issuer);

    /// @notice Modifier restricting functions to only be called by the owner.
    modifier onlyOwner() {
        require(msg.sender == owner, "RandXIdentityRegistry: caller is not the owner");
        _;
    }

    /// @notice Modifier restricting functions to only be called by a trusted issuer.
    modifier onlyIssuer() {
        require(trustedIssuers[msg.sender], "RandXIdentityRegistry: caller is not an authorised issuer");
        _;
    }

    /// @notice Deploys the identity registry and sets the deployer as the owner.
    constructor() {
        owner = msg.sender;
    }

    /// @notice Adds a new address to the list of trusted identity issuers.
    /// @param issuer The address to add as a trusted issuer.
    function addIssuer(address issuer) external onlyOwner {
        require(issuer != address(0), "RandXIdentityRegistry: issuer is the zero address");
        require(!trustedIssuers[issuer], "RandXIdentityRegistry: issuer already authorised");
        trustedIssuers[issuer] = true;
        emit IssuerAdded(issuer);
    }

    /// @notice Removes an address from the list of trusted identity issuers.
    /// @param issuer The issuer address to remove from the trusted list.
    function removeIssuer(address issuer) external onlyOwner {
        require(trustedIssuers[issuer], "RandXIdentityRegistry: issuer not authorised");
        delete trustedIssuers[issuer];
        emit IssuerRemoved(issuer);
    }

    /// @notice Marks a user as verified. Can only be called by authorised issuers.
    /// @param user The address of the user to mark as verified.
    function confirmIdentity(address user) external onlyIssuer {
        require(user != address(0), "RandXIdentityRegistry: user is the zero address");
        require(!isVerified[user], "RandXIdentityRegistry: user already verified");
        isVerified[user] = true;
        issuerOf[user] = msg.sender;
        emit IdentityVerified(user, msg.sender);
    }

    /// @notice Revokes a user's verification status. Can be called by the
    ///         issuer who verified the user or the owner. This resets
    ///         verification and clears the recorded issuer.
    /// @param user The address of the user whose verification should be revoked.
    function revokeIdentity(address user) external {
        require(isVerified[user], "RandXIdentityRegistry: user not verified");
        require(
            msg.sender == issuerOf[user] || msg.sender == owner,
            "RandXIdentityRegistry: caller is not authorised to revoke"
        );
        // Save issuer address before deletion for the event
        address issuer = issuerOf[user];
        isVerified[user] = false;
        delete issuerOf[user];
        emit IdentityRevoked(user, issuer);
    }
}