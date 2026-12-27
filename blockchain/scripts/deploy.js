const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const Vault = await hre.ethers.getContractFactory("EtherBankVault");
  const vault = await Vault.deploy();
  await vault.waitForDeployment();

  const address = await vault.getAddress();
  const artifact = await hre.artifacts.readArtifact("EtherBankVault");

  const config = {
    address,
    abi: artifact.abi,
    chainId: 31337
  };

  const output = path.join(__dirname, "../../frontend/src/vault.json");
  fs.writeFileSync(output, JSON.stringify(config, null, 2));

  console.log("VAULT DEPLOYED:", address);
  console.log("FRONTEND CONFIG SAVED:", output);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
