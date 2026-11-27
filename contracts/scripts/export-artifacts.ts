/**
 * Rent_A_Basa - Artifact Synchronization Script
 * File: contracts/scripts/export-artifacts.ts
 *
 * Description:
 *   Copies compiled smart contract ABIs and TypeChain TypeScript definitions
 *   to `src/server/blockchain/artifacts/` inside the Next.js backend application.
 *   Prevents ABI divergence between off-chain and on-chain layers.
 */

import fs from "fs";
import path from "path";

const ARTIFACTS_SRC = path.resolve(__dirname, "../artifacts/contracts");
const TARGET_DIR = path.resolve(__dirname, "../../src/server/blockchain/artifacts");

function ensureDirectory(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function syncArtifacts(): void {
  console.log("🔄 [Artifact Sync] Synchronizing smart contract artifacts to backend...");
  ensureDirectory(TARGET_DIR);

  if (!fs.existsSync(ARTIFACTS_SRC)) {
    console.warn("⚠️ [Artifact Sync] No compiled artifacts found at:", ARTIFACTS_SRC);
    console.warn("Please run 'npm run compile' first.");
    return;
  }

  let copiedCount = 0;

  function traverseAndCopy(currentDir: string): void {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);

      if (entry.isDirectory()) {
        traverseAndCopy(fullPath);
      } else if (entry.isFile() && entry.name.endsWith(".json") && !entry.name.endsWith(".dbg.json")) {
        const fileContent = JSON.parse(fs.readFileSync(fullPath, "utf8"));

        if (fileContent.contractName && fileContent.abi) {
          const exportPayload = {
            contractName: fileContent.contractName,
            sourceName: fileContent.sourceName,
            abi: fileContent.abi,
            bytecode: fileContent.bytecode,
            deployedBytecode: fileContent.deployedBytecode,
          };

          const targetFile = path.join(TARGET_DIR, `${fileContent.contractName}.json`);
          fs.writeFileSync(targetFile, JSON.stringify(exportPayload, null, 2), "utf8");
          console.log(`  ✓ Synced ABI: ${fileContent.contractName} -> ${path.relative(process.cwd(), targetFile)}`);
          copiedCount++;
        }
      }
    }
  }

  traverseAndCopy(ARTIFACTS_SRC);
  console.log(`✅ [Artifact Sync] Completed: ${copiedCount} contract ABIs exported.`);
}

if (require.main === module) {
  syncArtifacts();
}
