// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/Setup.sol";
import "../src/Exploit.sol";

contract SolveScript is Script {
    function run() public {
        address setupAddr = vm.envAddress("TARGET_SETUP");
        uint256 privateKey = vm.envUint("PRIVATE_KEY");

        vm.startBroadcast(privateKey);

        Exploit exploit = new Exploit(setupAddr);
        
        exploit.attack();

        Setup setup = Setup(setupAddr);
        require(setup.isSolved(), "Hack Failed: Not Solved!");

        vm.stopBroadcast();
    }
}
