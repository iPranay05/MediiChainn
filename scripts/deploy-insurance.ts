const { ethers } = require("hardhat");

async function deployInsurance() {
  const InsuranceManager = await ethers.getContractFactory("InsuranceManager");
  const insuranceManager = await InsuranceManager.deploy();

  await insuranceManager.waitForDeployment();

  console.log(`InsuranceManager deployed to ${await insuranceManager.getAddress()}`);
}

deployInsurance().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
