import { Cl } from "@stacks/transactions";
import { tx } from "@hirosystems/clarinet-sdk";
import { describe, expect, it } from "vitest";

// Define some constants for our tests to keep things clean.
const CONTRACT_NAME = "repository-manager";
const REPO_ID = 1;
const BRANCH_NAME = "main";
const COMMIT_HASH = "a1b2c3d4e5f67890"; // A sample hash

describe("DVCS repository-manager contract tests", () => {
  // Get the wallet addresses from the simulated environment.
  const accounts = simnet.getAccounts();
  const deployer = accounts.get("deployer")!;
  const wallet1 = accounts.get("wallet_1")!;

  it("allows a user to create a new repository and returns the new repo ID", () => {
    // Mine a block that contains a transaction calling our `create-repo` function.
    const block = simnet.mineBlock([
      tx.callPublicFn(CONTRACT_NAME, "create-repo", [], deployer),
    ]);

    // Check that the transaction was successful (`toBeOk`) and returned the correct repo ID (`Cl.uint(1)`).
    expect(block[0].result).toBeOk(Cl.uint(REPO_ID));
  });

  it("allows the repository owner to push a commit", () => {
    // First, create the repo. This happens in a separate, "setup" block.
    simnet.mineBlock([ tx.callPublicFn(CONTRACT_NAME, "create-repo", [], deployer) ]);

    // Now, mine a new block where the owner pushes a commit.
    const block = simnet.mineBlock([
      tx.callPublicFn(
        CONTRACT_NAME,
        "push-commit",
        [Cl.uint(REPO_ID), Cl.stringAscii(BRANCH_NAME), Cl.stringAscii(COMMIT_HASH)],
        deployer
      ),
    ]);

    // Check that the push was successful.
    expect(block[0].result).toBeOk(Cl.bool(true));
  });

  it("prevents an unauthorized user from pushing a commit", () => {
    // Arrange: The 'deployer' creates a repo.
    simnet.mineBlock([ tx.callPublicFn(CONTRACT_NAME, "create-repo", [], deployer) ]);

    // Act: 'wallet1' (who is not the owner) tries to push to it.
    const block = simnet.mineBlock([
      tx.callPublicFn(
        CONTRACT_NAME,
        "push-commit",
        [Cl.uint(REPO_ID), Cl.stringAscii(BRANCH_NAME), Cl.stringAscii("malicious-hash")],
        wallet1 // The unauthorized user
      ),
    ]);

    // Assert: The transaction MUST fail (`toBeErr`) with our specific error code (`Cl.uint(401)`).
    expect(block[0].result).toBeErr(Cl.uint(401));
  });

  it("returns the correct commit hash after a successful push", () => {
    // Arrange: Create a repo and push a commit.
    simnet.mineBlock([
        tx.callPublicFn(CONTRACT_NAME, "create-repo", [], deployer),
        tx.callPublicFn(
          CONTRACT_NAME,
          "push-commit",
          [Cl.uint(REPO_ID), Cl.stringAscii(BRANCH_NAME), Cl.stringAscii(COMMIT_HASH)],
          deployer
        ),
    ]);
    
    // Act: Call the read-only function `get-latest-commit`.
    const result = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-latest-commit",
        [Cl.uint(REPO_ID), Cl.stringAscii(BRANCH_NAME)],
        deployer
    );

    // Assert: The result should contain (`toBeSome`) the exact commit hash we pushed.
    expect(result.result).toBeSome(Cl.stringAscii(COMMIT_HASH));
  });
});