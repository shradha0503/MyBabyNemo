import hre from "hardhat";
import { ethers } from "ethers";
import * as dotenv from "dotenv";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env") });

async function main() {
  const rpcUrl = process.env.SEPOLIA_RPC_URL;
  const privateKey = process.env.SEPOLIA_PRIVATE_KEY;

  if (!rpcUrl || !privateKey) {
    throw new Error("SEPOLIA_RPC_URL or SEPOLIA_PRIVATE_KEY missing in .env");
  }

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(
    privateKey.startsWith("0x") ? privateKey : `0x${privateKey}`,
    provider
  );

  console.log("Deploying with account:", wallet.address);
  const balance = await provider.getBalance(wallet.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  if (balance === 0n) {
    throw new Error("No ETH balance! Get Sepolia ETH from faucet.alchemy.com");
  }

  // Read compiled artifact
  const artifactPath = path.join(__dirname, "../artifacts/contracts/BabyNemoToken.sol/BabyNemoToken.json");
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));

  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);
  const initialSupply = 1_000_000;
  
  console.log("Deploying BabyNemoToken...");
  const token = await factory.deploy(initialSupply);
  await token.waitForDeployment();

  const address = await token.getAddress();
  console.log("✅ BabyNemoToken deployed to:", address);
  console.log(`\nRoot .env me ye line add karo:\nVITE_NEMO_TOKEN_ADDRESS=${address}`);
}

main().catch((err) => {
  console.error("❌ Error:", err.message);
  process.exit(1);
});
