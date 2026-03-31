const { ethers } = require("hardhat");

async function main() {
  console.log("Deploying contract...");

  const Token = await ethers.getContractFactory("BabyNemoToken");
  const token = await Token.deploy();

  await token.waitForDeployment();

  const address = await token.getAddress();

  console.log("✅ Contract deployed at:", address);
}

main().catch((error) => {
  console.error("❌ Error:", error);
  process.exitCode = 1;
});