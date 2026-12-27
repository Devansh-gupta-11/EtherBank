// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract EtherBankVault {
    mapping(address => uint256) private savings;
    uint256 public totalSavings;

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);

    modifier validAmount(uint256 amount) {
        require(amount > 0, "Amount must be positive");
        _;
    }

    function deposit() external payable validAmount(msg.value) {
        savings[msg.sender] += msg.value;
        totalSavings += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external validAmount(amount) {
        require(savings[msg.sender] >= amount, "Insufficient savings");

        savings[msg.sender] -= amount;
        totalSavings -= amount;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Withdrawal failed");

        emit Withdrawn(msg.sender, amount);
    }

    function getSavings(address user) external view returns (uint256) {
        return savings[user];
    }

    receive() external payable {
        revert("Use deposit()");
    }
}
