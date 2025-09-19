;; ---------------------------------------------------------
;; --- repository-manager.clar: Core DVCS contract
;; ---------------------------------------------------------

;; --- Constants and Errors ---
;; Define a standard error for unauthorized actions.
(define-constant ERR_UNAUTHORIZED (err u401))

;; --- Data Storage ---
;; A variable to track the ID of the last created repository, starting at 0.
(define-data-var last-repo-id uint u0)

;; A map to store the owner of each repository.
;; Key: repo-id (uint), Value: owner's address (principal)
(define-map repos uint principal)

;; A map to store the latest commit hash for a branch in a repository.
;; The key is a tuple containing both the repo ID and the branch name.
(define-map commits { repo-id: uint, branch-name: (string-ascii 20) } (string-ascii 64))

;; --- Private Functions ---
;; A private helper function to check if a user is the owner of a repository.
;; It uses `match`, which is the safe and modern way to handle optional values.
(define-private (is-owner (repo-id uint) (user principal))
  (match (map-get? repos repo-id)
    ;; If an owner is found for the repo-id, compare it to the user.
    owner-principal (is-eq user owner-principal)
    ;; If map-get? returns `none` (meaning the repo wasn't found), the function returns `false`.
    false
  )
)

;; --- Public Functions ---
;; Creates a new repository and assigns the transaction-sender as the owner.
(define-public (create-repo)
  (let
    (
      (new-repo-id (+ u1 (var-get last-repo-id)))
    )
    (var-set last-repo-id new-repo-id)
    (map-set repos new-repo-id tx-sender)
    ;; Return the ID of the new repo, wrapped in an `ok` response.
    (ok new-repo-id)
  )
)

;; Pushes a new commit hash to a specific branch of a repository.
(define-public (push-commit (repo-id uint) (branch-name (string-ascii 20)) (commit-hash (string-ascii 64)))
  (begin
    ;; Assert that the person calling this function is the owner.
    ;; If `is-owner` returns false, the transaction fails with ERR_UNAUTHORIZED.
    (asserts! (is-owner repo-id tx-sender) ERR_UNAUTHORIZED)

    ;; If the check passes, store the new commit hash.
    (map-set commits { repo-id: repo-id, branch-name: branch-name } commit-hash)
    (ok true)
  )
)

;; --- Read-Only Functions ---
;; Gets the latest commit hash for a specific repo and branch.
(define-read-only (get-latest-commit (repo-id uint) (branch-name (string-ascii 20)))
  (map-get? commits { repo-id: repo-id, branch-name: branch-name })
)