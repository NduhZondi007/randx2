// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "./RandXIdentityRegistry.sol";

/// @title RandXToken
/// @notice An ERC‑20 compatible stablecoin pegged 1:1 to the South African Rand (ZAR).
///         This token integrates with the RandX identity registry to enforce that
///         only verified users may receive or send tokens. The supply of tokens
///         is controlled by a designated minter (e.g. a fiat reserve or
///         custodial entity) which mint new tokens upon deposit of fiat funds
///         and burns tokens on redemption. Transfers between addresses are
///         permitted only if both sender and recipient have been verified in
///         the identity registry.
contract RandXToken {
    // Token metadata
    string public name = "RandX Stablecoin";
    string public symbol = "RXZ";
    uint8 public constant decimals = 18;

    // Total supply of tokens in existence
    uint256 public totalSupply;

    /// @dev Address of the identity registry contract used to verify users.
    RandXIdentityRegistry public immutable identityRegistry;

    /// @dev Address of the contract owner. The owner can assign a new minter.
    address public owner;

    /// @dev Address that is allowed to mint and burn tokens. Typically the
    ///      reserve or custodial entity holding the underlying fiat. Changing
    ///      this address allows for replacing the reserve without redeploying
    ///      the token contract.
    address public minter;

    /// @dev Mapping of user balances.
    mapping(address => uint256) private balances;

    /// @dev Mapping of allowances: owner => spender => allowance amount.
    mapping(address => mapping(address => uint256)) private allowances;

    /// @dev Emitted when tokens are transferred between addresses.
    event Transfer(address indexed from, address indexed to, uint256 amount);

    /// @dev Emitted when the allowance of a spender for an owner is set by
    ///      a call to {approve}. `value` is the new allowance.
    event Approval(address indexed owner, address indexed spender, uint256 value);

    /// @dev Emitted when the minter address is updated by the owner.
    event MinterChanged(address indexed newMinter);

    /// @dev Emitted when tokens are burned from an address.
    event Burn(address indexed from, uint256 amount);

    /// @dev Modifier to restrict functions to only the minter account.
    modifier onlyMinter() {
        require(msg.sender == minter, "RandXToken: caller is not the minter");
        _;
    }

    /// @dev Modifier to restrict functions to only the owner account.
    modifier onlyOwner() {
        require(msg.sender == owner, "RandXToken: caller is not the owner");
        _;
    }

    /// @notice Deploys the RandX token contract.
    /// @param identityRegistryAddress Address of the deployed identity registry contract.
    constructor(address identityRegistryAddress) {
        require(identityRegistryAddress != address(0), "RandXToken: invalid identity registry");
        identityRegistry = RandXIdentityRegistry(identityRegistryAddress);
        owner = msg.sender;
        minter = msg.sender;
    }

    /// @notice Sets a new minter address. Only callable by the contract owner.
    /// @param newMinter The address to grant minting and burning permissions to.
    function setMinter(address newMinter) external onlyOwner {
        require(newMinter != address(0), "RandXToken: new minter is the zero address");
        minter = newMinter;
        emit MinterChanged(newMinter);
    }

    /// @notice Returns the token balance of a given account.
    /// @param account The address to query.
    /// @return The number of tokens owned by `account`.
    function balanceOf(address account) public view returns (uint256) {
        return balances[account];
    }

    /// @notice Returns the remaining number of tokens that `spender` is allowed to spend
    ///         on behalf of `owner_` through {transferFrom}. This is zero by default.
    /// @param owner_ The address which owns the tokens.
    /// @param spender The address which will spend the tokens.
    /// @return The remaining allowance for the spender.
    function allowance(address owner_, address spender) public view returns (uint256) {
        return allowances[owner_][spender];
    }

    /// @notice Approves `spender` to spend `amount` on behalf of the caller.
    /// @param spender The address that will spend the tokens.
    /// @param amount The number of tokens that are approved for spending.
    /// @return Returns true if the operation succeeded.
    function approve(address spender, uint256 amount) public returns (bool) {
        _approve(msg.sender, spender, amount);
        return true;
    }

    /// @notice Transfers `amount` tokens from the caller's account to the address `to`.
    ///         Both sender and receiver must be verified in the identity registry.
    /// @param to The recipient address.
    /// @param amount The number of tokens to transfer.
    /// @return Returns true if the operation succeeded.
    function transfer(address to, uint256 amount) public returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    /// @notice Transfers `amount` tokens from `from` to `to` using the allowance mechanism.
    ///         The caller must have allowance for `from`'s tokens of at least `amount`.
    ///         Both `from` and `to` must be verified in the identity registry.
    /// @param from The address which owns the tokens.
    /// @param to The recipient address.
    /// @param amount The number of tokens to transfer.
    /// @return Returns true if the operation succeeded.
    function transferFrom(address from, address to, uint256 amount) public returns (bool) {
        uint256 currentAllowance = allowances[from][msg.sender];
        require(currentAllowance >= amount, "RandXToken: transfer amount exceeds allowance");
        _approve(from, msg.sender, currentAllowance - amount);
        _transfer(from, to, amount);
        return true;
    }

    /// @dev Internal function to update the allowance of `spender` for `owner_`.
    function _approve(address owner_, address spender, uint256 amount) internal {
        require(owner_ != address(0), "RandXToken: approve from the zero address");
        require(spender != address(0), "RandXToken: approve to the zero address");
        allowances[owner_][spender] = amount;
        emit Approval(owner_, spender, amount);
    }

    /// @dev Internal function to transfer tokens. Checks verification of sender and recipient.
    function _transfer(address from, address to, uint256 amount) internal {
        require(from != address(0) && to != address(0), "RandXToken: transfer from/to the zero address");
        require(balances[from] >= amount, "RandXToken: transfer amount exceeds balance");
        // ensure both sender and receiver are verified
        require(identityRegistry.isVerified(from), "RandXToken: sender identity not verified");
        require(identityRegistry.isVerified(to), "RandXToken: recipient identity not verified");
        balances[from] -= amount;
        balances[to] += amount;
        emit Transfer(from, to, amount);
    }

    /// @notice Mints new tokens to a verified address. Only callable by the minter.
    /// @param to The address to receive the tokens.
    /// @param amount The number of tokens to mint (in wei).
    function mint(address to, uint256 amount) external onlyMinter {
        require(to != address(0), "RandXToken: mint to the zero address");
        require(identityRegistry.isVerified(to), "RandXToken: recipient identity not verified");
        totalSupply += amount;
        balances[to] += amount;
        emit Transfer(address(0), to, amount);
    }

    /// @notice Burns tokens from an account, reducing the total supply. Only callable by the minter.
    /// @param from The address to burn tokens from.
    /// @param amount The number of tokens to burn (in wei).
    function burn(address from, uint256 amount) external onlyMinter {
        require(from != address(0), "RandXToken: burn from the zero address");
        require(balances[from] >= amount, "RandXToken: burn amount exceeds balance");
        balances[from] -= amount;
        totalSupply -= amount;
        emit Burn(from, amount);
        emit Transfer(from, address(0), amount);
    }
}